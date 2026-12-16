"""Supplier reply links: one signed, expiring link per invoice. The supplier sees only that invoice and picks one answer;
no login and no app. Every reply is appended to the buyer's audit chain, which is also where replies are read back from."""
import base64
import datetime as dt
import hashlib
import hmac
import json
import secrets
import time
from decimal import Decimal
from typing import Literal

from fastapi import Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from taxsetu_engine import recon

LINK_DAYS = 14
MAX_REPLIES = 5          # a supplier may change their answer, but a link cannot fill the audit chain


def _b64(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def _key(secret: bytes) -> bytes:
    # its own key, so a reply link can never be replayed as a session token or the other way round
    return hmac.new(secret, b"kosh-supplier-reply-v1", hashlib.sha256).digest()


def make_link(secret: bytes, tenant: str, invoice: dict, days: int = LINK_DAYS, now: float | None = None) -> str:
    body = _b64(json.dumps({**invoice, "t": tenant, "j": secrets.token_urlsafe(8), "exp": int((now or time.time()) + days * 86400)}).encode())
    return f"{body}.{_b64(hmac.new(_key(secret), body.encode(), hashlib.sha256).digest())}"


def read_link(secret: bytes, token: str, now: float | None = None) -> dict:
    """The link's claims, or ValueError if it was changed or has expired."""
    try:
        body, sig = token.split(".")
        if not hmac.compare_digest(sig, _b64(hmac.new(_key(secret), body.encode(), hashlib.sha256).digest())):
            raise ValueError
        claims = json.loads(base64.urlsafe_b64decode(body + "=" * (-len(body) % 4)))
    except Exception as e:
        raise ValueError("invalid link") from e
    if claims.get("exp", 0) < (now or time.time()):
        raise ValueError("expired link")
    return claims


def latest_replies(events: list[dict]) -> dict:
    """(supplier GSTIN, normalised invoice number) -> the supplier's latest answer. Not keyed by period: the answer must be
    checked against whichever later 2B arrives."""
    return {(e["supplier_gstin"], recon.norm_inv(e["invoice_no"])): e for e in events if e.get("action") == "SUPPLIER_REPLIED"}


class LinkIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    supplier_gstin: str = Field(pattern=r"^[0-9A-Z]{15}$")
    invoice_no: str = Field(pattern=r"^[A-Za-z0-9/-]{1,64}$")
    invoice_date: dt.date
    taxable: Decimal = Field(ge=0, le=10**12, max_digits=18, decimal_places=2)
    tax: Decimal = Field(ge=0, le=10**12, max_digits=18, decimal_places=2)
    period: str = Field(pattern=r"^(0[1-9]|1[0-2])[0-9]{4}$")
    buyer_name: str = Field(min_length=1, max_length=80)


class ReplyIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    answer: Literal["FILED", "WILL_FILE", "NOT_OURS"]
    by: dt.date | None = None          # required for WILL_FILE


def mount(app, *, secret: bytes, need, audit):
    def claims_or_refuse(token: str) -> dict:
        if len(token) > 2048:
            raise HTTPException(404, "This link is not valid.")
        try:
            return read_link(secret, token)
        except ValueError as e:
            raise HTTPException(410 if "expired" in str(e) else 404, "This link has expired. Ask the buyer for a new one." if "expired" in str(e) else "This link is not valid.")

    def public(claims: dict) -> dict:
        return {k: claims[k] for k in ("supplier_gstin", "invoice_no", "invoice_date", "taxable", "tax", "period", "buyer_name")}

    @app.post("/api/v1/supplier-replies/links")
    def create_link(b: LinkIn, c: dict = Depends(need("OWNER", "CA", "CLERK"))):
        invoice = {**b.model_dump(mode="json"), "taxable": str(b.taxable), "tax": str(b.tax)}
        token = make_link(secret, c["tenant_id"], invoice)
        audit.append(c["tenant_id"], c["role"], "SUPPLIER_LINK_CREATED", supplier_gstin=b.supplier_gstin, invoice_no=b.invoice_no, period=b.period)
        return {"token": token, "path": f"/reply/{token}", "expires_in_days": LINK_DAYS}

    @app.get("/api/v1/supplier-replies/{token}")
    def view(token: str):
        claims = claims_or_refuse(token)
        last = latest_replies(audit.events(claims["t"])).get((claims["supplier_gstin"], recon.norm_inv(claims["invoice_no"])))
        return {**public(claims), "answer": last and {"answer": last["answer"], "by": last.get("by")}}

    @app.post("/api/v1/supplier-replies/{token}")
    def reply(token: str, b: ReplyIn):
        claims = claims_or_refuse(token)
        if sum(e.get("link") == claims["j"] for e in audit.events(claims["t"])) >= MAX_REPLIES:
            raise HTTPException(429, "This link has been answered too many times. Ask the buyer for a new one.")
        today = dt.date.today()
        if b.answer == "WILL_FILE" and (b.by is None or not today <= b.by <= today + dt.timedelta(days=60)):
            raise HTTPException(422, "Pick a date within the next 60 days.")
        audit.append(claims["t"], "SUPPLIER", "SUPPLIER_REPLIED", supplier_gstin=claims["supplier_gstin"], invoice_no=claims["invoice_no"],
                     period=claims["period"], answer=b.answer, by=b.by.isoformat() if b.answer == "WILL_FILE" else None, link=claims["j"])
        return {"answer": b.answer}
