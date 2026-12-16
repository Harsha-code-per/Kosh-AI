"""Every /api/v1 route names its roles or is on the public list below, and docs/AUTH.md states the same roles."""
import re
from pathlib import Path

import pytest
from fastapi import Depends, FastAPI
from fastapi.routing import APIRoute
from fastapi.testclient import TestClient
from taxsetu_api import auth
from taxsetu_api.main import create_app

SECRET = b"s3cret"
AUTH_MD = Path(__file__).parents[2] / "docs" / "AUTH.md"

# Open on purpose. Anything else under /api/v1 without need(...) fails the build.
PUBLIC = {
    ("GET", "/api/v1/auth/demo-info"), ("POST", "/api/v1/auth/login"),
    # checked by the admin key
    ("POST", "/api/v1/auth/dev-token"), ("POST", "/api/v1/auth/users"), ("POST", "/api/v1/auth/tenants"), ("POST", "/api/v1/auth/users/{username}/mfa/reset"),
    # two-step sign-in: login/mfa checks a signed 5-minute challenge; the others check the session themselves,
    # because they must accept the set-up-only session that need(...) refuses (see account() in login.py)
    ("POST", "/api/v1/auth/login/mfa"), ("GET", "/api/v1/auth/mfa"), ("POST", "/api/v1/auth/mfa/enroll"),
    ("POST", "/api/v1/auth/mfa/confirm"), ("POST", "/api/v1/auth/mfa/disable"),
    # checked by a provider signature or verify token
    ("GET", "/api/v1/webhooks/whatsapp"), ("POST", "/api/v1/webhooks/whatsapp"), ("POST", "/api/v1/webhooks/twilio-whatsapp"),
    # checked by a signed, expiring link for one invoice (supplier_replies.py); the supplier has no account
    ("GET", "/api/v1/supplier-replies/{token}"), ("POST", "/api/v1/supplier-replies/{token}"),
    # checked by a single-use pairing code
    ("POST", "/api/v1/tally/bridge/pair"),
    # stateless, fake data only
    ("GET", "/api/v1/demo/storyline"),
    ("GET", "/api/v1/tally/sandbox/starter-pack"), ("POST", "/api/v1/tally/sandbox/entry"),
    ("POST", "/api/v1/tally/sandbox/bank-statement"), ("POST", "/api/v1/tally/sandbox/voucher-xml"),
    ("GET", "/api/v1/books/sandbox/examples"), ("GET", "/api/v1/books/sandbox/examples/{name}"),
    ("POST", "/api/v1/books/sandbox/convert"), ("POST", "/api/v1/books/sandbox/parse-csv"),
}


def api_routes(routes):
    """Walk nested routers too: newer FastAPI keeps include_router() as one wrapper object instead of flattening it."""
    for route in routes:
        if isinstance(route, APIRoute):
            yield route
        elif hasattr(route, "original_router"):
            yield from api_routes(route.original_router.routes)
        else:      # a mount or websocket would skip the check, so refuse it until this walker understands it
            assert getattr(route, "path", "") in {"/openapi.json", "/docs", "/docs/oauth2-redirect", "/redoc"}, f"unchecked route {route!r}"


def roles_of(dependant):
    for dep in dependant.dependencies:
        if (roles := getattr(dep.call, "roles", None)) is not None:
            return roles
        if (roles := roles_of(dep)) is not None:
            return roles
    return None


def role_map(app) -> dict:
    return {(method, route.path): roles_of(route.dependant)
            for route in api_routes(app.routes) if route.path.startswith("/api/v1") for method in route.methods}


@pytest.fixture(scope="module")
def app():
    return create_app(SECRET, b"wa-secret")


def test_every_api_route_names_its_roles_or_is_listed_as_public(app):
    found = role_map(app)
    assert ("GET", "/api/v1/workspace/{kind}") in found      # the nested router is really being walked
    assert {key for key, roles in found.items() if roles is None} == PUBLIC


def test_the_walker_catches_a_route_without_roles():
    app = FastAPI()

    @app.get("/api/v1/leak")
    def leak(_=Depends(lambda: {"role": "OWNER"})):
        return {}
    assert role_map(app) == {("GET", "/api/v1/leak"): None}


def test_every_guarded_route_refuses_every_other_role_and_a_missing_token(app):
    client = TestClient(app)
    for (method, path), roles in role_map(app).items():
        if roles is None:
            continue
        url = re.sub(r"\{\w+\}", "x", path)
        assert client.request(method, url).status_code == 401, (method, path)
        for role in auth.ROLES - roles:
            token = auth.encode({"role": role, "tenant_id": "T1"}, SECRET)
            reply = client.request(method, url, headers={"Authorization": f"Bearer {token}"})
            assert reply.status_code == 403, (method, path, role)


