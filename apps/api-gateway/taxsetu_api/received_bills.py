"""Bills the owner sends (WhatsApp photos) kept as purchase invoices, so the linked CA sees and reconciles them."""
import csv
import json
import hashlib
import io
import re
import uuid
from datetime import date
from decimal import Decimal

from fastapi import Depends, HTTPException
from pydantic import BaseModel, Field
from taxsetu_engine import gst

COLUMNS = ("invoice_id", "supplier_name", "counterparty_gstin", "invoice_no", "invoice_date", "place_of_supply",
           "taxable_value", "cgst_amt", "sgst_amt", "igst_amt", "itc_eligibility", "gstr2b_match_status",
           "review_flags", "received_via", "received_at")


def _fy(day: date) -> str:
    start = day.year if day.month >= 4 else day.year - 1
    return f"{start}-{(start + 1) % 100:02d}"


def dedup_hash(gstin: str, invoice_no: str, day: date) -> str:
    """Report s4.2: supplier GSTIN + normalised invoice number + financial year."""
    number = re.sub(r"[^A-Z0-9]", "", invoice_no.upper()).lstrip("0")
    return hashlib.sha256(f"{gstin}|{number}|{_fy(day)}".encode()).hexdigest()


def _unsettled(raw: dict) -> dict | None:
    """A bill the reader could not turn into an entry (rate unclear, figures disagree) is still kept for the CA:
    the taxable value as read, no GST counted and no credit until someone checks it."""
    try:
        day = date.fromisoformat(str(raw.get("invoice_date") or "")[:10])
        taxable = Decimal(str(raw.get("taxable") or "").replace(",", ""))
    except (ValueError, ArithmeticError):
        return None
    number = str(raw.get("invoice_no") or "").strip()
    if not number or not taxable.is_finite() or taxable <= 0:
        return None
    return {"reference": number, "date": day.isoformat(), "party": str(raw.get("supplier_name") or "").strip(),
            "party_gstin": str(raw.get("supplier_gstin") or ""), "lines": [{"ledger": "Purchases", "amount": f"{taxable:.2f}"}],
            "flags": ["NEEDS_REVIEW"], "confidence": "0"}


def record(conn, tenant: str, result: dict, via: str = "WHATSAPP") -> dict | None:
    """Save a read bill. Returns {"duplicate": bool, ...} or None when the bill had no amounts to keep."""
    draft = result.get("draft")
    if not draft or not draft.get("lines"):
        draft = _unsettled(result.get("extracted") or {})
    if not draft or not draft.get("reference") or not draft.get("date"):
        return None
    amounts = {line["ledger"]: Decimal(line["amount"]) for line in draft["lines"]}
    gstin = (draft.get("party_gstin") or "").strip().upper()
    gstin = gstin if len(gstin) == 15 else ""
    day = date.fromisoformat(str(draft["date"])[:10])
    flags = sorted({*result.get("flags", []), *draft.get("flags", [])} - {"RATE_FROM_CGST_SGST", "NO_GST_CHARGED"})
    flags = [flag for flag in flags if not flag.startswith("NEW_LEDGER:")]
    itc = (None if "NEEDS_REVIEW" in flags else "BLOCKED_17_5" if "ITC_BLOCKED_17_5" in flags else "INELIGIBLE" if "NO_GST_CHARGED" in result.get("flags", [])
           else "ELIGIBLE" if gstin and gst.is_valid_gstin(gstin) else "INELIGIBLE")
    row = conn.execute(
        "INSERT INTO invoices_inward_outward (tenant_id, direction, counterparty_gstin, invoice_no, invoice_date, place_of_supply,"
        " taxable_value, cgst_amt, sgst_amt, igst_amt, itc_eligibility, ocr_confidence, dedup_hash, supplier_name, review_flags,"
        " received_via) VALUES (%s,'INWARD',%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s::jsonb,%s)"
        " ON CONFLICT (tenant_id, dedup_hash) DO NOTHING RETURNING invoice_id",
        (tenant, gstin or None, str(draft["reference"])[:16], day, (draft.get("place_of_supply") or "")[:2] or None,
         amounts.get("Purchases", next(iter(amounts.values()))), amounts.get("Input CGST", 0), amounts.get("Input SGST", 0),
         amounts.get("Input IGST", 0), itc, Decimal(str(draft.get("confidence") or 0)).quantize(Decimal("0.001")),
         dedup_hash(gstin, str(draft["reference"]), day), str(draft.get("party") or "")[:120],
         json.dumps(flags), via)).fetchone()
    return {"duplicate": row is None, "invoice_no": draft["reference"], "supplier": draft.get("party")}


def rows(conn, tenant: str) -> list[dict]:
    found = conn.execute(f"SELECT {', '.join(COLUMNS)} FROM invoices_inward_outward WHERE tenant_id=%s AND direction='INWARD'"
                         " ORDER BY invoice_date DESC, received_at DESC LIMIT 500", (tenant,)).fetchall()
    out = []
    for values in found:
        item = dict(zip(COLUMNS, values))
        for key in ("taxable_value", "cgst_amt", "sgst_amt", "igst_amt"):
            item[key] = f"{item[key]:.2f}"
        item["invoice_id"], item["invoice_date"] = str(item["invoice_id"]), item["invoice_date"].isoformat()
        item["received_at"] = item["received_at"].isoformat()
        out.append(item)
    return out


