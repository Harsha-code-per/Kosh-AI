"""Migration 0014 on real Postgres: enrolment, sign-in with a code, replay refusal across the atomic step update,
single-use recovery codes, admin reset, and the MFA audit actions accepted by the audit constraint."""
import os
import uuid

import pytest
from fastapi.testclient import TestClient
from taxsetu_api import mfa
from taxsetu_api.main import create_app
from taxsetu_api.store import Pg

SECRET = b"pg-mfa-test-secret-0123456789abcdef"
ADMIN = {"x-admin-key": "k" * 32}
PASSWORD = "a long test password"


@pytest.fixture
def client(monkeypatch):
    psycopg = pytest.importorskip("psycopg")
    url = os.environ.get("DATABASE_URL_APP", "postgresql://taxsetu_app:taxsetu_app@localhost:5432/taxsetu")
    try:
        with psycopg.connect(url, connect_timeout=2) as conn:
            conn.execute("SELECT public.auth_mfa_clear('nobody-here')")
    except (psycopg.OperationalError, psycopg.errors.UndefinedFunction):
        pytest.skip("Postgres with migration 0014 is required")
    for k in ("TAXSETU_DEMO_LOGIN", "TAXSETU_PILOT", "TAXSETU_MFA_REQUIRED"):
        monkeypatch.delenv(k, raising=False)
    monkeypatch.setenv("DATABASE_URL_APP", url)
    monkeypatch.setenv("TAXSETU_ADMIN_KEY", ADMIN["x-admin-key"])
    monkeypatch.setenv("TAXSETU_MFA_KEY", "m" * 40)
    tenant = str(uuid.uuid4())
    with Pg(url).tx(tenant) as conn:
        conn.execute("INSERT INTO tenants (tenant_id, legal_name, entity_type) VALUES (%s, 'MFA test', 'PROPRIETORSHIP')", (tenant,))
    c = TestClient(create_app(secret=SECRET, wa_secret=b"x"))
    username = "mfa." + uuid.uuid4().hex[:12]
    r = c.post("/api/v1/auth/users", headers=ADMIN, json={"tenant_id": tenant, "username": username, "password": PASSWORD,
                                                          "display_name": "MFA Owner", "role": "OWNER"})
    assert r.status_code == 201, r.text
    return c, username, url


def test_full_mfa_cycle_on_postgres(client):
    c, username, url = client
    login = lambda: c.post("/api/v1/auth/login", json={"username": username, "password": PASSWORD}).json()
    token = login()["token"]
    h = {"Authorization": "Bearer " + token}
    secret = c.post("/api/v1/auth/mfa/enroll", headers=h).json()["secret"]
    done = c.post("/api/v1/auth/mfa/confirm", headers=h, json={"code": mfa.code_at(secret, mfa.current_step())})
    assert done.status_code == 200, done.text
    codes = done.json()["recovery_codes"]

    with Pg(url).tx(None) as conn:                       # stored sealed, never the plain secret or codes
        row = conn.execute("SELECT mfa_secret, mfa_enabled, mfa_recovery FROM public.auth_lookup_user(%s)", (username,)).fetchone()
    assert row[1] is True and secret not in row[0] and len(row[2]) == len(codes) and not set(codes) & set(row[2])

    code = mfa.code_at(secret, mfa.current_step() + 1)
    first = c.post("/api/v1/auth/login/mfa", json={"mfa_token": login()["mfa_token"], "code": code})
    assert first.status_code == 200, first.text
    assert c.post("/api/v1/auth/login/mfa", json={"mfa_token": login()["mfa_token"], "code": code}).status_code == 401

    rc = c.post("/api/v1/auth/login/mfa", json={"mfa_token": login()["mfa_token"], "recovery_code": codes[0]})
    assert rc.status_code == 200
    assert c.post("/api/v1/auth/login/mfa", json={"mfa_token": login()["mfa_token"], "recovery_code": codes[0]}).status_code == 401

    session = {"Authorization": "Bearer " + rc.json()["token"]}
    assert c.get("/api/v1/auth/mfa", headers=session).json()["recovery_left"] == len(codes) - 1
    assert c.post(f"/api/v1/auth/users/{username}/mfa/reset", headers=ADMIN).status_code == 200
    assert "token" in login()
    events = str(c.get("/api/v1/audit", headers=session).json())
    for action in ("MFA_ENROLLED", "MFA_RECOVERY_USED", "MFA_RESET"):
        assert action in events
