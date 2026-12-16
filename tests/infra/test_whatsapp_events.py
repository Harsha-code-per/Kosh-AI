import hashlib
import hmac
import json
import os
import time
import uuid
from types import SimpleNamespace

import httpx
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from taxsetu_api import auth, login, supplier_reminders, tally_routes, whatsapp_routes
from taxsetu_api.main import create_app
from taxsetu_api.store import Pg

SECRET, WA_SECRET = b"test-signing-secret", b"test-meta-secret"
PATH = "/api/v1/webhooks/whatsapp"
OWNER, PHONE_ID = "919999990001", "1234"
SECOND_OWNER = "919999990003"
PHOTO = b"generated fixture photo bytes"
BILL = {"supplier_name": "Example Traders", "supplier_gstin": "29AAAAA1111A1ZS", "invoice_no": "EX-15",
        "invoice_date": "2026-10-14", "taxable": "1000.00", "rate": "18", "total_amount": "1180.00"}


def post(client, wamid, *, sender=OWNER, phone_id=PHONE_ID, kind="image", **fields):
    if not fields:
        fields = {"image": {"id": "4321"}}
    message = {"id": wamid, "from": sender, "type": kind, "timestamp": str(int(time.time())), **fields}
    raw = json.dumps({"entry": [{"changes": [{"value": {"metadata": {"phone_number_id": phone_id}, "messages": [message]}}]}]}).encode()
    sig = "sha256=" + hmac.new(WA_SECRET, raw, hashlib.sha256).hexdigest()
    return client.post(PATH, content=raw, headers={"X-Hub-Signature-256": sig})


@pytest.fixture
def live(monkeypatch):
    psycopg = pytest.importorskip("psycopg")
    url = os.environ.get("DATABASE_URL_APP", "postgresql://taxsetu_app:taxsetu_app@localhost:5432/taxsetu")
    try:
        with psycopg.connect(url, connect_timeout=2) as conn:
            conn.execute("SELECT 1 FROM whatsapp_events LIMIT 0")
    except (psycopg.OperationalError, psycopg.errors.UndefinedTable):
        pytest.skip("Postgres with migration 0010 is required")
    tenant = str(uuid.uuid4())
    with Pg(url).tx(tenant) as conn:
        conn.execute("INSERT INTO tenants (tenant_id, legal_name, entity_type) VALUES (%s, 'WhatsApp test', 'PROPRIETORSHIP')", (tenant,))
    for name, value in {"DATABASE_URL_APP": url, "TAXSETU_WA_LIVE": "1", "WHATSAPP_TOKEN": "graph-test-token",
                        "TAXSETU_WA_PHONE_NUMBER_ID": PHONE_ID, "TAXSETU_WA_OWNER_PHONE": OWNER,
                        "TAXSETU_WA_TENANT_ID": tenant, "TAXSETU_WA_COMPANY": "Demo Company", "TAXSETU_WA_STATE_CODE": "29"}.items():
        monkeypatch.setenv(name, value)
    claims = {"role": "OWNER", "tenant_id": tenant}
    return {"Authorization": "Bearer " + auth.encode(claims, SECRET)}, tenant


def fake_graph(monkeypatch, *, bill=BILL, fail_ack=False):
    sent = []
    def reply(req):
        nonlocal fail_ack
        assert req.headers["authorization"] == "Bearer graph-test-token"
        if req.method == "GET" and req.url.host == "graph.facebook.com":
            assert req.url.path.endswith("/4321") and req.url.params["phone_number_id"] == PHONE_ID
            return httpx.Response(200, json={"url": "https://lookaside.fbsbx.com/sample", "mime_type": "image/png",
                                             "sha256": hashlib.sha256(PHOTO).hexdigest()})
        if req.method == "GET":
            assert req.url.host == "lookaside.fbsbx.com"
            return httpx.Response(200, content=PHOTO)
        assert req.url.path.endswith(f"/{PHONE_ID}/messages")
        payload = json.loads(req.content)
        assert payload["to"] in (OWNER, SECOND_OWNER)
        if fail_ack and payload["type"] == "text":
            fail_ack = False
            return httpx.Response(503)
        sent.append(payload)
        return httpx.Response(200, json={"messages": [{"id": "wamid.reply"}]})

    def read(text, image, mime):
        assert not text and image == PHOTO and mime == "image/png"
        return bill

    graph_type = whatsapp_routes.Graph
    client = httpx.Client(transport=httpx.MockTransport(reply))
    monkeypatch.setattr(whatsapp_routes, "Graph", lambda config, _: graph_type(config, client))
    monkeypatch.setattr(tally_routes, "get_llm", lambda: SimpleNamespace(extract_bill=read))
    return sent


