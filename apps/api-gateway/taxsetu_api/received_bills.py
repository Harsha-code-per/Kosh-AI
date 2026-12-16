"""Bills the owner sends (WhatsApp photos) kept as purchase invoices, so the linked CA sees and reconciles them."""
import csv
import json
import hashlib
import io
import re
from datetime import date
from decimal import Decimal

from fastapi import Depends, HTTPException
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


def mount(app, need, pg):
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
