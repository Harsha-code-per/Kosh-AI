"""4-way GSTR-2B vs Purchase Register reconciliation (FR-007). Exact / Fuzzy / Mismatch / Missing-in-2B."""
import re
from collections import Counter
from dataclasses import dataclass
from decimal import Decimal

from .money import D, d, r2


@dataclass(frozen=True)
class Inv:
    gstin: str
    inv_no: str
    taxable: Decimal
    tax: Decimal  # total CGST+SGST+IGST
    pos: str = ""
    # Optional split of `tax`. Cess sits outside `tax` and is carried, not compared. None = the source gave only a total.
    igst: Decimal | None = None
    cgst: Decimal | None = None
    sgst: Decimal | None = None
    cess: Decimal | None = None
    inv_type: str | None = None  # GSTR-2B "typ": R regular, SEWP/SEWOP SEZ, DE deemed export, CBW bonded warehouse
    kind: str = "INV"           # INV invoice, C credit note, D debit note, named from the supplier's side as GSTR-2B does
    amends: str | None = None   # GSTR-2B B2BA/CDNRA: the number of the record this one replaces
    itc_available: bool | None = None   # GSTR-2B "itcavl": False means the credit cannot be claimed


def levenshtein(a: str, b: str) -> int:
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def norm_inv(s: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", (s or "").upper())


def _same_amounts(a: Inv, b: Inv) -> bool:
    return r2(a.taxable) == r2(b.taxable) and r2(a.tax) == r2(b.tax) and (not a.pos or not b.pos or a.pos == b.pos)


HEAD_TOLERANCE = D(1)   # rupees: suppliers round CGST and SGST differently, which is not a wrong head


def head_issue(purchase: Inv, two_b: Inv) -> str | None:
    """Tax charged or booked under the wrong head, even when the totals agree.

    Place-of-supply rule (IGST Act s.7 and s.8): supplier state = place of supply -> CGST + SGST, otherwise IGST.
    Only regular invoices are judged by it, because SEZ and bonded supplies carry IGST within a state too."""
    theirs = (two_b.igst, two_b.cgst, two_b.sgst)
    if None in theirs:
        return None
    if (two_b.inv_type or "R") == "R" and re.fullmatch("[0-9]{2}", two_b.pos) and re.match("[0-9]{2}", two_b.gstin):
        same_state = two_b.gstin[:2] == two_b.pos
        if same_state and two_b.igst > 0:
            return "IGST_CHARGED_WITHIN_STATE"
        if not same_state and two_b.cgst + two_b.sgst > 0:
            return "CGST_SGST_CHARGED_INTERSTATE"
    ours = (purchase.igst, purchase.cgst, purchase.sgst)
    if None not in ours and r2(purchase.tax) == r2(two_b.tax) and any(abs(a - b) > HEAD_TOLERANCE for a, b in zip(ours, theirs)):
        return "HEADS_DIFFER"
    return None


def _key(gstin: str, number: str, kind: str) -> tuple:
    return gstin, kind == "INV", norm_inv(number)


def apply_amendments(gstr2b: list) -> tuple:
    """An amendment takes the place of the record it amends. Returns (records to match, what each amendment did).

    replaced=False means the original is not in this 2B, so it was reported in an earlier month."""
    latest = {_key(g.gstin, g.amends, g.kind): g for g in gstr2b if g.amends}      # amended twice: the last one stands
    originals = Counter(_key(g.gstin, g.inv_no, g.kind) for g in gstr2b if not g.amends)
    kept = [g for g in gstr2b if not g.amends and _key(g.gstin, g.inv_no, g.kind) not in latest]
    return kept + list(latest.values()), [{"record": g, "replaced": originals[key] > 0} for key, g in latest.items()]


def reconcile(purchases: list, gstr2b: list, max_edit: int = 2) -> dict:
    """Each purchase is matched to at most one 2B record of the same kind. Returns per-record status + ITC totals.

    Debit notes add credit the way invoices do. Every credit note in 2B reduces eligible credit, booked or not, because the
    portal reduces it too; one that is only in the register is reported but not deducted until the supplier files it."""
    left, amendments = apply_amendments(gstr2b)
    rows = []
    for p in purchases:
        pn, status, hit = norm_inv(p.inv_no), "MISSING_2B", None
        same_party = [g for g in left if g.gstin == p.gstin and g.kind == p.kind]
        for g in same_party:                       # tier 1: exact
            if norm_inv(g.inv_no) == pn and _same_amounts(p, g):
                status, hit = "EXACT", g
                break
        if hit is None:
            for g in same_party:                   # tier 3: right invoice, wrong tax/POS
                if norm_inv(g.inv_no) == pn or (g.amends and norm_inv(g.amends) == pn and not _same_amounts(p, g)):
                    status, hit = "MISMATCH", g
                    break
        if hit is None:
            for g in same_party:                   # tier 2: typo'd number with identical GSTIN + amounts
                if _same_amounts(p, g) and (levenshtein(norm_inv(g.inv_no), pn) <= max_edit or (g.amends and norm_inv(g.amends) == pn)):
                    status, hit = "FUZZY", g
                    break
        issue = None
        if hit is not None:
            left.remove(hit)
            if issue := head_issue(p, hit):        # credit under the wrong head is not claimable as it stands
                status = "MISMATCH"
        itc_ineligible = hit is not None and hit.itc_available is False
        rows.append({"invoice": p, "status": status, "matched": hit, "head_issue": issue, "itc_ineligible": itc_ineligible})
    credits = [r for r in rows if r["invoice"].kind != "C"]
    ineligible = sum((r["invoice"].tax for r in credits if r["itc_ineligible"]), D(0))      # 2B says not available: report, don't chase
    waiting = [r["invoice"] for r in credits if not r["itc_ineligible"] and r["status"] in ("MISSING_2B", "MISMATCH")]
    reversed_itc = sum((r["matched"].tax for r in rows if r["invoice"].kind == "C" and r["matched"]), D(0)) + sum(
        (g.tax for g in left if g.kind == "C"), D(0))
    eligible = sum((r["invoice"].tax for r in credits if not r["itc_ineligible"] and r["status"] in ("EXACT", "FUZZY")), D(0)) - reversed_itc
    return {"rows": rows, "eligible_itc": r2(eligible), "deferred_itc": r2(sum((i.tax for i in waiting), D(0))), "ineligible_itc": r2(ineligible),
            "credit_note_itc": r2(reversed_itc), "unmatched_2b": left, "amendments": amendments, "chase": waiting}


def can_nudge(nudges_sent: int, hours_since_last: float | None, max_nudges: int = 3, cooldown_h: int = 48) -> str:
    """Hard loop cap: max 3 nudges per invoice per period, 48h cooldown, then escalate to the CA queue."""
    if nudges_sent >= max_nudges:
        return "ESCALATE_CA"
    if hours_since_last is not None and hours_since_last < cooldown_h:
        return "WAIT"
    return "SEND"
