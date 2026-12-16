"""End-to-end: the report's 5-minute demo storyline through the real HTTP API (mock portal)."""
import hashlib
import hmac
import json
from datetime import datetime

import pytest
from fastapi.testclient import TestClient
from taxsetu_api import auth
from taxsetu_api import main as api_main
from taxsetu_api.main import create_app
from taxsetu_engine import gst

SECRET, WA = b"s3cret", b"wa-secret"
G1 = "29ABCDE1234F1Z" + gst.gstin_check_char("29ABCDE1234F1Z")
G2 = "33AAACT2727Q1Z" + gst.gstin_check_char("33AAACT2727Q1Z")


@pytest.fixture
def client():
    return TestClient(create_app(SECRET, WA))


def hdr(role="OWNER", tenant="T1"):
    return {"Authorization": "Bearer " + auth.encode({"role": role, "tenant_id": tenant}, SECRET)}


def test_auth_required_and_roles_enforced(client):
    assert client.get("/api/v1/audit").status_code == 401
    assert client.get("/api/v1/audit", headers={"Authorization": "Bearer junk"}).status_code == 401
    expired = auth.encode({"role": "OWNER", "tenant_id": "T1"}, SECRET, ttl_s=-10)
    assert client.get("/api/v1/audit", headers={"Authorization": "Bearer " + expired}).status_code == 401
    forged = auth.encode({"role": "OWNER", "tenant_id": "T1"}, b"other-key")
    assert client.get("/api/v1/audit", headers={"Authorization": "Bearer " + forged}).status_code == 401
    assert client.get("/api/v1/audit", headers=hdr("DRIVER")).status_code == 403


def test_audit_verify_reports_first_tampered_entry(client):
    path = "/api/v1/audit/verify"
    assert client.get(path).status_code == 401
    assert client.get(path, headers=hdr("CLERK")).status_code == 403
    assert client.get(path, headers=hdr("CA")).json() == {"valid": True, "entries": 0, "first_bad_index": None}

    audit = client.app.state.gate.audit
    audit.append("T1", "OWNER", "OPEN")
    audit.append("T2", "OWNER", "OTHER_TENANT")
    second = audit.append("T1", "CA", "REVIEW", note="original")
    assert client.get(path, headers=hdr()).json() == {"valid": True, "entries": 2, "first_bad_index": None}

    second["note"] = "rewritten"
    expected = {"valid": False, "entries": 2, "first_bad_index": 1}
    assert client.get(path, headers=hdr("CA")).json() == expected
    assert client.get(path, headers=hdr(tenant="T2")).json() == {"valid": False, "entries": 1, "first_bad_index": None}
    assert client.get("/health").json()["audit_chain_valid"] is False
    listing = client.get("/api/v1/audit", headers=hdr()).json()
    assert {k: listing[k] for k in expected} == expected
    assert [event["sequence"] for event in listing["events"]] == [1, 2]
    assert listing["events"][1]["note"] == "rewritten"


def test_whatsapp_webhook_hmac_and_idempotency(client):
    body = json.dumps({"entry": [{"changes": [{"value": {"messages": [{"id": "wamid.1"}, {"id": "wamid.2"}]}}]}]}).encode()
    sig = "sha256=" + hmac.new(WA, body, hashlib.sha256).hexdigest()
    h = {"X-Hub-Signature-256": sig, "Content-Type": "application/json"}
    assert client.post("/api/v1/webhooks/whatsapp", content=body, headers={**h, "X-Hub-Signature-256": "sha256=bad"}).status_code == 401
    assert client.post("/api/v1/webhooks/whatsapp", content=body).status_code == 401
    assert client.post("/api/v1/webhooks/whatsapp", content=body, headers=h).json()["new_messages"] == 2
    assert client.post("/api/v1/webhooks/whatsapp", content=body, headers=h).json()["new_messages"] == 0   # replay


def test_whatsapp_verification_returns_plain_challenge(client, monkeypatch):
    monkeypatch.setenv("TAXSETU_WA_VERIFY_TOKEN", "test-verify-token")
    params = {"hub.mode": "subscribe", "hub.verify_token": "test-verify-token", "hub.challenge": "123456"}
    result = client.get("/api/v1/webhooks/whatsapp", params=params)
    assert result.status_code == 200 and result.text == "123456"
    assert result.headers["content-type"].startswith("text/plain")
    assert client.get("/api/v1/webhooks/whatsapp", params={**params, "hub.verify_token": "wrong"}).status_code == 403


