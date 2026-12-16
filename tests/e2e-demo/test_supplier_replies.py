import datetime as dt
import time

import pytest
from fastapi.testclient import TestClient

from taxsetu_api import auth, supplier_replies
from taxsetu_api.main import create_app
from taxsetu_engine import gst

SECRET, WA = b"t" * 32, b"w" * 32
G1 = "29ABCDE1234F1Z" + gst.gstin_check_char("29ABCDE1234F1Z")
G2 = "33AAACT2727Q1Z" + gst.gstin_check_char("33AAACT2727Q1Z")
INVOICE = {"supplier_gstin": G2, "invoice_no": "INV-42", "invoice_date": "2026-10-04", "taxable": "1000.00", "tax": "180.00",
           "period": "102026", "buyer_name": "Lakshmi Textiles"}


@pytest.fixture
def client():
    return TestClient(create_app(SECRET, WA))


def hdr(role="CA", tenant="T1"):
    return {"Authorization": "Bearer " + auth.encode({"role": role, "tenant_id": tenant}, SECRET)}


def link(client, tenant="T1"):
    r = client.post("/api/v1/supplier-replies/links", headers=hdr(tenant=tenant), json=INVOICE)
    assert r.status_code == 200, r.text
    return r.json()["token"]


def recon(client, tenant="T1"):
    row = {"gstin": G2, "inv_no": "INV-42", "taxable": "1000", "tax": "180", "pos": "33"}
    return client.post(f"/api/v1/gst/{G1}/reconcile-2b", headers=hdr(tenant=tenant), json={"return_period": "112026", "purchases": [row], "gstr2b": []}).json()


def test_the_supplier_sees_only_that_invoice_without_signing_in(client):
    seen = client.get(f"/api/v1/supplier-replies/{link(client)}").json()
    assert seen == {**INVOICE, "answer": None}


def test_a_changed_expired_or_borrowed_link_is_refused(client):
    token = link(client)
    body, sig = token.split(".")
    assert client.get(f"/api/v1/supplier-replies/{body}x.{sig}").status_code == 404
    assert client.post(f"/api/v1/supplier-replies/{body}.{sig[:-2]}AA", json={"answer": "FILED"}).status_code == 404
    old = supplier_replies.make_link(SECRET, "T1", INVOICE, now=time.time() - 15 * 86400)
    assert client.get(f"/api/v1/supplier-replies/{old}").status_code == 410
    session = auth.encode({"role": "CA", "tenant_id": "T1"}, SECRET)       # a session token is not a reply link
    assert client.get(f"/api/v1/supplier-replies/{session}").status_code == 404
    other = supplier_replies.make_link(b"x" * 32, "T1", INVOICE)            # signed with another secret
    assert client.get(f"/api/v1/supplier-replies/{other}").status_code == 404


def test_a_reply_is_audited_and_a_filed_answer_missing_from_2b_is_flagged(client):
    token = link(client)
    assert client.post(f"/api/v1/supplier-replies/{token}", json={"answer": "WILL_FILE"}).status_code == 422
    assert client.post(f"/api/v1/supplier-replies/{token}", json={"answer": "WILL_FILE", "by": "2020-01-01"}).status_code == 422
    assert client.post(f"/api/v1/supplier-replies/{token}", json={"answer": "FILED"}).json() == {"answer": "FILED"}
    assert client.get(f"/api/v1/supplier-replies/{token}").json()["answer"] == {"answer": "FILED", "by": None}
    row = recon(client)["rows"][0]
    assert row["supplier_reply"]["answer"] == "FILED" and "said this is filed" in row["reason"]
    assert "supplier_reply" not in recon(client, tenant="T2")["rows"][0]      # another business never sees it
    events = client.get("/api/v1/audit", headers=hdr()).json()["events"]
    assert [e["action"] for e in events if e["action"].startswith("SUPPLIER")] == ["SUPPLIER_LINK_CREATED", "SUPPLIER_REPLIED"]


def test_a_date_reply_is_kept_and_a_link_cannot_flood_the_audit_chain(client):
    token, soon = link(client), (dt.date.today() + dt.timedelta(days=5)).isoformat()
    for _ in range(supplier_replies.MAX_REPLIES):
        assert client.post(f"/api/v1/supplier-replies/{token}", json={"answer": "WILL_FILE", "by": soon}).status_code == 200
    assert client.post(f"/api/v1/supplier-replies/{token}", json={"answer": "FILED"}).status_code == 429
    assert recon(client)["rows"][0]["supplier_reply"] == {"answer": "WILL_FILE", "by": soon}


def test_only_the_buyer_side_can_make_a_link(client):
    assert client.post("/api/v1/supplier-replies/links", json=INVOICE).status_code in (401, 403)
    assert client.post("/api/v1/supplier-replies/links", headers=hdr(role="DRIVER"), json=INVOICE).status_code == 403