@pytest.mark.parametrize("role, method, path", [
    ("OWNER", "GET", "/api/v1/tally/bridge/pending"),          # the Tally bridge program only
    ("CA", "POST", "/api/v1/hitl/authorize-filing"),           # a CA never signs a filing for the client
    ("CLERK", "POST", "/api/v1/tally/batches/x/approve"),      # a clerk drafts, the owner or CA approves
    ("EMPLOYEE", "GET", "/api/v1/audit"),
    ("DRIVER", "POST", "/api/v1/ewb/generate-or-defend"),      # no driver accounts exist
    ("BRIDGE", "GET", "/api/v1/tally/batches"),
    ("PAIR", "GET", "/api/v1/tally/bridge/pending"),
])
def test_each_role_is_refused_where_it_matters(app, role, method, path):
    token = auth.encode({"role": role, "tenant_id": "T1"}, SECRET)
    assert TestClient(app).request(method, path, headers={"Authorization": f"Bearer {token}"}).status_code == 403


def test_audit_returns_only_the_callers_tenant(app):
    app.state.gate.audit.append("T-other", "OWNER", "TENANT_CREATED", legal_name="Other")
    app.state.gate.audit.append("T-mine", "OWNER", "TENANT_CREATED", legal_name="Mine")
    for role in ("OWNER", "CA"):
        token = auth.encode({"role": role, "tenant_id": "T-mine"}, SECRET)
        body = TestClient(app).get("/api/v1/audit", headers={"Authorization": f"Bearer {token}"}).json()
        assert len(body["events"]) == 1 and "Other" not in str(body)


@pytest.mark.parametrize("role", ["CA", "CLERK", "OWNER"])
def test_shared_audit_activity_role(app, role):
    tenant = f"activity-{role}"
    app.state.gate.audit.append("T-other", "CA", "OTHER_ACTION")
    app.state.gate.audit.append(tenant, "CA", "RECON_COMPLETED", internal="staff detail")
    token = auth.encode({"role": role, "tenant_id": tenant}, SECRET)
    client = TestClient(app)
    headers = {"Authorization": f"Bearer {token}"}
    activity = client.get("/api/v1/audit/activity", headers=headers)
    assert activity.status_code == 200
    event, = activity.json()["events"]
    assert event == {"sequence": 1, "actor_role": "CA", "action": "RECON_COMPLETED", "ts": event["ts"]}
    assert client.get("/api/v1/audit", headers=headers).status_code == (403 if role == "CLERK" else 200)


@pytest.mark.parametrize("role", ["CA", "CLERK", "OWNER", "EMPLOYEE"])
def test_calendar_roles_without_saved_registrations(app, role):
    token = auth.encode({"role": role, "tenant_id": "T-mine"}, SECRET)
    response = TestClient(app).get("/api/v1/compliance/calendar", headers={"Authorization": f"Bearer {token}"})
    if role == "EMPLOYEE":
        assert response.status_code == 403
    else:
        assert response.status_code == 200 and response.json() == {"registrations": []}


def test_auth_md_role_table_matches_the_code(app):
    rows = re.findall(r"^\| (GET|POST|PUT|DELETE) \| `(/[^`]+)` \| ([A-Z, ]+) \| \S", AUTH_MD.read_text(encoding="utf-8"), re.M)
    documented = {(method, "/api/v1" + path): frozenset(roles.split(", ")) for method, path, roles in rows}
    assert len(documented) == len(rows), "a route is listed twice"
    assert documented == {key: roles for key, roles in role_map(app).items() if roles is not None}


def test_two_step_sign_in_routes_refuse_a_missing_or_forged_token(app):
    client, forged = TestClient(app), auth.encode({"role": "OWNER", "tenant_id": "T1"}, b"not-the-secret")
    for method, path in [("GET", "/api/v1/auth/mfa"), ("POST", "/api/v1/auth/mfa/enroll"), ("POST", "/api/v1/auth/mfa/confirm"), ("POST", "/api/v1/auth/mfa/disable")]:
        for headers in ({}, {"Authorization": f"Bearer {forged}"}):
            assert client.request(method, path, headers=headers, json={"code": "000000"}).status_code == 401, (method, path)
    assert client.post("/api/v1/auth/login/mfa", json={"mfa_token": forged, "code": "000000"}).status_code == 401
    assert client.post("/api/v1/auth/users/x/mfa/reset").status_code in (401, 403, 404)