def test_demo_gstr2b_recon_and_chase(client):
    inv = lambda g, n, tax: {"gstin": g, "inv_no": n, "taxable": "1000", "tax": str(tax)}
    r = client.post(f"/api/v1/gst/{G1}/reconcile-2b", headers=hdr(), json={
        "return_period": "102026",
        "purchases": [inv(G2, "INV-1", 180), inv(G2, "INV-2", 9000), inv(G2, "INV-3", 9000)],
        "gstr2b": [inv(G2, "INV1", 180), dict(inv(G2, "INV-2", 9000), itc_available=False)]}).json()
    assert [x["status"] for x in r["rows"]] == ["EXACT", "EXACT", "MISSING_2B"]
    assert r["rows"][1]["itc_ineligible"] is True
    assert (r["eligible_itc"], r["deferred_itc"], r["ineligible_itc"], r["to_chase"]) == ("180.00", "9000.00", "9000.00", ["INV-3"])
    assert client.post("/api/v1/gst/27AAPFU0939F1ZX/reconcile-2b", headers=hdr(), json={
        "return_period": "1", "purchases": [], "gstr2b": []}).status_code == 422


def test_recon_details_and_audit(client):
    def inv(number, **changes):
        return {"gstin": G2, "inv_no": number, "taxable": "1000.50", "tax": "180.09", "pos": "33", **changes}

    purchases = [inv("EXACT-100", date="2026-10-01"), inv("FUZZY200"), inv("TAX300"), inv("BASE400"),
                 inv("BOTH500"), inv("POS600"), inv("MISSING700")]
    unmatched = inv("2B-ONLY800")
    gstr2b = [inv("EXACT100", date="2026-10-01"), inv("FUZZY211"), inv("TAX300", tax="200.10"),
              inv("BASE400", taxable="990.25"), inv("BOTH500", taxable="980.50", tax="176.49"),
              inv("POS600", pos="29"), unmatched]
    path = f"/api/v1/gst/{G1}/reconcile-2b"
    body = {"return_period": "102026", "purchases": purchases, "gstr2b": gstr2b}
    assert client.post(path, headers=hdr("CLERK"), json=body).status_code == 403
    response = client.post(path, headers=hdr("CA"), json=body)
    assert response.status_code == 200
    result = response.json()
    expected = [
        ("EXACT", "Matches GSTR-2B"),
        ("FUZZY", "Invoice number differs slightly (2 characters) but GSTIN and amounts match"),
        ("MISMATCH", "Tax differs by ₹20.01 (your register is lower)"),
        ("MISMATCH", "Taxable value differs by ₹10.25 (your register is higher)"),
        ("MISMATCH", "Taxable value and tax differ"),
        ("MISMATCH", "Place of supply differs"),
        ("MISSING_2B", "Not found in GSTR-2B for this supplier"),
    ]
    assert result["rows"] == [
        {"inv_no": purchase["inv_no"], "gstin": G2, "status": status, "reason": reason,
         "claim": "ELIGIBLE" if status in ("EXACT", "FUZZY") else "DEFERRED",
         "matched": {key: matched[key] for key in ("inv_no", "taxable", "tax", "pos")} if matched else None}
        for purchase, matched, (status, reason) in zip(purchases, [*gstr2b[:-1], None], expected)
    ]
    assert result["unmatched_2b"] == [unmatched]
    counts = {"purchases": 7, "gstr2b": 7, "exact": 1, "fuzzy": 1, "mismatch": 4, "missing_2b": 1, "unmatched_2b": 1}
    assert result["counts"] == counts

    audit = client.get("/api/v1/audit", headers=hdr()).json()
    assert audit["valid"] and audit["entries"] == 1
    event = audit["events"][0]
    metadata = {"tenant_id", "actor_role", "ts", "prev_event_hash", "event_hash", "sequence"}
    assert {key: value for key, value in event.items() if key not in metadata} == {
        "action": "RECON_COMPLETED", "period": "102026", "counts": counts,
    }


