"""Signed WhatsApp Cloud API bill intake for one explicitly configured demo tenant."""
import base64
import hashlib
import hmac
import json
import os
import re
import time
import uuid
from dataclasses import dataclass
from decimal import Decimal
from urllib.parse import parse_qsl, urlsplit

import httpx
from fastapi import Header, HTTPException, Request
from fastapi.responses import PlainTextResponse, Response
from starlette.concurrency import run_in_threadpool

from . import received_bills
from . import tally_routes as tally

PATH = "/api/v1/webhooks/whatsapp"
TWILIO_PATH = "/api/v1/webhooks/twilio-whatsapp"
TWILIO_API = "https://api.twilio.com/2010-04-01/Accounts"
MAX_EVENT_BYTES = 512_000
PHOTOS_PER_HOUR = 20
IMAGE_TYPES = {"image/jpeg", "image/png"}
MEDIA_HOSTS = {"lookaside.fbsbx.com", "lookaside.facebook.com"}
HELP = ("Hi, this is Kosh AI. Send a photo of a supplier bill (JPG or PNG) and I will read it, check the GST figures"
        " and send you a card to approve for Tally, or to pass to your CA. Nothing is posted or filed without your approval.")
REPLY_ID = re.compile(r"(stage|ca):([0-9a-f]{32}|latest)")


@dataclass(frozen=True)
class Config:
    token: str
    phone_id: str
    owner: str                  # first listed number: where rule alerts go
    tenant: str
    company: str
    state_code: str
    version: str
    owners: tuple = ()          # every number allowed to send bills; each gets its own cards

    @classmethod
    def from_env(cls, token=None, pid=None):
        e = os.environ
        version = e.get("TAXSETU_WA_GRAPH_VERSION", "v23.0")
        token = (e.get("WHATSAPP_TOKEN", "") if token is None else token).strip()
        pid = e.get("TAXSETU_WA_PHONE_NUMBER_ID", "") if pid is None else pid
        owners = tuple(p.strip() for p in e.get("TAXSETU_WA_OWNER_PHONE", "").split(",") if p.strip())
        company = e.get("TAXSETU_WA_COMPANY", "").strip()
        state = e.get("TAXSETU_WA_STATE_CODE", "")
        try:
            tenant = str(uuid.UUID(e.get("TAXSETU_WA_TENANT_ID", "")))
        except ValueError:
            raise HTTPException(503, "WhatsApp demo tenant is not configured") from None
        if not (token and 1 <= len(company) <= 120 and all(ch.isprintable() for ch in company)
                and re.fullmatch(r"[0-9]{1,32}", pid) and owners and all(re.fullmatch(r"[1-9][0-9]{6,14}", o) for o in owners)
                and re.fullmatch(r"[0-9]{2}", state) and re.fullmatch(r"v[0-9]+\.[0-9]+", version)):
            raise HTTPException(503, "WhatsApp demo configuration is incomplete")
        return cls(token, pid, owners[0], tenant, company, state, version, owners)


