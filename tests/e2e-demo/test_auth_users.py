import uuid
from unittest.mock import Mock

import pytest
from fastapi.testclient import TestClient
from taxsetu_api import auth, users
from taxsetu_api.main import create_app

SECRET = b"users-test-secret-0123456789abcdef"
ADMIN = {"x-admin-key": "k" * 32}
CREATE = "/api/v1/auth/users"
LOGIN = "/api/v1/auth/login"
PASSWORD = "a long test password"


@pytest.fixture
def client(monkeypatch):
    for k in ("DATABASE_URL_APP", "DATABASE_URL", "TAXSETU_DEMO_LOGIN", "TAXSETU_GSP_BASE_URL", "TAXSETU_OTP_WEBHOOK_URL"):
        monkeypatch.delenv(k, raising=False)
    monkeypatch.setenv("TAXSETU_ADMIN_KEY", ADMIN["x-admin-key"])
    return TestClient(create_app(secret=SECRET, wa_secret=b"x"))


@pytest.fixture
def account(client):
    tenant = client.post("/api/v1/auth/tenants", headers=ADMIN, json={"legal_name": "Test Traders"})
    assert tenant.status_code == 200
    return {"tenant_id": tenant.json()["tenant_id"], "username": "test.owner-1", "password": PASSWORD,
            "display_name": "Test Owner", "role": "OWNER"}


def test_scrypt_round_trip_and_tamper():
    stored = users.hash_password(PASSWORD)
    assert stored.startswith("scrypt$16384$8$1$")
    assert stored != users.hash_password(PASSWORD)
    assert users.verify_password(PASSWORD, stored)
    assert not users.verify_password("wrong password", stored)
    prefix, digest = stored.rsplit("$", 1)
    different = "A" if digest[0] != "A" else "B"
    assert not users.verify_password(PASSWORD, prefix + "$" + different + digest[1:])
    assert not users.verify_password(PASSWORD, "scrypt$not-a-hash")


@pytest.mark.parametrize(("field", "value"), [
    ("username", "ab"), ("username", "a" * 41), ("username", "Uppercase"), ("username", "has space"),
    ("role", "ADMIN"), ("password", "short-pw"), ("password", "x" * 129), ("tenant_id", "bad-uuid"), ("display_name", ""),
])
def test_user_creation_validates_fields_without_echoing_password(client, account, field, value):
    body = {**account, field: value}
    r = client.post(CREATE, headers=ADMIN, json=body)
    assert r.status_code == 422
    assert body["password"] not in r.text


def test_user_creation_requires_admin_and_existing_tenant(client, account):
    assert client.post(CREATE, json=account).status_code == 401
    assert client.post(CREATE, headers={"x-admin-key": "wrong"}, json=account).status_code == 401
    assert client.post(CREATE, headers=ADMIN, json={**account, "tenant_id": str(uuid.uuid4())}).status_code == 404


def test_duplicate_username_across_tenants(client, account):
    assert client.post(CREATE, headers=ADMIN, json=account).status_code == 201
    other_tenant = client.post("/api/v1/auth/tenants", headers=ADMIN, json={"legal_name": "Other Traders"}).json()["tenant_id"]
    assert client.post(CREATE, headers=ADMIN, json={**account, "tenant_id": other_tenant}).status_code == 409


def test_created_owner_gets_normal_session_and_can_authorize_filing(client, account):
    created = client.post(CREATE, headers=ADMIN, json=account)
    assert created.status_code == 201
    assert set(created.json()) == {"user_id", "tenant_id", "username", "display_name", "role"}
    credentials = {"username": account["username"].upper(), "password": PASSWORD}
    signed_in = client.post(LOGIN, json=credentials)
    assert signed_in.status_code == 200
    session = signed_in.json()
    assert session["expires_in_s"] == 8 * 3600
    assert session["user"] == {"name": "Test Owner", "role": "OWNER", "demo": False}
    claims = auth.decode(session["token"], SECRET)
    assert claims.pop("exp") > 0
    assert claims == {"tenant_id": account["tenant_id"], "role": "OWNER", "name": "Test Owner", "sub": "test.owner-1"}
    bearer = {"Authorization": "Bearer " + session["token"]}
    log = client.get("/api/v1/audit", headers=bearer).json()
    assert log["valid"]
    event = log["events"][-1]
    assert event["action"] == "USER_CREATED" and event["actor_role"] == "ADMIN"
    assert event["user_id"] == created.json()["user_id"]
    assert PASSWORD not in str(event) and "password_hash" not in event

    draft = client.post("/api/v1/itr/ABCDE1234F/compute-and-stage", headers=bearer,
                        json={"digital_turnover": "2000000", "cash_turnover": "0"}).json()
    otp = client.post(f"/api/v1/hitl/request-otp/{draft['draft_id']}", headers=bearer).json()["mock_otp"]
    filing = client.post("/api/v1/hitl/authorize-filing", headers=bearer, json={
        "draft_id": draft["draft_id"], "payload_sha256": draft["payload_sha256"], "otp_or_signature": otp})
    assert filing.status_code == 200 and filing.json()["status"] == "FILED_VERIFIED"


def test_wrong_and_disabled_accounts_get_the_same_failure(client, account, monkeypatch):
    assert client.post(CREATE, headers=ADMIN, json=account).status_code == 201
    credentials = {"username": account["username"], "password": PASSWORD}
    wrong = client.post(LOGIN, json={**credentials, "password": "wrong password"})
    original_lookup = users.MemoryUsers.lookup

    def disabled_lookup(store, username):
        user = original_lookup(store, username)
        user.disabled = True
        return user

    monkeypatch.setattr(users.MemoryUsers, "lookup", disabled_lookup)
    disabled = client.post(LOGIN, json=credentials)
    assert disabled.status_code == wrong.status_code == 401
    assert disabled.json() == wrong.json() == {"detail": "Wrong username or password."}


def test_missing_user_verifies_against_the_fixed_dummy_hash(client, monkeypatch):
    verify = Mock(wraps=users.verify_password)
    monkeypatch.setattr(users, "verify_password", verify)
    response = client.post(LOGIN, json={"username": "does.not.exist", "password": PASSWORD})
    assert response.status_code == 401
    verify.assert_called_once_with(PASSWORD, users.DUMMY_HASH)


def test_broken_user_store_fails_closed_not_500():
    from taxsetu_api import login

    class Broken:
        def lookup(self, username):
            raise RuntimeError("function auth_lookup_user does not exist")

    assert login.authenticate("someone.real", "a-long-password", Broken()) is None