def register_csv(items: list[dict]) -> str:
    """The purchase register in the workbench importer's own column names."""
    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\n")
    writer.writerow(["Supplier GSTIN", "Supplier Invoice No", "Invoice Date", "Supplier Name", "Taxable Value",
                     "IGST", "CGST", "SGST", "Place of Supply", "ITC Eligible"])
    for item in items:
        if not item["counterparty_gstin"]:
            continue                          # without a GSTIN the bill cannot be matched with 2B; the CA sees it flagged
        day = date.fromisoformat(item["invoice_date"])
        writer.writerow([item["counterparty_gstin"], item["invoice_no"], day.strftime("%d-%m-%Y"), item["supplier_name"] or "",
                         item["taxable_value"], item["igst_amt"], item["cgst_amt"], item["sgst_amt"], item["place_of_supply"] or "",
                         "Y" if item["itc_eligibility"] == "ELIGIBLE" else "N"])
    return buffer.getvalue()


def mark_2b(conn, tenant: str, results: list[dict]) -> int:
    """Write each matched status back onto the received bill with the same supplier GSTIN and invoice number."""
    changed = 0
    for row in results:
        if row.get("status") in ("EXACT", "FUZZY", "MISMATCH", "MISSING_2B") and "kind" not in row:
            changed += conn.execute("UPDATE invoices_inward_outward SET gstr2b_match_status=%s WHERE tenant_id=%s"
                                    " AND direction='INWARD' AND counterparty_gstin=%s AND invoice_no=%s",
                                    (row["status"], tenant, row["gstin"], row["inv_no"])).rowcount
    return changed


class Settle(BaseModel):
    """The CA's reading of a bill Kosh could not settle: the figures as printed on the paper bill."""
    supplier_gstin: str = Field("", max_length=15)
    taxable_value: Decimal = Field(gt=0, max_digits=14, decimal_places=2)
    cgst_amt: Decimal = Field(Decimal(0), ge=0, max_digits=14, decimal_places=2)
    sgst_amt: Decimal = Field(Decimal(0), ge=0, max_digits=14, decimal_places=2)
    igst_amt: Decimal = Field(Decimal(0), ge=0, max_digits=14, decimal_places=2)
    blocked_17_5: bool = False


def settle(conn, tenant: str, invoice_id: str, b: Settle) -> dict:
    gstin = b.supplier_gstin.strip().upper()
    if gstin and not gst.is_valid_gstin(gstin):
        raise HTTPException(422, "The supplier GSTIN is not valid. Check it on the bill.")
    if b.cgst_amt != b.sgst_amt or (b.igst_amt and b.cgst_amt):
        raise HTTPException(422, "Enter CGST and SGST as equal halves, or IGST alone.")
    old = conn.execute("SELECT invoice_no, invoice_date, counterparty_gstin FROM invoices_inward_outward"
                       " WHERE tenant_id=%s AND invoice_id=%s AND direction='INWARD' FOR UPDATE", (tenant, invoice_id)).fetchone()
    if old is None:
        raise HTTPException(404, "Bill not found")
    tax = b.cgst_amt + b.igst_amt + b.sgst_amt
    itc = "BLOCKED_17_5" if b.blocked_17_5 else "ELIGIBLE" if gstin and tax > 0 else "INELIGIBLE"
    changed_gstin = gstin != (old[2] or "")
    try:
        conn.execute("UPDATE invoices_inward_outward SET counterparty_gstin=%s, taxable_value=%s, cgst_amt=%s, sgst_amt=%s,"
                     " igst_amt=%s, itc_eligibility=%s, review_flags=%s::jsonb, dedup_hash=%s,"
                     " gstr2b_match_status=CASE WHEN %s THEN NULL ELSE gstr2b_match_status END"   # a new GSTIN needs a new 2B match
                     " WHERE tenant_id=%s AND invoice_id=%s",
                     (gstin or None, b.taxable_value, b.cgst_amt, b.sgst_amt, b.igst_amt, itc,
                      json.dumps(["ITC_BLOCKED_17_5"] if b.blocked_17_5 else []), dedup_hash(gstin, old[0], old[1]),
                      changed_gstin, tenant, invoice_id))
    except Exception as exc:
        if type(exc).__name__ == "UniqueViolation":
            raise HTTPException(409, "Another saved bill already has this supplier and invoice number.") from exc
        raise
    return {"invoice_no": old[0], "itc_eligibility": itc}


def mount(app, need, pg, audit=None):
    readers = Depends(need("OWNER", "CA", "CLERK"))

    def store():
        if pg is None:
            raise HTTPException(503, "Received bills need the Postgres store")
        return pg

    @app.get("/api/v1/bills/received")
    def received(c: dict = readers):
        with store().tx(c["tenant_id"]) as conn:
            return {"bills": rows(conn, c["tenant_id"])}

    @app.get("/api/v1/bills/received/purchase-register.csv")
    def register(c: dict = readers):
        with store().tx(c["tenant_id"]) as conn:
            items = rows(conn, c["tenant_id"])
        return {"csv": register_csv(items), "count": sum(1 for item in items if item["counterparty_gstin"])}

    @app.post("/api/v1/bills/received/{invoice_id}/settle")
    def settle_bill(invoice_id: str, b: Settle, c: dict = Depends(need("CA", "CLERK"))):
        try:
            invoice_id = str(uuid.UUID(invoice_id))
        except ValueError:
            raise HTTPException(404, "Bill not found")
        with store().tx(c["tenant_id"]) as conn:
            out = settle(conn, c["tenant_id"], invoice_id, b)
        if audit is not None:
            audit.append(c["tenant_id"], c["role"], "DRAFT_EDITED", kind="RECEIVED_BILL", invoice_no=out["invoice_no"],
                         itc_eligibility=out["itc_eligibility"], taxable_value=str(b.taxable_value),
                         tax=str(b.cgst_amt + b.sgst_amt + b.igst_amt))
        return out
