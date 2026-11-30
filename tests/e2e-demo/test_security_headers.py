"""Security header checks for the FastAPI gateway."""
import pytest
from fastapi.testclient import TestClient
from taxsetu_api import auth
from taxsetu_api.main import create_app

SECRET = b"security-headers-test-secret-012345"


@pytest.fixture
def client(monkeypatch):
    for key in ("DATABASE_URL_APP", "DATABASE_URL", "TAXSETU_ADMIN_KEY", "ANTHROPIC_API_KEY"):
        monkeypatch.delenv(key, raising=False)
    return TestClient(create_app(secret=SECRET, wa_secret=b"x"))


def _auth_header(tenant_id="00000000-0000-4000-8000-0000000000a1", role="OWNER"):
    return {"Authorization": "Bearer " + auth.encode({"tenant_id": tenant_id, "role": role}, SECRET)}


def _assert_base_headers(response):
    assert response.headers.get("x-content-type-options") == "nosniff"
    assert response.headers.get("referrer-policy") == "no-referrer"
    assert response.headers.get("strict-transport-security") == "max-age=63072000; includeSubDomains"


def test_public_and_sandbox_routes_carry_security_headers_without_no_store(client):
    for path in ("/health", "/api/v1/demo/storyline", "/api/v1/books/sandbox/examples"):
        response = client.get(path)
        assert response.status_code == 200
        _assert_base_headers(response)
        assert "no-store" not in response.headers.get("cache-control", "").lower()

    # Non-/api/ routes do not gain no-store even if an Authorization header is sent.
    health_auth = client.get("/health", headers=_auth_header())
    assert health_auth.status_code == 200
    _assert_base_headers(health_auth)
    assert "no-store" not in health_auth.headers.get("cache-control", "").lower()


def test_authenticated_api_routes_add_cache_control_no_store(client):
    authed = client.get("/api/v1/books", headers=_auth_header())
    assert authed.status_code == 200
    _assert_base_headers(authed)
    assert authed.headers.get("cache-control") == "no-store"

    # Unauthenticated refusal still carries security headers and does not add no-store.
    unauthed = client.get("/api/v1/books")
    assert unauthed.status_code == 401
    _assert_base_headers(unauthed)
    assert "no-store" not in unauthed.headers.get("cache-control", "").lower()

    # Blank Authorization header does not count as authenticated.
    blank_auth = client.get("/api/v1/books/sandbox/examples", headers={"Authorization": "   "})
    assert blank_auth.status_code == 200
    _assert_base_headers(blank_auth)
    assert "no-store" not in blank_auth.headers.get("cache-control", "").lower()