def test_photo_and_button_survive_restart_and_retry(monkeypatch, live):
    headers, _ = live
    sent = fake_graph(monkeypatch, fail_ack=True)
    first = TestClient(create_app(SECRET, WA_SECRET))
    assert post(first, "wamid.wrong-number", sender="919999990002").json()["new_messages"] == 0
    assert post(first, "wamid.wrong-channel", phone_id="7777").json()["new_messages"] == 0
    assert post(first, "wamid.photo").json()["new_messages"] == 1
    text = sent[0]["interactive"]["body"]["text"]
    assert "Example Traders" in text and "EX-15" in text and "GST: INR 180.00" in text
    buttons = [button["reply"] for button in sent[0]["interactive"]["action"]["buttons"]]
    assert [button["title"] for button in buttons] == ["Prepare Tally entry", "Ask my CA"]

    second = TestClient(create_app(SECRET, WA_SECRET))
    assert post(second, "wamid.photo").json()["new_messages"] == 0 and len(sent) == 1
    payload = {"type": "button_reply", "button_reply": buttons[0]}
    assert post(second, "wamid.button", kind="interactive", interactive=payload).status_code == 502
    batches = second.get("/api/v1/tally/batches", headers=headers).json()["batches"]
    assert len(batches) == 1 and batches[0]["status"] == "PENDING_APPROVAL"
    assert post(second, "wamid.button", kind="interactive", interactive=payload).json()["new_messages"] == 0
    assert batches[0]["sha256"][:12] in sent[-1]["text"]["body"]
    assert post(second, "wamid.second-press", kind="interactive", interactive=payload).status_code == 200
    assert len(second.get("/api/v1/tally/batches", headers=headers).json()["batches"]) == 1
    assert second.get("/api/v1/audit/verify", headers=headers).json()["valid"]


def test_text_message_gets_a_help_reply_and_strangers_get_nothing(monkeypatch, live):
    sent = fake_graph(monkeypatch)
    client = TestClient(create_app(SECRET, WA_SECRET))
    assert post(client, "wamid.stranger-hi", sender="919999990002", kind="text", text={"body": "Hi"}).json()["new_messages"] == 0
    assert post(client, "wamid.hi", kind="text", text={"body": "Hi"}).json()["new_messages"] == 1
    assert sent[-1]["to"] == OWNER and "photo of a supplier bill" in sent[-1]["text"]["body"]
    assert post(client, "wamid.hi", kind="text", text={"body": "Hi"}).json()["new_messages"] == 0 and len(sent) == 1


def test_each_listed_number_gets_its_own_cards(monkeypatch, live):
    headers, _ = live
    monkeypatch.setenv("TAXSETU_WA_OWNER_PHONE", f"{OWNER}, {SECOND_OWNER}")
    sent = fake_graph(monkeypatch)
    client = TestClient(create_app(SECRET, WA_SECRET))
    assert post(client, "wamid.second-photo", sender=SECOND_OWNER).json()["new_messages"] == 1
    assert sent[-1]["to"] == SECOND_OWNER
    latest = {"type": "button_reply", "button_reply": {"id": "stage:latest", "title": "Approve"}}
    post(client, "wamid.first-press", kind="interactive", interactive=latest)
    assert sent[-1]["to"] == OWNER and client.get("/api/v1/tally/batches", headers=headers).json()["batches"] == []
    button = sent[0]["interactive"]["action"]["buttons"][0]["reply"]
    post(client, "wamid.second-press", sender=SECOND_OWNER, kind="interactive", interactive={"type": "button_reply", "button_reply": button})
    assert sent[-1]["to"] == SECOND_OWNER and len(client.get("/api/v1/tally/batches", headers=headers).json()["batches"]) == 1


