"""Phase 0 gate. Static checks always run; the live cross-tenant test needs Postgres (DATABASE_URL + psycopg) and skips otherwise."""
import os
import re
import uuid
from pathlib import Path

import pytest

SQL = (Path(__file__).parents[2] / "infra" / "migrations" / "0001_core.sql").read_text(encoding="utf-8")
MIGRATIONS = Path(__file__).parents[2] / "infra" / "migrations"
FIRM_CLIENTS_SQL = "\n".join((MIGRATIONS / name).read_text(encoding="utf-8")
                             for name in ("0016_firm_clients.sql", "0017_firm_client_transition_guard.sql"))
TENANT_TABLES = ["tenants", "gst_registrations", "invoices_inward_outward", "eway_bills_and_detentions",
                 "direct_tax_and_employee_records", "corporate_and_labour_registers", "hitl_approvals_and_audit_log"]


def test_every_table_has_rls_enabled_forced_and_a_policy():
    created = re.findall(r"CREATE TABLE (\w+)", SQL)
    assert set(created) == set(TENANT_TABLES)                 # no table escapes the check
    for t in created:
        if t in ("tenants", "hitl_approvals_and_audit_log"):  # written out explicitly
            assert f"ALTER TABLE {t} ENABLE ROW LEVEL SECURITY" in SQL and f"ALTER TABLE {t} FORCE ROW LEVEL SECURITY" in SQL
        else:                                                 # applied via the loop over this array
            assert f"'{t}'" in SQL.split("FOREACH t IN ARRAY ARRAY[")[1].split("]")[0]
    assert "FORCE ROW LEVEL SECURITY" in SQL and "%I FORCE" in SQL
    assert SQL.count("current_setting('app.tenant_id', true)") >= 6


def test_audit_table_is_append_only_by_grant_and_policy():
    assert "GRANT SELECT, INSERT ON hitl_approvals_and_audit_log" in SQL
    audit = SQL.split("ALTER TABLE hitl_approvals_and_audit_log ENABLE")[1]
    assert "FOR UPDATE" not in audit and "FOR DELETE" not in audit and "FOR ALL" not in audit


def test_app_role_cannot_bypass_rls():
    assert "NOSUPERUSER NOBYPASSRLS" in SQL


def test_firm_client_grants_limit_updates_to_guarded_transition_columns():
    assert re.search(r"GRANT INSERT \(firm_id, client_tenant_id, invited_by\), UPDATE \(accepted_at, revoked_at\)", FIRM_CLIENTS_SQL)
    assert re.search(r"BEFORE UPDATE ON public\.firm_clients\s+FOR EACH ROW EXECUTE FUNCTION", FIRM_CLIENTS_SQL)


URL = os.environ.get("DATABASE_URL_APP", "postgresql://taxsetu_app:taxsetu_app@localhost:5432/taxsetu")


@pytest.fixture
def conn():
    psycopg = pytest.importorskip("psycopg", reason="psycopg not installed")
    try:
        c = psycopg.connect(URL, connect_timeout=2, autocommit=False)
    except Exception as e:
        pytest.skip(f"no live Postgres: {type(e).__name__}")
    yield c
    c.rollback()
    c.close()


def _as(conn, tenant):
    conn.execute("SELECT set_config('app.tenant_id', %s, true)", (tenant or "",))


def test_live_cross_tenant_isolation(conn):
    a, b = "00000000-0000-0000-0000-00000000000a", "00000000-0000-0000-0000-00000000000b"
    for t in (a, b):
        _as(conn, t)
        conn.execute("INSERT INTO tenants(tenant_id, legal_name, entity_type) VALUES (%s,%s,'PROPRIETORSHIP')", (t, f"T{t[-1]}"))
        conn.execute("INSERT INTO invoices_inward_outward(tenant_id,direction,invoice_no,invoice_date,taxable_value,dedup_hash)"
                     " VALUES (%s,'INWARD','INV1','2026-11-01',100,%s)", (t, t[-1] * 64))
    _as(conn, a)
    assert [r[0] for r in conn.execute("SELECT tenant_id::text FROM invoices_inward_outward")] == [a]
    assert conn.execute("SELECT count(*) FROM tenants").fetchone()[0] == 1
    _as(conn, None)
    assert conn.execute("SELECT count(*) FROM invoices_inward_outward").fetchone()[0] == 0   # no context -> no rows
    _as(conn, a)
    with pytest.raises(Exception, match="row-level security"):                                # cannot write into B's tenant
        conn.execute("INSERT INTO invoices_inward_outward(tenant_id,direction,invoice_no,invoice_date,taxable_value,dedup_hash)"
                     " VALUES (%s,'INWARD','X','2026-11-01',1,%s)", (b, "c" * 64))