class Graph:
    def __init__(self, config: Config, client: httpx.Client):
        self.config = config
        self.client = client
        self.base = f"https://graph.facebook.com/{config.version}"
        self.headers = {"Authorization": f"Bearer {config.token}"}

    def image(self, media_id: str) -> tuple[bytes, str]:
        if not isinstance(media_id, str) or not re.fullmatch(r"[0-9]{1,32}", media_id):
            raise HTTPException(422, "Send a JPG or PNG bill photo.")
        metadata = self.client.get(f"{self.base}/{media_id}", headers=self.headers,
                                   params={"phone_number_id": self.config.phone_id}).raise_for_status().json()
        if not isinstance(metadata, dict) or not isinstance(metadata.get("url"), str):
            raise HTTPException(502, "Meta did not return a media URL")
        url, mime = metadata["url"], metadata.get("mime_type")
        parsed = urlsplit(url)
        if parsed.scheme != "https" or parsed.netloc not in MEDIA_HOSTS:
            raise HTTPException(502, "Meta returned an unrecognized media host")
        if not isinstance(mime, str) or mime not in IMAGE_TYPES:
            raise HTTPException(415, "Send a JPG or PNG bill photo.")
        image = bytearray()
        with self.client.stream("GET", url, headers=self.headers) as response:
            response.raise_for_status()
            for chunk in response.iter_bytes():
                if len(image) + len(chunk) > tally.MAX_BILL_BYTES:
                    raise HTTPException(413, "The photo exceeds 5 MB. Send a smaller photo.")
                image.extend(chunk)
        digest = metadata.get("sha256")
        if isinstance(digest, str) and digest:
            actual = hashlib.sha256(image)
            if not (hmac.compare_digest(actual.hexdigest().encode(), digest.lower().encode())
                    or hmac.compare_digest(base64.b64encode(actual.digest()), digest.encode())):
                raise HTTPException(502, "Meta media integrity check failed")
        return bytes(image), mime

    def send(self, reply: dict, *, recipient: str | None = None) -> None:
        self.client.post(f"{self.base}/{self.config.phone_id}/messages", headers=self.headers,
                         json={**reply, "messaging_product": "whatsapp", "recipient_type": "individual",
                               "to": recipient or self.config.owner}).raise_for_status()


class Twilio:
    """Twilio WhatsApp sandbox with the Graph surface, for teams Meta will not onboard yet.
    The sandbox has no reply buttons, so cards end with "Reply 1 / 2" and _button resolves the newest card."""

    def __init__(self, config: Config, client: httpx.Client, sid: str):
        self.config = config
        self.client = client
        self.sid = sid
        self.auth = (sid, config.token)

    def image(self, url: str) -> tuple[bytes, str]:
        parsed = urlsplit(url) if isinstance(url, str) else None
        if not parsed or f"{parsed.scheme}://{parsed.netloc}{parsed.path}".split("/Messages/")[0] != f"{TWILIO_API}/{self.sid}":
            raise HTTPException(422, "Send a JPG or PNG bill photo.")
        image = bytearray()
        # httpx drops the Authorization header when Twilio redirects to its media CDN.
        with self.client.stream("GET", url, auth=self.auth, follow_redirects=True) as response:
            response.raise_for_status()
            mime = response.headers.get("content-type", "").split(";")[0].strip()
            if mime not in IMAGE_TYPES:
                raise HTTPException(415, "Send a JPG or PNG bill photo.")
            for chunk in response.iter_bytes():
                if len(image) + len(chunk) > tally.MAX_BILL_BYTES:
                    raise HTTPException(413, "The photo exceeds 5 MB. Send a smaller photo.")
                image.extend(chunk)
        return bytes(image), mime

    def send(self, reply: dict, *, recipient: str | None = None) -> None:
        if reply["type"] == "interactive":
            keys = [button["reply"]["id"].split(":")[0] for button in reply["interactive"]["action"]["buttons"]]
            body = reply["interactive"]["body"]["text"] + "\n\n" + (
                "Reply 1 to prepare the Tally entry or 2 to ask your CA." if "stage" in keys else "Reply 2 to ask your CA.")
        else:
            body = reply["text"]["body"]
        self.client.post(f"{TWILIO_API}/{self.sid}/Messages.json", auth=self.auth,
                         data={"From": f"whatsapp:+{self.config.phone_id}",
                               "To": f"whatsapp:+{recipient or self.config.owner}", "Body": body}).raise_for_status()


def twilio_signature(token: str, url: str, form: dict) -> str:
    """Twilio's X-Twilio-Signature: HMAC-SHA1 over the URL followed by the sorted POST fields."""
    data = url + "".join(key + form[key] for key in sorted(form))
    return base64.b64encode(hmac.new(token.encode(), data.encode(), hashlib.sha1).digest()).decode()


def _twilio_message(form: dict):
    """Map a Twilio form post onto the Cloud API message shape that _process understands."""
    message = {"id": form.get("MessageSid", ""), "from": form.get("From", "").removeprefix("whatsapp:+"),
               "timestamp": str(int(time.time()))}
    if form.get("NumMedia", "0") != "0":
        return {**message, "type": "image", "image": {"id": form.get("MediaUrl0", "")}}
    choice = form.get("Body", "").strip()
    if choice in ("1", "2"):
        key = "stage" if choice == "1" else "ca"
        return {**message, "type": "interactive", "interactive": {"type": "button_reply", "button_reply": {"id": f"{key}:latest"}}}
    return {**message, "type": "text"}