def test_bill_photo_is_kept_for_the_ca_and_a_resent_bill_is_not_added_twice(monkeypatch, live):
    headers, _ = live
    sent = fake_graph(monkeypatch)
    client = TestClient(create_app(SECRET, WA_SECRET))
    assert post(client, "wamid.bill").json()["new_messages"] == 1
    assert post(client, "wamid.same-bill-again").json()["new_messages"] == 1
    assert "already sent bill EX-15 from Example Traders" in sent[-1]["text"]["body"]
    bills = client.get("/api/v1/bills/received", headers=headers).json()["bills"]
    assert len(bills) == 1
    bill = bills[0]
    assert (bill["supplier_name"], bill["invoice_no"], bill["taxable_value"], bill["cgst_amt"], bill["sgst_amt"]) == \
        ("Example Traders", "EX-15", "1000.00", "90.00", "90.00")
    assert bill["received_via"] == "WHATSAPP" and bill["review_flags"] == []
    register = client.get("/api/v1/bills/received/purchase-register.csv", headers=headers).json()["csv"].splitlines()
    assert register[0].startswith("Supplier GSTIN,Supplier Invoice No") and register[1].startswith("29AAAAA1111A1ZS,EX-15,14-10-2026,Example Traders,1000.00")
    from taxsetu_api import firm_clients
    with Pg(os.environ["DATABASE_URL_APP"]).tx(live[1]) as conn:
        assert firm_clients._work(conn, live[1]) == {"bills": 1, "to_check": 0, "not_in_2b": 0, "to_approve": 0,
                                                     "last_bill": bill["received_at"]}


def test_a_failed_ai_read_gets_an_immediate_try_again_reply(monkeypatch, live):
    sent = fake_graph(monkeypatch)
    def fail(text, image, mime):
        raise RuntimeError("provider timeout")
    monkeypatch.setattr(tally_routes, "get_llm", lambda: SimpleNamespace(extract_bill=fail))
    client = TestClient(create_app(SECRET, WA_SECRET))
    assert post(client, "wamid.unreadable").status_code == 200
    assert "send the same photo again" in sent[-1]["text"]["body"]


def test_a_bill_sent_as_a_file_is_read_and_a_voice_note_gets_help(monkeypatch, live):
    sent = fake_graph(monkeypatch)
    client = TestClient(create_app(SECRET, WA_SECRET))
    assert post(client, "wamid.as-file", kind="document", document={"id": "4321", "mime_type": "image/jpeg"}).json()["new_messages"] == 1
    assert "Example Traders" in sent[-1]["interactive"]["body"]["text"]
    assert post(client, "wamid.voice", kind="audio", audio={"id": "99"}).json()["new_messages"] == 1
    assert "photo of a supplier bill" in sent[-1]["text"]["body"]


def test_a_bill_that_needs_a_question_still_reaches_the_ca(monkeypatch, live):
    headers, _ = live
    sent = fake_graph(monkeypatch, bill={**BILL, "rate": "9", "total_amount": "1300.00"})     # rate and total prove nothing
    client = TestClient(create_app(SECRET, WA_SECRET))
    assert post(client, "wamid.unclear").json()["new_messages"] == 1
    assert "not a standard slab" in json.dumps(sent[-1])
    bills = client.get("/api/v1/bills/received", headers=headers).json()["bills"]
    assert [(b["invoice_no"], b["taxable_value"], b["cgst_amt"], b["itc_eligibility"], b["review_flags"]) for b in bills] == \
        [("EX-15", "1000.00", "0.00", None, ["NEEDS_REVIEW"])]

    # The CA reads the paper bill and settles it; the owner cannot, and a bad split is refused.
    _, tenant = live
    ca = {"Authorization": "Bearer " + auth.encode({"role": "CA", "tenant_id": tenant}, SECRET)}
    path = f"/api/v1/bills/received/{bills[0]['invoice_id']}/settle"
    figures = {"supplier_gstin": bills[0]["counterparty_gstin"] or "", "taxable_value": "1000.00", "cgst_amt": "90.00", "sgst_amt": "90.00"}
    assert client.post(path, headers=headers, json=figures).status_code == 403
    assert client.post(path, headers=ca, json={**figures, "sgst_amt": "80.00"}).status_code == 422
    assert client.post(path, headers=ca, json=figures).json()["itc_eligibility"] == "ELIGIBLE"
    settled = client.get("/api/v1/bills/received", headers=ca).json()["bills"][0]
    assert (settled["cgst_amt"], settled["itc_eligibility"], settled["review_flags"]) == ("90.00", "ELIGIBLE", [])