@pytest.mark.parametrize("records", ["purchases", "gstr2b"])
@pytest.mark.parametrize("field,length", [(None, 5001), ("inv_no", 65), ("gstin", 16)])
def test_recon_bounds_do_not_echo_input(client, records, field, length):
    invoice = {"gstin": G2, "inv_no": "PRIVATE-INVOICE", "taxable": "1000", "tax": "180"}
    if field:
        invoice[field] = "X" * length
    body = {"return_period": "PRIVATE-PERIOD", "purchases": [], "gstr2b": []}
    body[records] = [invoice] * (1 if field else length)
    response = client.post(f"/api/v1/gst/{G1}/reconcile-2b", headers=hdr(), json=body)
    assert response.status_code == 422
    assert isinstance(response.json()["detail"], str)
    assert all(value not in response.text for value in ["PRIVATE-PERIOD", *invoice.values()])
    assert client.get("/api/v1/audit", headers=hdr()).json()["events"] == []


def test_recon_accepts_limits_and_returns_all_unmatched_2b(client):
    invoice = {"gstin": G2, "inv_no": "X" * 64, "taxable": "1000", "tax": "180", "pos": "33"}
    response = client.post(f"/api/v1/gst/{G1}/reconcile-2b", headers=hdr(), json={
        "return_period": "102026", "purchases": [], "gstr2b": [invoice] * 5000,
    })
    assert response.status_code == 200
    result = response.json()
    assert result["unmatched_2b"] == [invoice] * 5000
    assert result["counts"] == {"purchases": 0, "gstr2b": 5000, "exact": 0, "fuzzy": 0, "mismatch": 0,
                                "missing_2b": 0, "unmatched_2b": 5000}


def test_recon_nets_notes_and_applies_amendments(client):
    path = f"/api/v1/gst/{G1}/reconcile-2b"
    row = lambda number, tax, **kw: {"gstin": G2, "inv_no": number, "taxable": "1000", "tax": tax, "pos": "33", **kw}
    result = client.post(path, headers=hdr("CA"), json={"return_period": "102026",
        "purchases": [row("A1", "180"), row("CN1", "18", kind="C"), row("CN9", "9", kind="C")],
        "gstr2b": [row("A1", "100"), row("A2", "180", amends="A1"), row("CN1", "18", kind="C"), row("CN2", "36", kind="C")]}).json()
    assert [(r["status"], r.get("kind"), r["reason"]) for r in result["rows"]] == [
        ("FUZZY", None, "The supplier changed the invoice number, but GSTIN and amounts match. The supplier amended A1"),
        ("EXACT", "C", "Matches GSTR-2B"),
        ("MISSING_2B", "C", "The supplier has not reported this credit note yet, so it is not deducted")]
    assert (result["eligible_itc"], result["credit_note_itc"], result["deferred_itc"]) == ("126.00", "54.00", "0.00")     # 180 - 18 - 36
    assert result["amendments"] == [{"gstin": G2, "inv_no": "A2", "amends": "A1", "kind": "INV", "replaced": True}]
    assert result["to_chase"] == [] and [r["kind"] for r in result["unmatched_2b"]] == ["C"]
    assert result["counts"] == {"purchases": 3, "gstr2b": 4, "exact": 0, "fuzzy": 1, "mismatch": 0, "missing_2b": 0, "unmatched_2b": 0, "notes": 3}
    assert client.post(path, headers=hdr("CA"), json={"return_period": "1", "purchases": [row("X", "1", kind="Z")], "gstr2b": []}).status_code == 422


EWB, ITR = "/api/v1/ewb/generate-or-defend", "/api/v1/itr/ABCPK1234L/compute-and-stage"
EWB_BODY = {"mode": "GENERATE_EWB", "gstin": G1, "vehicle_no": "TN01AB1234", "consignment_value": "60000"}
MOV_BODY = {"mode": "DEFEND_MOV07", "gstin": G1, "vehicle_no": "TN01AB1234"}


@pytest.mark.parametrize("path,body,fields", [(EWB, EWB_BODY, ["consignment_value", "distance_km"]), (EWB, MOV_BODY, ["tax_payable"]),
    (ITR, {}, ["digital_turnover", "cash_turnover", "other_income", "stcg_111a", "ltcg_112a"])])
