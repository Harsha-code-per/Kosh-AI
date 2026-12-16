"""Two-step sign-in (TOTP): RFC 6238 vectors, enrolment, sign-in with a code or a recovery code, replay refusal,
set-up-only sessions when MFA is required, admin reset, and the demo account staying out of it."""
import base64

import pytest
from fastapi.testclient import TestClient
from taxsetu_api import auth, login, mfa
from taxsetu_api.main import create_app

SECRET = b"mfa-test-secret-0123456789abcdef"
ADMIN = {"x-admin-key": "k" * 32}
PASSWORD = "a long test password"
RFC_KEY = base64.b32encode(b"12345678901234567890").decode().rstrip("=")      # RFC 6238 Appendix B, SHA-1


@pytest.mark.parametrize(("t", "code"), [(59, "287082"), (1111111109, "081804"), (1111111111, "050471"),
                                         (1234567890, "005924"), (2000000000, "279037"), (20000000000, "353130")])
def test_rfc6238_sha1_vectors(t, code):
    assert mfa.code_at(RFC_KEY, t // 30) == code          # the RFC lists 8 digits; these are the last 6


def test_window_replay_and_format():
    now = 1_700_000_000.0
    here = mfa.current_step(now)
    for drift in (-1, 0, 1):
        assert mfa.match_step(RFC_KEY, mfa.code_at(RFC_KEY, here + drift), 0, now) == here + drift
    for drift in (-2, 2):
        assert mfa.match_step(RFC_KEY, mfa.code_at(RFC_KEY, here + drift), 0, now) is None
    assert mfa.match_step(RFC_KEY, mfa.code_at(RFC_KEY, here), here, now) is None             # already used
    assert mfa.match_step(RFC_KEY, "12 34 5", 0, now) is None and mfa.match_step(RFC_KEY, "abcdef", 0, now) is None
    assert mfa.otpauth_uri(RFC_KEY, "a.b").startswith("otpauth://totp/Kosh%20AI%3Aa.b?secret=")


def test_recovery_codes_are_readable_and_distinct():
    codes = mfa.recovery_codes()
    assert len(set(codes)) == mfa.RECOVERY_COUNT and all(len(c) == 9 and c[4] == "-" for c in codes)
    assert mfa.normalise_recovery(" ABCD efgh ") == "abcd-efgh" and mfa.normalise_recovery("abc") == ""


def test_seal_needs_a_key(monkeypatch):
    monkeypatch.delenv("TAXSETU_MFA_KEY", raising=False)
    assert not mfa.configured()
    with pytest.raises(mfa.NotConfigured):
        mfa.seal(RFC_KEY)
    monkeypatch.setenv("TAXSETU_MFA_KEY", "m" * 40)
    sealed = mfa.seal(RFC_KEY)
    assert RFC_KEY not in sealed and mfa.unseal(sealed) == RFC_KEY


@pytest.fixture
def client(monkeypatch):
    for k in ("DATABASE_URL_APP", "DATABASE_URL", "TAXSETU_DEMO_LOGIN", "TAXSETU_PILOT", "TAXSETU_MFA_REQUIRED"):
        monkeypatch.delenv(k, raising=False)
    monkeypatch.setenv("TAXSETU_ADMIN_KEY", ADMIN["x-admin-key"])
    monkeypatch.setenv("TAXSETU_MFA_KEY", "m" * 40)
    c = TestClient(create_app(secret=SECRET, wa_secret=b"x"))
    tenant = c.post("/api/v1/auth/tenants", headers=ADMIN, json={"legal_name": "Test Traders"}).json()["tenant_id"]
    r = c.post("/api/v1/auth/users", headers=ADMIN, json={"tenant_id": tenant, "username": "test.ca", "password": PASSWORD,
                                                          "display_name": "Test CA", "role": "CA"})
    assert r.status_code == 201, r.text
    return c


def password_login(client):
    r = client.post("/api/v1/auth/login", json={"username": "Test.CA", "password": PASSWORD})
    assert r.status_code == 200, r.text
    return r.json()


def bearer(token):
    return {"Authorization": "Bearer " + token}


def enrol(client):
    token = password_login(client)["token"]
    started = client.post("/api/v1/auth/mfa/enroll", headers=bearer(token)).json()
    secret = started["secret"]
    assert started["otpauth_uri"].startswith("otpauth://totp/") and "test.ca" in started["otpauth_uri"]
    done = client.post("/api/v1/auth/mfa/confirm", headers=bearer(token), json={"code": mfa.code_at(secret, mfa.current_step())})
    assert done.status_code == 200, done.text
    return secret, done.json()


def test_enrol_then_password_alone_is_not_enough(client):
    secret, done = enrol(client)
    assert len(done["recovery_codes"]) == mfa.RECOVERY_COUNT and done["token"]
    first = password_login(client)
    assert first["mfa_required"] is True and "token" not in first
    with pytest.raises(ValueError):                                 # the challenge is signed with a different key: never a session
        auth.decode(first["mfa_token"], SECRET)
    assert client.get("/api/v1/audit", headers=bearer(first["mfa_token"])).status_code == 401
    # the enrolment step was used, so wait for the next one (simulated by using the next step's code)
    code = mfa.code_at(secret, mfa.current_step() + 1)
    r = client.post("/api/v1/auth/login/mfa", json={"mfa_token": first["mfa_token"], "code": code})
    assert r.status_code == 200, r.text
    assert r.json()["user"] == {"name": "Test CA", "role": "CA", "demo": False}
    assert client.get("/api/v1/audit", headers=bearer(r.json()["token"])).status_code == 200
    again = client.post("/api/v1/auth/login/mfa", json={"mfa_token": password_login(client)["mfa_token"], "code": code})
    assert again.status_code == 401                                 # the same code cannot be replayed


def test_recovery_code_works_once_and_is_audited(client):
    _, done = enrol(client)
    rc = done["recovery_codes"][0]
    ok = client.post("/api/v1/auth/login/mfa", json={"mfa_token": password_login(client)["mfa_token"], "recovery_code": rc.upper()})
    assert ok.status_code == 200, ok.text
    reuse = client.post("/api/v1/auth/login/mfa", json={"mfa_token": password_login(client)["mfa_token"], "recovery_code": rc})
    assert reuse.status_code == 401
    events = client.get("/api/v1/audit", headers=bearer(ok.json()["token"])).json()
    actions = [e["action"] for e in (events["events"] if isinstance(events, dict) else events)]
    assert "MFA_ENROLLED" in actions and "MFA_RECOVERY_USED" in actions
    assert rc not in str(events)                                    # codes never reach the audit log


def test_wrong_codes_are_throttled(client):
    enrol(client)
    challenge = password_login(client)["mfa_token"]
    for _ in range(login.MAX_FAILURES):
        assert client.post("/api/v1/auth/login/mfa", json={"mfa_token": challenge, "code": "000000"}).status_code == 401
    assert client.post("/api/v1/auth/login/mfa", json={"mfa_token": challenge, "code": "000000"}).status_code == 429


def test_required_mode_gives_a_set_up_only_session(client, monkeypatch):
    monkeypatch.setenv("TAXSETU_MFA_REQUIRED", "1")
    body = password_login(client)
    assert body["user"]["mfa_setup"] is True
    h = bearer(body["token"])
    assert client.get("/api/v1/audit", headers=h).status_code == 403          # nothing else until enrolled
    assert client.get("/api/v1/auth/mfa", headers=h).json() == {"enabled": False, "required": True, "recovery_left": 0}
    secret = client.post("/api/v1/auth/mfa/enroll", headers=h).json()["secret"]
    done = client.post("/api/v1/auth/mfa/confirm", headers=h, json={"code": mfa.code_at(secret, mfa.current_step())}).json()
    assert "mfa_setup" not in done["user"]
    assert client.get("/api/v1/audit", headers=bearer(done["token"])).status_code == 200
    code = mfa.code_at(secret, mfa.current_step() + 1)
    assert client.post("/api/v1/auth/mfa/disable", headers=bearer(done["token"]), json={"code": code}).status_code == 403


def test_disable_with_a_code(client):
    secret, done = enrol(client)
    h = bearer(done["token"])
    assert client.post("/api/v1/auth/mfa/disable", headers=h, json={"code": "123456"}).status_code == 400
    r = client.post("/api/v1/auth/mfa/disable", headers=h, json={"code": mfa.code_at(secret, mfa.current_step() + 1)})
    assert r.status_code == 200 and r.json() == {"enabled": False}
    assert "token" in password_login(client)


def test_admin_reset_for_a_lost_phone(client):
    enrol(client)
    assert client.post("/api/v1/auth/users/test.ca/mfa/reset").status_code in (401, 403)
    assert client.post("/api/v1/auth/users/nobody/mfa/reset", headers=ADMIN).status_code == 404
    r = client.post("/api/v1/auth/users/test.ca/mfa/reset", headers=ADMIN)
    assert r.status_code == 200 and r.json() == {"username": "test.ca", "mfa_enabled": False}
    assert "token" in password_login(client)


def test_demo_and_unconfigured_servers_are_refused(client, monkeypatch):
    monkeypatch.setenv("TAXSETU_DEMO_LOGIN", "1")
    demo = client.post("/api/v1/auth/login", json={"username": login.DEMO_USER, "password": login.DEMO_PASSWORD}).json()
    assert client.post("/api/v1/auth/mfa/enroll", headers=bearer(demo["token"])).status_code == 403
    monkeypatch.delenv("TAXSETU_MFA_KEY")
    assert client.post("/api/v1/auth/mfa/enroll", headers=bearer(password_login(client)["token"])).status_code == 503