def test_flagged_invoice_only_offers_ca_review(monkeypatch, live):
    headers, _ = live
    sent = fake_graph(monkeypatch, bill={**BILL, "total_amount": "1200"})
    client = TestClient(create_app(SECRET, WA_SECRET))
    assert post(client, "wamid.flagged").status_code == 200
    card = sent[0]["interactive"]
    assert "TOTAL_MISMATCH" in card["body"]["text"]
    assert [item["reply"]["title"] for item in card["action"]["buttons"]] == ["Ask my CA"]
    button = card["action"]["buttons"][0]["reply"]
    assert post(client, "wamid.ask", kind="interactive", interactive={"type": "button_reply", "button_reply": button}).status_code == 200
    assert "Nothing was staged" in sent[-1]["text"]["body"]
    assert client.get("/api/v1/tally/batches", headers=headers).json()["batches"] == []


def test_photo_budget_is_shared_across_instances_and_replays_do_not_use_it(monkeypatch, live):
    monkeypatch.setattr(whatsapp_routes, "PHOTOS_PER_HOUR", 1)
    sent = fake_graph(monkeypatch)
    first = TestClient(create_app(SECRET, WA_SECRET))
    second = TestClient(create_app(SECRET, WA_SECRET))
    assert post(first, "wamid.photo").status_code == 200
    assert post(second, "wamid.photo").json()["new_messages"] == 0
    denied = post(second, "wamid.another-photo")
    assert denied.status_code == 429 and int(denied.headers["Retry-After"]) > 0
    assert len(sent) == 1


def test_app_secret_pasted_with_a_newline_still_verifies(monkeypatch):
    # Production returned 401 to every Meta delivery on 10 Dec; a stray newline in the env value is enough to cause it.
    monkeypatch.delenv("TAXSETU_WA_LIVE", raising=False)
    monkeypatch.setenv("WHATSAPP_APP_SECRET", WA_SECRET.decode() + "\n")
    assert post(TestClient(create_app(SECRET)), "wamid.env-secret").status_code == 200


def test_graph_never_sends_its_token_to_an_unrecognized_media_host():
    def reply(req):
        assert req.url.host == "graph.facebook.com"
        return httpx.Response(200, json={"url": "https://lookaside.fbsbx.com.example.org/photo", "mime_type": "image/png"})

    cfg = whatsapp_routes.Config("fake-token", PHONE_ID, OWNER, str(uuid.uuid4()), "Demo Company", "29", "v23.0")
    with httpx.Client(transport=httpx.MockTransport(reply)) as client:
        with pytest.raises(HTTPException, match="unrecognized media host"):
            whatsapp_routes.Graph(cfg, client).image("4321")


SID, TWILIO_TOKEN, SANDBOX = "AC" + "0" * 32, "twilio-test-token", "14155238886"
MEDIA = f"https://api.twilio.com/2010-04-01/Accounts/{SID}/Messages/MM1/Media/ME1"


def post_twilio(client, sid, *, token=TWILIO_TOKEN, **fields):
    form = {"AccountSid": SID, "MessageSid": sid, "From": f"whatsapp:+{OWNER}", "To": f"whatsapp:+{SANDBOX}", "NumMedia": "0", **fields}
    sig = whatsapp_routes.twilio_signature(token, "https://kosh-ai-api.vercel.app" + whatsapp_routes.TWILIO_PATH, form)
    return client.post(whatsapp_routes.TWILIO_PATH, data=form, headers={"X-Twilio-Signature": sig})


