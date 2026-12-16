import uuid
from contextlib import contextmanager

import pytest
from fastapi.testclient import TestClient
from taxsetu_api import auth, login, store
from taxsetu_api.main import create_app

SECRET = b"firm-link-tests"
LINKS = "/api/v1/firm-clients"
AUDIT = "/api/v1/audit"
ADMIN = {"X-Admin-Key": "firm-client-test-admin-key"}


def session(tenant, role, **claims):
    body = {**auth.session_claims(tenant, role), **claims}
    return {"Authorization": f"Bearer {auth.encode(body, SECRET)}"}


def selected(headers, tenant):
    return {**headers, "X-Client-Tenant": tenant}


@pytest.fixture
def api(monkeypatch):
    monkeypatch.setattr(store, "from_env", lambda: (None, None))
    monkeypatch.setenv("TAXSETU_ADMIN_KEY", ADMIN["X-Admin-Key"])
    return TestClient(create_app(SECRET))


def new_tenant(api, name):
    response = api.post("/api/v1/auth/tenants", headers=ADMIN, json={"legal_name": name})
    assert response.status_code == 200
    return response.json()["tenant_id"]


def test_unlinked_and_forged_scopes_are_denied(api):
    firm, client = new_tenant(api, "Firm"), new_tenant(api, "Client")
    ca = session(firm, "CA")
    for header in (client, str(uuid.uuid4()), "ca-001", "", f"{client}, {firm}"):
        assert api.get(AUDIT, headers=selected(ca, header)).status_code == 403
    # A different home tenant cannot borrow the seeded firm's active link.
    forged_firm = session(firm, "CA", firm_id=login.DEMO_TENANT)
    assert api.get(AUDIT, headers=selected(forged_firm, login.DEMO_CLIENT_TENANT)).status_code == 403
    unsigned = auth.encode(auth.session_claims(login.DEMO_TENANT, "CA"), b"wrong-key")
    assert api.get(AUDIT, headers=selected({"Authorization": f"Bearer {unsigned}"}, login.DEMO_CLIENT_TENANT)).status_code == 401
    own = api.get(AUDIT, headers=ca).json()["events"]
    assert [event["legal_name"] for event in own] == ["Firm"]


@pytest.mark.parametrize("inviter", ["CA", "OWNER"])
def test_only_counterpart_accepts_and_revocation_denies_next_read(api, inviter):
    firm, client, other = (new_tenant(api, name) for name in ("Firm", "Client", "Other"))
    ca, owner, outsider = session(firm, "CA"), session(client, "OWNER"), session(other, "OWNER")
    sender, receiver, counterpart = (ca, owner, client) if inviter == "CA" else (owner, ca, firm)
    scoped = selected(ca, client)
    invited = api.post(LINKS, headers=sender, json={"counterpart_id": counterpart})
    assert invited.status_code == 201 and invited.json()["accepted_at"] is None
    path = f"{LINKS}/{invited.json()['invitation_id']}"
    assert api.get(AUDIT, headers=scoped).status_code == 403
    assert api.post(f"{path}/accept", headers=sender).status_code == 404
    assert api.post(f"{path}/accept", headers=outsider).status_code == 404
    assert api.post(f"{path}/revoke", headers=outsider).status_code == 404
    assert api.post(f"{path}/accept", headers=receiver).status_code == 200
    assert api.get(LINKS, headers=ca).json()["links"][0]["legal_name"] == "Client"
    assert api.get(f"{LINKS}/current", headers=scoped).json()["client"]["legal_name"] == "Client"
    scoped_audit = api.get(AUDIT, headers=scoped)
    assert scoped_audit.headers["cache-control"] == "no-store"
    assert {event["tenant_id"] for event in scoped_audit.json()["events"]} == {client}
    assert api.get(AUDIT, headers=selected(ca, other)).status_code == 403
    assert api.get(AUDIT, headers=selected(owner, client)).status_code == 403
    assert api.get("/api/v1/workspace/notice-summary", headers=scoped).status_code == 403
    assert api.post("/api/v1/tally/bridges", headers=scoped, json={"company": "Client"}).status_code == 403
    assert api.post(f"{path}/revoke", headers=sender).status_code == 200
    assert api.get(AUDIT, headers=scoped).status_code == 403
    assert api.get(AUDIT, headers=ca).status_code == 200
    assert api.get(LINKS, headers=ca).json()["links"] == []
    new_invite = api.post(LINKS, headers=sender, json={"counterpart_id": counterpart})
    assert new_invite.status_code == 201 and new_invite.json()["invitation_id"] != invited.json()["invitation_id"]
    assert api.post(f"{path}/accept", headers=receiver).status_code == 404
    assert api.get(AUDIT, headers=scoped).status_code == 403
    for headers, expected in ((sender, ["INVITED", "REVOKED", "INVITED"]), (receiver, ["ACCEPTED"])):
        events = api.get(AUDIT, headers=headers).json()["events"]
        assert [event["action"].removeprefix("FIRM_CLIENT_")
                for event in events if event["action"].startswith("FIRM_CLIENT_")] == expected


def test_demo_seed_and_legacy_token(api, monkeypatch):
    monkeypatch.delenv("TAXSETU_PILOT", raising=False)
    monkeypatch.setenv("TAXSETU_DEMO_LOGIN", "1")
    reply = api.post("/api/v1/auth/login", json={"username": login.DEMO_CA, "password": login.DEMO_PASSWORD})
    token = reply.json()["token"]
    assert auth.decode(token, SECRET)["firm_id"] == login.DEMO_TENANT
    headers = {"Authorization": f"Bearer {token}"}
    assert api.get(f"{LINKS}/current", headers=selected(headers, login.DEMO_CLIENT_TENANT)).json()["client"]["legal_name"] == "Demo client business"
    legacy = auth.encode({"tenant_id": login.DEMO_TENANT, "role": "CA"}, SECRET)
    headers = {"Authorization": f"Bearer {legacy}"}
    assert api.get(AUDIT, headers=headers).status_code == 200
    assert api.get(AUDIT, headers=selected(headers, login.DEMO_CLIENT_TENANT)).status_code == 403


def test_pre_migration_postgres_fails_closed_and_preserves_unscoped_reads(monkeypatch):
    from psycopg.errors import UndefinedTable

    tenant, client = str(uuid.uuid4()), str(uuid.uuid4())
    attempted = []

    class PreMigrationPg:
        @contextmanager
        def tx(self, tenant_id):
            assert tenant_id == tenant
            yield self

        def execute(self, query, params=()):
            if "public.firm_clients" in query:
                attempted.append(params)
                raise UndefinedTable("missing firm_clients")
            assert "set_config" in query or "gst_registrations" in query
            return self

        def fetchall(self):
            return [("27ABCDE1000F1Z0", "27", "MONTHLY")]

    pg = PreMigrationPg()
    monkeypatch.setattr(store, "from_env", lambda: (store.PgDrafts(pg), store.PgAuditLog(pg)))
    api = TestClient(create_app(SECRET))
    ca = session(tenant, "CA")
    calendar = "/api/v1/compliance/calendar"
    assert api.get(calendar, headers=selected(ca, client)).status_code == 403
    assert attempted == [(tenant, client)]
    assert api.get(LINKS, headers=ca).status_code == 503
    assert api.get(calendar, headers=ca).json() == {
        "registrations": [{"gstin": "27ABCDE1000F1Z0", "state_code": "27", "filing_frequency": "MONTHLY"}],
    }