def _text(body):
    return {"type": "text", "text": {"body": body}}


def _card(body, card_id, may_stage):
    actions = [("stage", "Prepare Tally entry"), ("ca", "Ask my CA")] if may_stage else [("ca", "Ask my CA")]
    buttons = [{"type": "reply", "reply": {"id": f"{key}:{card_id.hex}", "title": title}} for key, title in actions]
    return {"type": "interactive", "interactive": {"type": "button", "body": {"text": body[:1024]}, "action": {"buttons": buttons}}}


def _object(data):
    return data if isinstance(data, dict) else {}


def _objects(items):
    return (item for item in items if isinstance(item, dict)) if isinstance(items, list) else ()


def _process(app, graph, store, config, messages, budget):
    n = 0
    for phone_id, message in messages:
        sender = message.get("from")
        if phone_id != config.phone_id or sender not in config.owners:
            continue
        binding = hashlib.sha256(f"{config.phone_id}|{sender}|{config.company}|{config.state_code}".encode()).hexdigest()
        # A bill sent as a file arrives as a document; voice notes, videos and stickers get the help text, never silence.
        if message.get("type") not in ("image", "document", "interactive", "text", "audio", "video", "sticker"):
            continue
        try:
            stamp = int(message.get("timestamp", ""))
        except (ValueError, TypeError, OverflowError):
            continue
        if not time.time() - 24 * 3600 < stamp <= time.time() + 300:
            continue
        wamid = message["id"]
        with store.pg.tx(config.tenant) as c:
            # Serialize the demo tenant's state transitions, independent of the audit chain lock.
            c.execute("SELECT pg_advisory_xact_lock(hashtext(%s), 1)", (config.tenant,))
            c.execute("DELETE FROM whatsapp_events WHERE created_at < now() - interval '8 days'")
            c.execute("UPDATE whatsapp_events SET draft=NULL, reply=NULL WHERE created_at < now() - interval '24 hours'"
                      " AND (draft IS NOT NULL OR reply IS NOT NULL)")
            if not c.execute("SELECT 1 FROM whatsapp_events WHERE wamid=%s", (wamid,)).fetchone():
                if message["type"] in ("image", "document"):
                    # Count attempted provider work even when Graph or the bill reader fails.
                    budget.charge(config.tenant, "whatsapp_photo", PHOTOS_PER_HOUR)
                    card, draft, reply = _photo(graph, store, config, message, c)
                else:
                    card, draft = None, None
                    reply = _button(app, c, config, binding, message) if message["type"] == "interactive" else _text(HELP)
                c.execute("INSERT INTO whatsapp_events (tenant_id, wamid, binding, card_id, draft, reply) VALUES (%s,%s,%s,%s,%s,%s)",
                          (config.tenant, wamid, binding, card, json.dumps(draft) if draft else None, json.dumps(reply) if reply else None))
                n += 1
        # Commit the card or batch before contacting Meta. A retry resends the same card, never creates a second batch.
        with store.pg.tx(config.tenant) as c:
            row = c.execute("SELECT reply FROM whatsapp_events WHERE wamid=%s AND binding=%s FOR UPDATE", (wamid, binding)).fetchone()
            if row and row[0]:
                graph.send(row[0], recipient=sender)
                c.execute("UPDATE whatsapp_events SET reply=NULL WHERE wamid=%s", (wamid,))
    return n