def test_ewb_and_itr_amounts_are_bounded(client, path, body, fields):
    for field in fields:
        for bad in ("1E+999999", "1E+13", "-1E+13", "NaN", "0.00001"):
            assert client.post(path, headers=hdr("OWNER"), json={**body, field: bad}).status_code == 422, (field, bad)
        zero = client.post(path, headers=hdr("OWNER"), json={**body, field: "0E-999999"})
        assert zero.status_code == 200 and len(zero.content) < 5000, field
        if field not in ("other_income", "stcg_111a", "ltcg_112a"):      # a loss is a real figure; a negative turnover or distance is not
            assert client.post(path, headers=hdr("OWNER"), json={**body, field: "-5"}).status_code == 422, field


def test_recon_says_why_credit_is_not_claimable(client):
    path = f"/api/v1/gst/{G1}/reconcile-2b"
    row = lambda number, tax, **kw: {"gstin": G2, "inv_no": number, "taxable": "1000", "tax": tax, "pos": "33", **kw}
    body = {"return_period": "112026", "purchases": [row("A", "100"), row("F", "50", ledger="Food and catering"), row("P", "40"), row("R", "30", reverse_charge=True)],
            "gstr2b": [row("A", "100", igst="0", cgst="50", sgst="50"), row("F", "50"), row("P", "40", itc_available=False, itc_reason="C"), row("R", "30"), row("OLD", "20")],
            "carried": [row("OLD", "20"), row("GONE", "10")]}
    result = client.post(path, headers=hdr("CA"), json=body).json()
    assert [r["claim"] for r in result["rows"]] == ["ELIGIBLE", "BLOCKED_17_5", "TIME_LIMIT", "REVERSE_CHARGE"]
    assert [(r["inv_no"], r["claim"]) for r in result["carried"]] == [("OLD", "LATE"), ("GONE", "DEFERRED")]
    assert {k: v for k, v in result.items() if k.endswith(("_itc", "_payable"))} == {
        "eligible_itc": "120.00", "late_itc": "20.00", "deferred_itc": "10.00", "blocked_itc": "50.00", "ineligible_itc": "40.00",
        "rcm_payable": "30.00", "rcm_itc": "30.00", "credit_note_itc": "0.00"}
    assert result["rows"][0]["matched"]["igst"] == "0" and result["rows"][2]["matched"]["itc_available"] is False
    assert result["to_chase"] == ["GONE"] and result["counts"]["purchases"] == 4


def test_recon_reports_a_wrong_tax_head(client):
    path = f"/api/v1/gst/{G1}/reconcile-2b"
    split = lambda igst, cgst, sgst: {"igst": igst, "cgst": cgst, "sgst": sgst}
    row = lambda number, tax="180", **kw: {"gstin": G2, "inv_no": number, "taxable": "1000", "tax": tax, "pos": "33", **kw}
    igst, right = split("180", "0", "0"), split("0", "90", "90")
    result = client.post(path, headers=hdr("CA"), json={"return_period": "102026",
        "purchases": [row("A1", **igst), row("B2", **igst), row("C3", **right), row("D4", tax="200")],
        "gstr2b": [row("A1", **igst), row("B2", **right), row("C3", **right), row("D4", **igst)]}).json()
    assert [(r["status"], r["reason"]) for r in result["rows"]] == [
        ("MISMATCH", "Supplier charged IGST, but the place of supply is in their own state, so CGST + SGST is due"),
        ("MISMATCH", "Total tax agrees, but the split between IGST, CGST and SGST differs from GSTR-2B"),
        ("EXACT", "Matches GSTR-2B"),
        ("MISMATCH", "Tax differs by ₹20.00 (your register is higher). Supplier charged IGST, but the place of supply is in their own state, so CGST + SGST is due")]
    assert result["rows"][0]["matched"] == {"inv_no": "A1", "taxable": "1000", "tax": "180", "pos": "33", **igst}
    assert (result["eligible_itc"], result["deferred_itc"]) == ("180.00", "560.00")
    for bad in (split("180", "90", "90"), {"igst": "180"}, split("-10", "95", "95")):      # does not add up, incomplete, negative
        assert client.post(path, headers=hdr("CA"), json={"return_period": "1", "purchases": [row("A1", **bad)], "gstr2b": []}).status_code == 422