def test_live_firm_clients_rls_only_shows_each_participants_links(conn):
    if conn.execute("SELECT to_regclass('public.firm_clients')").fetchone()[0] is None:
        pytest.skip("migration 0016 is not applied")
    firm, client, other = (str(uuid.uuid4()) for _ in range(3))
    for tenant in (firm, client, other):
        _as(conn, tenant)
        conn.execute("INSERT INTO tenants (tenant_id, legal_name, entity_type) VALUES (%s, 'Fixture', 'PROPRIETORSHIP')", (tenant,))

    def actor(tenant, role):
        _as(conn, tenant)
        conn.execute("SELECT set_config('app.actor_role', %s, true)", (role,))

    actor(firm, "CA")
    invitation, = conn.execute("INSERT INTO firm_clients (firm_id, client_tenant_id, invited_by) VALUES (%s,%s,'CA')"
                               " RETURNING invitation_id", (firm, client)).fetchone()
    sql = "SELECT invitation_id FROM firm_clients WHERE invitation_id=%s"
    for tenant, role, visible in ((firm, "CA", True), (client, "OWNER", True), (other, "CA", False),
                                  (other, "OWNER", False), (client, "CA", False), (firm, "OWNER", False)):
        actor(tenant, role)
        assert (conn.execute(sql, (invitation,)).fetchone() is not None) == visible
    actor(other, "CA")
    assert conn.execute("UPDATE firm_clients SET revoked_at=now() WHERE invitation_id=%s", (invitation,)).rowcount == 0
    assert not conn.execute("SELECT has_table_privilege(current_user, 'firm_clients', 'DELETE')").fetchone()[0]


@pytest.mark.parametrize("inviter,recipient", [("CA", "OWNER"), ("OWNER", "CA")])
def test_live_firm_clients_enforces_consent_and_final_revocation(conn, inviter, recipient):
    from psycopg.errors import InsufficientPrivilege

    if conn.execute("SELECT to_regclass('public.firm_clients')").fetchone()[0] is None:
        pytest.skip("migration 0016 is not applied")
    tenants = {role: str(uuid.uuid4()) for role in ("CA", "OWNER")}
    for tenant in tenants.values():
        _as(conn, tenant)
        conn.execute("INSERT INTO tenants (tenant_id, legal_name, entity_type) VALUES (%s, 'Fixture', 'PROPRIETORSHIP')", (tenant,))

    def actor(role):
        _as(conn, tenants[role])
        conn.execute("SELECT set_config('app.actor_role', %s, true)", (role,))

    actor(inviter)
    invitation, = conn.execute("INSERT INTO firm_clients (firm_id, client_tenant_id, invited_by) VALUES (%s,%s,%s)"
                               " RETURNING invitation_id", (tenants["CA"], tenants["OWNER"], inviter)).fetchone()
    accept = "UPDATE firm_clients SET accepted_at=now() WHERE invitation_id=%s"
    with pytest.raises(InsufficientPrivilege), conn.transaction():
        conn.execute(accept, (invitation,))
    for column in ("invitation_id", "firm_id", "client_tenant_id", "invited_by", "added_at"):
        assert not conn.execute("SELECT has_column_privilege(current_user, 'firm_clients', %s, 'UPDATE')", (column,)).fetchone()[0]

    actor(recipient)
    assert conn.execute(accept, (invitation,)).rowcount == 1
    with pytest.raises(InsufficientPrivilege), conn.transaction():
        conn.execute("UPDATE firm_clients SET accepted_at=NULL WHERE invitation_id=%s", (invitation,))
    assert conn.execute("UPDATE firm_clients SET revoked_at=now() WHERE invitation_id=%s", (invitation,)).rowcount == 1
    for role in (inviter, recipient):
        actor(role)
        with pytest.raises(InsufficientPrivilege), conn.transaction():
            conn.execute("UPDATE firm_clients SET revoked_at=NULL WHERE invitation_id=%s", (invitation,))
