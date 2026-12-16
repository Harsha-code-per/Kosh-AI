"""Workspace HTTP contract, with a live Postgres isolation check when available."""
import os
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

import pytest
from fastapi.testclient import TestClient
from taxsetu_api import auth
from taxsetu_api.main import create_app
from taxsetu_api.store import Pg

SECRET = b"workspace-api-test-secret-0123456789"
ROOT = "/api/v1/workspace"
NOTICES = f"{ROOT}/notice"
APP = os.environ.get("DATABASE_URL_APP", "postgresql://taxsetu_app:taxsetu_app@localhost:5432/taxsetu")


def token(tenant="tenant-a", role="CA"):
    return {"Authorization": "Bearer " + auth.encode({"tenant_id": tenant, "role": role}, SECRET)}


@pytest.fixture
def client(monkeypatch):
    monkeypatch.delenv("DATABASE_URL_APP", raising=False)
    monkeypatch.delenv("DATABASE_URL", raising=False)
    with TestClient(create_app(secret=SECRET)) as client:
        yield client


def test_crud_order_and_metadata_only_audit(client):
    headers = token()
    doc_id = "notice.1_a-b:c"
    url = f"{NOTICES}/{doc_id}"
    data = {"amount": 12, "text": "₹ private workspace contents", "nested": [True, None, {"x": 1}]}
    first = client.put(url, headers=headers, json={"data": data})
    assert first.status_code == 200
    metadata = first.json()
    assert set(metadata) == {"doc_id", "updated_at", "size_bytes"}
    assert metadata["doc_id"] == doc_id
    assert metadata["size_bytes"] == len('{"amount":12,"text":"₹ private workspace contents","nested":[true,null,{"x":1}]}'.encode())
    assert client.get(url, headers=headers).json() == {
        "doc_id": doc_id, "kind": "notice", "updated_at": metadata["updated_at"], "data": data,
    }

    second = client.put(f"{NOTICES}/second", headers=headers, json={"data": {}})
    assert second.status_code == 200 and second.json()["size_bytes"] == 2
    assert client.get(NOTICES, headers=headers).json() == {"docs": [second.json(), metadata]}
    updated = client.put(url, headers=headers, json={"data": {"changed": True}})
    assert updated.status_code == 200
    assert datetime.fromisoformat(updated.json()["updated_at"]) >= datetime.fromisoformat(metadata["updated_at"])
    assert client.get(NOTICES, headers=headers).json() == {"docs": [updated.json(), second.json()]}
    assert client.get(url, headers=headers).json()["data"] == {"changed": True}

    for _ in range(2):
        deleted = client.delete(url, headers=headers)
        assert deleted.status_code == 204 and deleted.content == b""
    assert client.get(url, headers=headers).status_code == 404
    assert client.get(NOTICES, headers=headers).json() == {"docs": [second.json()]}

    audit = client.get("/api/v1/audit", headers=headers).json()
    assert audit["valid"]
    assert [(e["action"], e["kind"], e["doc_id"]) for e in audit["events"]] == [
        ("WORKSPACE_DOC_SAVED", "notice", doc_id),
        ("WORKSPACE_DOC_SAVED", "notice", "second"),
        ("WORKSPACE_DOC_SAVED", "notice", doc_id),
        ("WORKSPACE_DOC_DELETED", "notice", doc_id),
        ("WORKSPACE_DOC_DELETED", "notice", doc_id),
    ]
    assert all(
        set(e) == {"action", "kind", "doc_id", "tenant_id", "actor_role", "ts", "prev_event_hash", "event_hash", "sequence"}
        for e in audit["events"]
    )


@pytest.mark.parametrize("body", [
    '"private-sentinel"',
    '{"data":"private-sentinel"}',
    '{"data":["private-sentinel"]}',
    '{"data":null,"private-sentinel":1}',
    '{"private-sentinel":1}',
    '{"data":{"private-sentinel":',
    '{"data":{"private-sentinel":1e999}}',
    r'{"data":{"private-sentinel":"\u0000"}}',
    r'{"data":{"private-sentinel":"\ud800"}}',
])
def test_invalid_body_is_422_without_echo(client, body):
    response = client.put(f"{NOTICES}/item", headers={**token(), "Content-Type": "application/json"}, content=body)
    assert response.status_code == 422
    assert "private-sentinel" not in response.text


def test_invalid_path_is_422_without_echo(client):
    for path in (f"{ROOT}/private-sentinel", f"{ROOT}/private-sentinel/item",
                 f"{NOTICES}/private-sentinel%21", f"{NOTICES}/private-sentinel%0A", f"{NOTICES}/{'x' * 65}"):
        response = client.get(path, headers=token())
        assert response.status_code == 422
        assert "private-sentinel" not in response.text