@pytest.mark.parametrize("field", ["taxable", "tax", "igst", "cgst", "sgst", "cess"])
@pytest.mark.parametrize("amount", ["1E+999999", "-1E+999999", "1E-999999", "1000000000001", "NaN", "Infinity"])
def test_recon_refuses_amounts_that_would_expand_in_the_reply(client, field, amount):
    invoice = {"gstin": G2, "inv_no": "A1", "taxable": "1000", "tax": "180", "pos": "33", "igst": "180", "cgst": "0", "sgst": "0", field: amount}
    reply = client.post(f"/api/v1/gst/{G1}/reconcile-2b", headers=hdr(), json={"return_period": "102026", "purchases": [], "gstr2b": [invoice]})
    assert reply.status_code == 422 and len(reply.content) < 1000


@pytest.mark.parametrize("field", ["taxable", "tax", "igst", "cgst", "sgst", "cess"])
@pytest.mark.parametrize("zero", ["0E-999999", "-0E-999999", "0E+999999"])
def test_recon_returns_a_plain_zero_whatever_its_exponent(client, field, zero):
    invoice = {"gstin": G2, "inv_no": "A1", "taxable": "0", "tax": "0", "pos": "33", "igst": "0", "cgst": "0", "sgst": "0", "cess": "0"}
    reply = client.post(f"/api/v1/gst/{G1}/reconcile-2b", headers=hdr(),
                        json={"return_period": "102026", "purchases": [], "gstr2b": [{**invoice, field: zero}]})
    assert reply.status_code == 200 and reply.json()["unmatched_2b"] == [invoice]


def test_demo_mov07_72k_to_1k(client):
    body = {"mode": "DEFEND_MOV07", "gstin": G1, "vehicle_no": "TN01AB1234", "defect": "VEHICLE_TYPO",
            "declared_vehicle": "TN01AB1234", "actual_vehicle": "TN01AB1243", "valid_invoice_on_file": True, "tax_payable": "36000"}
    r = client.post("/api/v1/ewb/generate-or-defend", headers=hdr("CLERK"), json=body).json()
    assert r["circular_64_38_applies"] and r["penalty"] == "1000" and "64/38/2018-GST" in r["draft_reply"]
    r = client.post("/api/v1/ewb/generate-or-defend", headers=hdr("CLERK"), json={**body, "valid_invoice_on_file": False}).json()
    assert not r["circular_64_38_applies"] and r["penalty"] == "72000.00" and "NOT cited" in r["draft_reply"]
    assert "A matching tax invoice is unavailable." in r["draft_reply"]
    assert "tax fully paid" not in r["draft_reply"]


@pytest.mark.parametrize("interstate", [True, False])
@pytest.mark.parametrize("value,required", [("49999.99", False), ("50000", False), ("50000.01", True)])
def test_ewb_requirement_check_returns_only_the_engine_decision(client, interstate, value, required):
    response = client.post(EWB, headers=hdr(), json={
        "mode": "CHECK_EWB", "consignment_value": value, "interstate": interstate})
    assert response.status_code == 200
    assert response.json() == {"required": required}


@pytest.mark.parametrize("distance,expiry_day", [("0", 17), ("200", 17), ("200.0001", 18), ("400", 18), ("400.0001", 19)])
def test_ewb_validity_uses_distance_and_ends_at_midnight_in_india(client, monkeypatch, distance, expiry_day):
    class FixedDatetime(datetime):
        @classmethod
        def now(cls, tz=None):
            return cls(2026, 12, 16, 10, tzinfo=tz)

    monkeypatch.setattr(api_main, "datetime", FixedDatetime)
    response = client.post(EWB, headers=hdr(), json={**EWB_BODY, "distance_km": distance})
    assert response.status_code == 200
    result = response.json()
    assert result["required"] and result["status"] == "DRAFT_STAGED"
    assert result["valid_until"] == f"2026-12-{expiry_day}T23:59:59+05:30"


def test_ewb_generation_is_staged_not_filed(client):
    r = client.post("/api/v1/ewb/generate-or-defend", headers=hdr("CLERK"), json={
        "mode": "GENERATE_EWB", "gstin": G1, "vehicle_no": "TN01AB1234", "consignment_value": "118000", "distance_km": "250"}).json()
    assert r["required"] and r["status"] == "DRAFT_STAGED"
    assert not client.post("/api/v1/ewb/generate-or-defend", headers=hdr("CLERK"), json={
        "mode": "GENERATE_EWB", "gstin": G1, "vehicle_no": "X", "consignment_value": "40000"}).json()["required"]