def test_twilio_sandbox_photo_and_numbered_reply_stage_one_batch(monkeypatch, live):
    headers, _ = live
    for name, value in {"TWILIO_ACCOUNT_SID": SID, "TWILIO_AUTH_TOKEN": TWILIO_TOKEN, "TAXSETU_TWILIO_NUMBER": "+" + SANDBOX}.items():
        monkeypatch.setenv(name, value)
    sent = []

    def reply(req):
        assert req.url.host == "api.twilio.com" and req.headers["authorization"].startswith("Basic ")
        if req.method == "GET":
            assert str(req.url) == MEDIA
            return httpx.Response(200, content=PHOTO, headers={"content-type": "image/png"})
        assert req.url.path.endswith(f"/Accounts/{SID}/Messages.json")
        form = dict(httpx.QueryParams(req.content.decode()))
        assert form["To"] == f"whatsapp:+{OWNER}" and form["From"] == f"whatsapp:+{SANDBOX}"
        sent.append(form["Body"])
        return httpx.Response(201, json={"sid": "SMreply"})

    monkeypatch.setattr(tally_routes, "get_llm", lambda: SimpleNamespace(extract_bill=lambda text, image, mime: BILL))
    twilio_type = whatsapp_routes.Twilio
    fake = httpx.Client(transport=httpx.MockTransport(reply))
    monkeypatch.setattr(whatsapp_routes, "Twilio", lambda config, _, sid: twilio_type(config, fake, sid))
    client = TestClient(create_app(SECRET, WA_SECRET))

    assert post_twilio(client, "MM1", token="wrong", NumMedia="1", MediaUrl0=MEDIA).status_code == 401
    assert post_twilio(client, "SM0", Body="1").status_code == 200 and "no open bill card" in sent[-1]
    assert post_twilio(client, "MM1", NumMedia="1", MediaUrl0=MEDIA).status_code == 200
    assert "Example Traders" in sent[-1] and "Reply 1 to prepare the Tally entry" in sent[-1]
    assert post_twilio(client, "MM1", NumMedia="1", MediaUrl0=MEDIA).status_code == 200 and len(sent) == 2  # replay
    assert post_twilio(client, "SM1", Body="1").status_code == 200 and "Tally entry ready" in sent[-1]
    assert post_twilio(client, "SM2", Body="1").status_code == 200 and "no open bill card" in sent[-1]
    batches = client.get("/api/v1/tally/batches", headers=headers).json()["batches"]
    assert len(batches) == 1 and batches[0]["status"] == "PENDING_APPROVAL"


def test_twilio_signature_matches_the_documented_example():
    form = {"Digits": "1234", "To": "+18005551212", "From": "+14158675310", "Caller": "+14158675310", "CallSid": "CA1234567890ABCDE"}
    assert whatsapp_routes.twilio_signature("12345", "https://example.com/myapp.php?foo=1&bar=2", form) == "L/OH5YylLD5NRKLltdqwSvS0BnU="


def test_twilio_media_must_come_from_the_configured_account():
    cfg = whatsapp_routes.Config(TWILIO_TOKEN, SANDBOX, OWNER, str(uuid.uuid4()), "Demo Company", "29", "v23.0")
    twilio = whatsapp_routes.Twilio(cfg, httpx.Client(transport=httpx.MockTransport(lambda req: pytest.fail("no fetch"))), SID)
    for url in (MEDIA.replace(SID, "AC" + "1" * 32), "https://evil.example/2010-04-01/Accounts/" + SID + "/Messages/MM1", None):
        with pytest.raises(HTTPException, match="JPG or PNG"):
            twilio.image(url)


@pytest.fixture
def supplier_live(monkeypatch, live):
    headers, tenant = live
    for name, value in {"TAXSETU_WA_SUPPLIER_LIVE": "1", "TAXSETU_WA_SUPPLIER_PHONE": "919999990003",
                        "TAXSETU_WA_SUPPLIER_GSTIN": BILL["supplier_gstin"], "TAXSETU_WA_SUPPLIER_TEMPLATE": "gst_reminder"}.items():
        monkeypatch.setenv(name, value)
    body = {"request_id": str(uuid.uuid4()), "supplier_gstin": BILL["supplier_gstin"],
            "invoice_no": "EX-15", "period": "102026", "status": "MISSING_2B"}
    return headers, tenant, body