def _photo(graph, store, config, message, conn):
    try:
        photo, mime = graph.image(_object(message.get("image") or message.get("document")).get("id"))
        result = tally.read_bill("", photo, mime, tally._ctx(store, config.tenant, config.company, config.state_code, "Bank Account", "Cash"))
    except HTTPException as exc:
        if exc.status_code in (413, 415, 422):
            return None, None, _text(exc.detail)
        if exc.status_code in (502, 503):          # the AI reader failed: answer now instead of leaving the owner waiting for Meta's retry
            return None, None, _text("I could not read this bill just now. Please send the same photo again in a minute.")
        raise
    saved = received_bills.record(conn, config.tenant, result)
    if saved and saved["duplicate"]:
        return None, None, _text(f"You already sent bill {saved['invoice_no']} from {saved['supplier']}. It was not added again.")
    draft = result["draft"]
    extracted = result["extracted"]
    flags = result["flags"]
    questions = result["questions"]
    review_flags = [flag for flag in flags if flag not in ("RATE_FROM_CGST_SGST", "NO_GST_CHARGED") and not flag.startswith("NEW_LEDGER:")]
    may_stage = bool(draft and draft["lines"] and extracted.get("total_amount") and not questions and not review_flags)
    summary = [f"Supplier: {draft['party'] if draft else extracted.get('supplier_name', 'Unclear')}",
               f"Invoice: {draft['reference'] if draft else extracted.get('invoice_no', 'Unclear')}"]
    if draft and draft["lines"]:
        taxable = Decimal(draft["lines"][0]["amount"])
        total = sum(Decimal(line["amount"]) for line in draft["lines"] if line["side"] == "Cr")
        summary.extend((f"Taxable: INR {taxable:,.2f}", f"GST: INR {total - taxable:,.2f}", f"Total: INR {total:,.2f}"))
    else:
        summary.extend(f"{label}: {extracted.get(key, 'Unclear')}" for label, key in
                       (("Taxable", "taxable"), ("GST rate", "rate"), ("Printed total", "total_amount")))
    head = "\n".join(" ".join(line.split())[:104] for line in summary)
    issues = "\n".join(f"• {' '.join(note.split())[:150]}" for note in questions + flags)[:390]
    footer = "Prepare the Tally entry, then approve it in Kosh." if may_stage else "Please check the paper bill with your CA before staging."
    card_id = uuid.uuid4()
    return card_id, draft if may_stage else None, _card("\n".join(part for part in (head, issues, footer) if part), card_id, may_stage)


def _button(app, conn, config, binding, message):
    interactive = _object(message.get("interactive"))
    reply_id = _object(interactive.get("button_reply")).get("id")
    if interactive.get("type") != "button_reply" or not isinstance(reply_id, str) or not (match := REPLY_ID.fullmatch(reply_id)):
        return None
    action, card = match.groups()
    if card == "latest":  # Twilio's "1"/"2" answers the newest open card
        newest = conn.execute("SELECT card_id FROM whatsapp_events WHERE binding=%s AND card_id IS NOT NULL"
                              " AND created_at >= now() - interval '24 hours' ORDER BY created_at DESC LIMIT 1", (binding,)).fetchone()
        if newest is None:
            return _text("There is no open bill card. Send a new bill photo.")
        card = str(newest[0])
    row = conn.execute("SELECT draft FROM whatsapp_events WHERE card_id=%s AND binding=%s AND created_at >= now() - interval '24 hours'",
                       (card, binding)).fetchone()
    if row is None or (action == "stage" and not row[0]):
        return _text("This card has expired or already needs review. Open Tally Approvals or send a new photo.")
    conn.execute("UPDATE whatsapp_events SET draft=NULL, card_id=NULL WHERE card_id=%s AND binding=%s", (card, binding))
    if action == "ca":
        return _text("Please ask your CA to review this bill. Nothing was staged for Tally.")
    result = app.state.tally_stage_vouchers(tally.BatchIn(company=config.company, drafts=[row[0]]),
                                           {"tenant_id": config.tenant, "role": "OWNER"}, conn=conn)
    return _text(f"Tally entry ready. Open Kosh, go to Tally approvals and approve it before it is posted. Content hash: {result['payload_sha256'][:12]}.")


async def _body(request: Request) -> bytes:
    raw = bytearray()
    async for chunk in request.stream():
        if len(raw) + len(chunk) > MAX_EVENT_BYTES:
            raise HTTPException(413, "WhatsApp webhook event too large")
        raw.extend(chunk)
    return bytes(raw)