def test_size_cap_uses_serialized_utf8_bytes(client):
    url = f"{NOTICES}/large"
    headers = token()
    text = "é" * ((2_097_152 - len('{"x":""}')) // 2)
    ok = client.put(url, headers=headers, json={"data": {"x": text}})
    assert ok.status_code == 200 and ok.json()["size_bytes"] == 2_097_152
    rejected = client.put(url, headers=headers, json={"data": {"x": text + "private-sentinel"}})
    assert rejected.status_code == 413 and "private-sentinel" not in rejected.text
    assert client.get(NOTICES, headers=headers).json() == {"docs": [ok.json()]}


def test_quota_is_per_kind_and_tenant_and_allows_updates(client):
    headers = token()

    def save(doc_id, payload=None):
        return client.put(f"{NOTICES}/{doc_id}", headers=headers, json={"data": payload or {}})

    for i in range(99):
        assert save(i).status_code == 200
    with ThreadPoolExecutor(max_workers=2) as workers:
        outcomes = list(workers.map(save, (99, 100)))
    assert sorted(r.status_code for r in outcomes) == [200, 409]
    rejected = save(101, {"private-sentinel": 1})
    assert rejected.status_code == 409
    assert isinstance(rejected.json()["detail"], str) and "private-sentinel" not in rejected.text
    assert save(0, {"changed": True}).status_code == 200
    docs = client.get(NOTICES, headers=headers).json()["docs"]
    assert len(docs) == 100 and docs[0]["doc_id"] == "0"
    assert client.put(f"{ROOT}/import_run/101", headers=headers, json={"data": {}}).status_code == 200
    assert client.put(f"{NOTICES}/101", headers=token("tenant-b"), json={"data": {}}).status_code == 200
    assert client.delete(f"{NOTICES}/0", headers=headers).status_code == 204
    assert save(101).status_code == 200


def test_workspace_roles(client):
    for role in ("OWNER", "DRIVER", "EMPLOYEE", "BRIDGE", "PAIR"):
        headers = token(role=role)
        assert client.get(NOTICES, headers=headers).status_code == 403
        url = f"{NOTICES}/item"
        assert client.get(url, headers=headers).status_code == 403
        assert client.put(url, headers=headers, json={"data": {}}).status_code == 403
        assert client.delete(url, headers=headers).status_code == 403
    assert client.get(NOTICES).status_code == 401
    for role in ("CA", "CLERK"):
        assert client.put(f"{NOTICES}/item", headers=token(role=role), json={"data": {}}).status_code == 200


@pytest.mark.parametrize("role", ["CA", "CLERK", "OWNER"])
def test_notice_page_role(client, role):
    path = f"{NOTICES}/tracker"
    item = {"id": 1, "type": "ASMT-10", "dueDate": "2026-12-18", "progress": "drafting",
            "outline": "staff-only draft", "reference": "staff-only reference"}
    assert client.put(path, headers=token(), json={"data": {"items": [item]}}).status_code == 200
    headers = token(role=role)
    raw = client.get(path, headers=headers)
    summary = client.get(f"{ROOT}/notice-summary", headers=headers)
    if role == "OWNER":
        assert raw.status_code == 403
        assert summary.json() == {"items": [{"id": 1, "type": "ASMT-10", "dueDate": "2026-12-18", "progress": "drafting"}]}
        assert client.get(f"{ROOT}/notice-summary", headers=token("tenant-b", role)).json() == {"items": []}
    else:
        assert raw.json()["data"] == {"items": [item]}
        assert summary.status_code == 403


def assert_tenant_isolation(client, a, b):
    url = f"{NOTICES}/shared"
    assert client.put(url, headers=token(b), json={"data": {"tenant": "b"}}).status_code == 200
    assert client.get(url, headers=token(a)).status_code == 404
    assert client.get(NOTICES, headers=token(a)).json() == {"docs": []}
    assert client.put(url, headers=token(a), json={"data": {"tenant": "a"}}).status_code == 200
    assert client.get(url, headers=token(a)).json()["data"] == {"tenant": "a"}
    assert client.get(url, headers=token(b)).json()["data"] == {"tenant": "b"}
    assert client.delete(url, headers=token(a)).status_code == 204
    assert client.get(url, headers=token(b)).json()["data"] == {"tenant": "b"}


def test_memory_tenant_isolation(client):
    assert_tenant_isolation(client, "tenant-a", "tenant-b")


def test_postgres_tenant_isolation(monkeypatch):
    psycopg = pytest.importorskip("psycopg", reason="psycopg not installed")
    try:
        with psycopg.connect(APP, connect_timeout=2) as conn:
            conn.execute("SELECT 1 FROM workspace_docs LIMIT 0")
    except (psycopg.OperationalError, psycopg.errors.UndefinedTable) as exc:
        pytest.skip(f"no live Postgres with migration 0009: {type(exc).__name__}")

    monkeypatch.setenv("DATABASE_URL_APP", APP)
    pg = Pg(APP)
    a, b = str(uuid.uuid4()), str(uuid.uuid4())
    for tenant in (a, b):
        with pg.tx(tenant) as conn:
            conn.execute("INSERT INTO tenants (tenant_id, legal_name, entity_type) VALUES (%s, %s, 'PROPRIETORSHIP')",
                         (tenant, f"Workspace test {tenant[:8]}"))
            conn.execute("INSERT INTO gst_registrations (tenant_id, gstin, state_code, filing_frequency) "
                         "VALUES (%s, %s, '29', 'MONTHLY')", (tenant, tenant.replace("-", "")[:15]))
    with TestClient(create_app(secret=SECRET)) as client:
        assert_tenant_isolation(client, a, b)
        assert client.get("/api/v1/audit", headers=token(b)).json()["valid"]
        for role in ("OWNER", "CA", "CLERK"):
            response = client.get("/api/v1/compliance/calendar", headers=token(a, role))
            assert response.json() == {"registrations": [
                {"gstin": a.replace("-", "")[:15], "state_code": "29", "filing_frequency": "MONTHLY"}
            ]}
    with pg.tx(a) as conn:
        assert conn.execute("SELECT 1 FROM workspace_docs WHERE tenant_id = %s", (b,)).fetchone() is None
        assert conn.execute("UPDATE workspace_docs SET data = '{}' WHERE tenant_id = %s", (b,)).rowcount == 0
        with pytest.raises(psycopg.errors.InsufficientPrivilege), conn.transaction():
            conn.execute("INSERT INTO workspace_docs (tenant_id, kind, doc_id, data, size_bytes) "
                         "VALUES (%s, 'notice', 'foreign-write', '{}', 2)", (b,))
