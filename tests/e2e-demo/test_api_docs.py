import pytest
from fastapi.testclient import TestClient
from taxsetu_api.main import create_app


@pytest.mark.parametrize("env,status", [("production", 404), ("preview", 200), (None, 200)])
def test_api_docs_are_hidden_only_in_production(monkeypatch, env, status):
    if env:
        monkeypatch.setenv("VERCEL_ENV", env)
    else:
        monkeypatch.delenv("VERCEL_ENV", raising=False)
    client = TestClient(create_app(b"docs-test"))
    for path in ("/docs", "/redoc", "/openapi.json"):
        assert client.get(path).status_code == status


def test_the_live_api_home_sends_people_to_the_product(monkeypatch):
    monkeypatch.setenv("VERCEL_ENV", "production")
    r = TestClient(create_app(b"test-secret")).get("/", follow_redirects=False)
    assert r.status_code == 307 and r.headers["location"] == "https://kosh-ai-web.vercel.app"