def test_supplier_reminder_requires_human_authorization_and_configured_contact(monkeypatch, supplier_live):
    headers, tenant, body = supplier_live
    client = TestClient(create_app(SECRET, WA_SECRET))
    path = supplier_reminders.PATH
    assert client.post(path, json=body).status_code == 401
    assert client.get(path).status_code == 401
    status = client.get(path, headers=headers)
    assert status.json() == {"supplier_gstin": BILL["supplier_gstin"], "phone_last4": "0003"}
    assert status.headers["Cache-Control"] == "no-store"

    def bearer(tid, role):
        return {"Authorization": "Bearer " + auth.encode({"tenant_id": tid, "role": role}, SECRET)}

    assert client.post(path, json=body, headers=bearer(tenant, "CLERK")).status_code == 403
    assert client.post(path, json=body, headers=bearer(str(uuid.uuid4()), "CA")).status_code == 403
    assert client.post(path, json=body, headers=bearer(login.DEMO_TENANT, "OWNER")).status_code == 403
    assert client.get(path, headers=bearer(login.DEMO_TENANT, "OWNER")).json() == {"enabled": False}
    assert client.post(path, json={**body, "supplier_gstin": "29ABCDE1234F1ZW"}, headers=headers).status_code == 403
    assert client.post(path, json={**body, "recipient": "919999990004"}, headers=headers).status_code == 422
    monkeypatch.delenv("TAXSETU_WA_SUPPLIER_LIVE")
    assert client.post(path, json=body, headers=headers).status_code == 503


def test_supplier_reminder_deduplicates_and_caps_even_on_uncertain_delivery(monkeypatch, supplier_live):
    headers, tenant, body = supplier_live
    sent = []

    def reply(req):
        assert req.url.path.endswith(f"/{PHONE_ID}/messages")
        assert req.headers["authorization"] == "Bearer graph-test-token"
        sent.append(json.loads(req.content))
        if len(sent) == 1:
            raise httpx.ReadTimeout("unknown delivery", request=req)
        return httpx.Response(200, json={"messages": [{"id": "wamid.template"}]})

    graph_type = whatsapp_routes.Graph
    with httpx.Client(transport=httpx.MockTransport(reply)) as graph_client:
        monkeypatch.setattr(whatsapp_routes, "Graph", lambda config, _: graph_type(config, graph_client))
        first = TestClient(create_app(SECRET, WA_SECRET))
        second = TestClient(create_app(SECRET, WA_SECRET))
        path = supplier_reminders.PATH
        assert first.post(path, json=body, headers=headers).json() == {"status": "UNKNOWN", "replayed": False}
        assert second.post(path, json=body, headers=headers).json() == {"status": "UNKNOWN", "replayed": True}
        assert sent == [{
            "type": "template", "messaging_product": "whatsapp", "recipient_type": "individual", "to": "919999990003",
            "template": {"name": "gst_reminder", "language": {"code": "en_US"}, "components": [
                {"type": "body", "parameters": [
                    {"type": "text", "text": "EX-15"}, {"type": "text", "text": "102026"},
                    {"type": "text", "text": "does not appear in our GSTR-2B"},
                ]},
            ]},
        }]
        denied = second.post(path, json={**body, "invoice_no": "ex/15", "request_id": str(uuid.uuid4())}, headers=headers)
        assert denied.status_code == 429 and 0 < int(denied.headers["Retry-After"]) <= 48 * 3600
        for _ in range(2):
            with Pg(os.environ["DATABASE_URL_APP"]).tx(tenant) as conn:
                conn.execute("UPDATE whatsapp_supplier_reminders SET last_attempt_at=now() - interval '49 hours'")
            accepted = second.post(path, json={**body, "request_id": str(uuid.uuid4())}, headers=headers)
            assert accepted.json() == {"status": "ACCEPTED", "replayed": False}
        assert second.post(path, json={**body, "request_id": str(uuid.uuid4())}, headers=headers).status_code == 409
        assert second.post(path, json=body, headers=headers).json() == {"status": "ALREADY_PROCESSED", "replayed": True}
        assert len(sent) == 3