def test_demo_itr4_stage_then_human_otp_files_on_mock_portal(client):
    pan = "ABCDE1234F"
    r = client.post(f"/api/v1/itr/{pan}/compute-and-stage", headers=hdr(), json={
        "digital_turnover": "14400000", "cash_turnover": "600000"}).json()
    assert r["form"] == "ITR-4" and r["presumptive"]["income"] == "912000" and r["regimes"]["new_tax"] == "0"
    did, sha = r["draft_id"], r["payload_sha256"]

    # a CA, a clerk, or a wrong tenant cannot sign for the owner
    body = lambda otp: {"draft_id": did, "payload_sha256": sha, "otp_or_signature": otp}
    assert client.post("/api/v1/hitl/authorize-filing", headers=hdr("CA"), json=body("1")).status_code == 403
    assert client.post("/api/v1/hitl/authorize-filing", headers=hdr("CLERK"), json=body("1")).status_code == 403
    assert client.post(f"/api/v1/hitl/request-otp/{did}", headers=hdr("OWNER", "T2")).status_code == 404

    assert client.post("/api/v1/hitl/authorize-filing", headers=hdr(), json=body("123456")).status_code == 409  # no OTP issued
    otp = client.post(f"/api/v1/hitl/request-otp/{did}", headers=hdr()).json()["mock_otp"]
    ok = client.post("/api/v1/hitl/authorize-filing", headers=hdr(), json=body(otp)).json()
    assert ok["status"] == "FILED_VERIFIED" and ok["ack_type"] == "ITR-V" and ok["simulated"] is True

    log = client.get("/api/v1/audit", headers=hdr()).json()
    assert log["valid"] and [e["action"] for e in log["events"]] == ["RETSAVE", "FILING_REJECTED", "OTP_ISSUED", "RETFILE_HITL"]   # the no-OTP attempt is audited
    assert client.get("/api/v1/audit", headers=hdr("OWNER", "T2")).json()["events"] == []     # tenant-scoped


def test_itr_q7_stcg_flips_to_itr3_and_cash_breach_blocks_presumptive(client):
    r = client.post("/api/v1/itr/ABCDE1234F/compute-and-stage", headers=hdr(), json={
        "digital_turnover": "18000000", "stcg_111a": "15000"}).json()
    assert r["form"] == "ITR-3"
    r = client.post("/api/v1/itr/ABCDE1234F/compute-and-stage", headers=hdr(), json={
        "digital_turnover": "24600000", "cash_turnover": "1400000"}).json()
    assert r["presumptive"]["eligible"] is False and "limit" in r["presumptive"]["reason"]
    assert client.post("/api/v1/itr/BADPAN/compute-and-stage", headers=hdr(), json={}).status_code == 422


def test_refund_pathway_blocks_itr_u(client):
    r = client.get("/api/v1/refund-pathway", headers=hdr(), params={"ay_start_year": 2024, "today": "2026-11-07"}).json()
    assert r["pathway"] == "SEC_119_2B" and r["itr_u_allowed"] is False


def test_sandbox_storyline_endpoint_runs_all_agents_and_the_gate():
    from fastapi.testclient import TestClient
    from taxsetu_api.main import create_app
    c = TestClient(create_app(b"s"))
    assert "Kosh AI" in c.get("/").text
    d = c.get("/api/v1/demo/storyline").json()
    assert d["simulated"] and [s["agent"] for s in d["steps"]][-1] == "Human gate" and len(d["steps"]) == 6
    facts = {k: v for s in d["steps"] for k, v in s["facts"]}
    assert facts["Pay now (net base)"] == "Rs 98000.00" and facts["TDS u/s 194C withheld"] == "Rs 2000.00"
    assert facts["Wrong OTP"].startswith("REFUSED") and facts["Hash chain intact"] == "True"
    assert "Rs 1000" in facts["1-digit plate typo, invoice on file"].replace(",", "") and "72000" in facts["Same notice, NO invoice on file"]
    assert len(c.get("/api/v1/demo/storyline").json()["steps"]) == 6   # fresh gate per call: repeatable, no leaked state