def mount(app, secret: bytes, store, budget):
    seen = set()  # local mock, with no effects beyond counting deliveries

    async def run(messages, config, channel):
        if not hasattr(store, "pg"):
            raise HTTPException(503, "live WhatsApp needs the Postgres approval store")

        def process():
            with httpx.Client(timeout=10, follow_redirects=False) as client:
                try:
                    return _process(app, channel(config, client), store, config, messages, budget)
                except (httpx.HTTPError, ValueError):
                    raise HTTPException(502, "WhatsApp media or reply request failed") from None

        return await run_in_threadpool(process)

    @app.post(TWILIO_PATH)
    async def twilio_webhook(request: Request, x_twilio_signature: str = Header(default="")):
        raw = await _body(request)
        token = os.environ.get("TWILIO_AUTH_TOKEN", "").strip()
        url = os.environ.get("TAXSETU_TWILIO_WEBHOOK_URL", "https://kosh-ai-api.vercel.app" + TWILIO_PATH)
        try:
            form = dict(parse_qsl(raw.decode(), keep_blank_values=True))
        except UnicodeError:
            raise HTTPException(400, "invalid Twilio form") from None
        if not token or not hmac.compare_digest(x_twilio_signature.encode(), twilio_signature(token, url, form).encode()):
            raise HTTPException(401, "bad signature")
        message = _twilio_message(form)
        sid = os.environ.get("TWILIO_ACCOUNT_SID", "")
        if message and os.environ.get("TAXSETU_WA_LIVE") == "1" and form.get("AccountSid") == sid:
            if not re.fullmatch(r"AC[0-9a-f]{32}", sid) or not (0 < len(message["id"]) <= 64 and message["id"].isalnum()):
                raise HTTPException(503, "Twilio WhatsApp configuration is incomplete")
            config = Config.from_env(token=token, pid=re.sub(r"\D", "", os.environ.get("TAXSETU_TWILIO_NUMBER", "")))
            await run([(config.phone_id, message)], config, lambda cfg, client: Twilio(cfg, client, sid))
        return Response("<Response/>", media_type="text/xml")  # empty TwiML: replies go out through the REST API

    @app.get(PATH)
    def verify(request: Request):
        token = os.environ.get("TAXSETU_WA_VERIFY_TOKEN", "")
        query = request.query_params
        challenge = query.get("hub.challenge", "")
        if not token or query.get("hub.mode") != "subscribe" or not hmac.compare_digest(query.get("hub.verify_token", "").encode(), token.encode()):
            raise HTTPException(403, "WhatsApp webhook verification failed")
        if not re.fullmatch(r"[0-9]{1,128}", challenge):
            raise HTTPException(400, "invalid WhatsApp challenge")
        return PlainTextResponse(challenge)

    @app.post(PATH)
    async def webhook(request: Request, x_hub_signature_256: str = Header(default="")):
        raw = await _body(request)
        good = "sha256=" + hmac.new(secret, raw, hashlib.sha256).hexdigest()
        if not secret or not hmac.compare_digest(x_hub_signature_256.encode(), good.encode()):
            raise HTTPException(401, "bad signature")
        try:
            entries = _object(json.loads(raw)).get("entry")
        except (ValueError, UnicodeError):
            raise HTTPException(400, "invalid WhatsApp webhook JSON") from None
        messages = []
        for entry in _objects(entries):
            for change in _objects(entry.get("changes")):
                value = _object(change.get("value"))
                pid = _object(value.get("metadata")).get("phone_number_id")
                for message in _objects(value.get("messages")):
                    wamid = message.get("id")
                    if isinstance(wamid, str) and 0 < len(wamid) <= 512 and wamid.isprintable():
                        messages.append((pid, message))
        if os.environ.get("TAXSETU_WA_LIVE") != "1":
            ids = {message["id"] for _, message in messages}
            new = len(ids - seen)
            if len(seen) > 10_000:
                seen.clear()
            seen.update(ids)
            return {"status": "queued", "new_messages": new}
        if not messages:
            return {"status": "processed", "new_messages": 0}
        return {"status": "processed", "new_messages": await run(messages, Config.from_env(), lambda cfg, client: Graph(cfg, client))}
