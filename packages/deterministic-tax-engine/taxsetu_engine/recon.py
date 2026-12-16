"""4-way GSTR-2B vs Purchase Register reconciliation (FR-007). Exact / Fuzzy / Mismatch / Missing-in-2B."""
import re
from collections import Counter
from dataclasses import dataclass
from decimal import Decimal

from .gst import blocked_credit_17_5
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
    itc_available: bool | None = None   # 2B: the portal's "ITC availability" flag. Register: the CA's own decision. None = not stated
    itc_reason: str | None = None       # 2B "rsn" when not available: P place of supply, C filed after the yearly cut-off
    reverse_charge: bool = False        # the buyer pays this tax in cash, then claims it in the same return
    hsn: str = ""                       # register only: HSN/SAC and ledger, read by the section 17(5) check
    ledger: str = ""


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


PORTAL_REASONS = {"P": "OTHER_STATE", "C": "TIME_LIMIT"}
CLAIMABLE = ("ELIGIBLE", "LATE")
BLOCKED = ("BLOCKED_17_5", "REGISTER_SAYS_NO")
UNAVAILABLE = (*PORTAL_REASONS.values(), "NOT_AVAILABLE")


def claim(purchase: Inv | None, two_b: Inv | None, status: str, late: bool = False) -> str:
    """What can be done with the tax on one record. The first rule that applies wins, the most final one first.

    A CA's "yes" in the register overrides the 17(5) word list (a cement dealer may claim cement), never the portal's flag."""
    if purchase is not None and purchase.itc_available is False:
        return "REGISTER_SAYS_NO"
    if purchase is not None and purchase.itc_available is None and blocked_credit_17_5(purchase.hsn, purchase.ledger):
        return "BLOCKED_17_5"
    if two_b is not None and two_b.itc_available is False:
        return PORTAL_REASONS.get((two_b.itc_reason or "").upper(), "NOT_AVAILABLE")
    if any(x is not None and x.reverse_charge for x in (purchase, two_b)):
        return "REVERSE_CHARGE"
    if purchase is None:
        return "NOT_IN_REGISTER"
    if status in ("MISSING_2B", "MISMATCH"):
        return "DEFERRED"
    return "LATE" if late else "ELIGIBLE"


def _key(gstin: str, number: str, kind: str) -> tuple:
    return gstin, kind == "INV", norm_inv(number)


def apply_amendments(gstr2b: list) -> tuple:
    """An amendment takes the place of the record it amends. Returns (records to match, what each amendment did).

    replaced=False means the original is not in this 2B, so it was reported in an earlier month."""
    latest = {_key(g.gstin, g.amends, g.kind): g for g in gstr2b if g.amends}      # amended twice: the last one stands
    originals = Counter(_key(g.gstin, g.inv_no, g.kind) for g in gstr2b if not g.amends)
    kept = [g for g in gstr2b if not g.amends and _key(g.gstin, g.inv_no, g.kind) not in latest]
    return kept + list(latest.values()), [{"record": g, "replaced": originals[key] > 0} for key, g in latest.items()]


def reconcile(purchases: list, gstr2b: list, max_edit: int = 2, carried: list = ()) -> dict:
    """Each purchase is matched to at most one 2B record of the same kind. Returns per-record status + ITC totals.

    Debit notes add credit the way invoices do. Every credit note in 2B reduces eligible credit, booked or not, because the
    portal reduces it too; one that is only in the register is reported but not deducted until the supplier files it.

    `carried` are bills that were missing from an earlier month's 2B. This month's own purchases are matched first; a carried
    bill that has arrived is claimable now ("LATE"), and one that has not stays deferred."""
    left, amendments = apply_amendments(gstr2b)
    booked = {_key(p.gstin, p.inv_no, p.kind) for p in purchases}      # a running register may still list the old bill
    carried = [p for p in carried if _key(p.gstin, p.inv_no, p.kind) not in booked]
    rows = []
    for index, p in enumerate([*purchases, *carried]):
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
        verdict = claim(p, hit, status, late=index >= len(purchases))
        rows.append({"invoice": p, "status": status, "matched": hit, "head_issue": issue, "claim": verdict,
                     "itc_ineligible": verdict in UNAVAILABLE})
    # A credit note counts at the supplier's figure. It takes nothing away only when the original gave no credit to begin with.
    notes = [(claim(r["invoice"], r["matched"], "EXACT"), r["matched"]) for r in rows if r["invoice"].kind == "C" and r["matched"]]
    notes += [(claim(None, g, "EXACT"), g) for g in left if g.kind == "C"]
    reversed_itc = sum((g.tax for verdict, g in notes if verdict not in (*BLOCKED, "OTHER_STATE", "REVERSE_CHARGE")), D(0))
    credits = [r for r in rows if r["invoice"].kind != "C"]
    total = lambda *verdicts: sum((r["invoice"].tax for r in credits if r["claim"] in verdicts), D(0))

    # Reverse charge: registers often book no tax, so the supplier's figure stands in. The tax is due even when the credit is not.
    def rcm(records):
        due = [(r["claim"], r["invoice"].tax or (r["matched"].tax if r["matched"] else D(0))) for r in records
               if r["invoice"].reverse_charge or (r["matched"] and r["matched"].reverse_charge)]
        return sum((tax for _, tax in due), D(0)), sum((tax for verdict, tax in due if verdict == "REVERSE_CHARGE"), D(0))

    payable, claimed = rcm(credits)
    returned = sum((g.tax for _, g in notes if g.reverse_charge), D(0))
    returned_credit = sum((g.tax for verdict, g in notes if verdict == "REVERSE_CHARGE"), D(0))
    return {"rows": rows[:len(purchases)], "carried": rows[len(purchases):], "amendments": amendments, "unmatched_2b": left,
            "eligible_itc": r2(total(*CLAIMABLE) - reversed_itc), "late_itc": r2(total("LATE")), "deferred_itc": r2(total("DEFERRED")),
            "blocked_itc": r2(total(*BLOCKED)), "ineligible_itc": r2(total(*UNAVAILABLE)),
            "rcm_payable": r2(payable - returned), "rcm_itc": r2(claimed - returned_credit), "credit_note_itc": r2(reversed_itc),
            "chase": [r["invoice"] for r in credits if r["claim"] == "DEFERRED"]}


def can_nudge(nudges_sent: int, hours_since_last: float | None, max_nudges: int = 3, cooldown_h: int = 48) -> str:
    """Hard loop cap: max 3 nudges per invoice per period, 48h cooldown, then escalate to the CA queue."""
    if nudges_sent >= max_nudges:
        return "ESCALATE_CA"
    if hours_since_last is not None and hours_since_last < cooldown_h:
        return "WAIT"
    return "SEND"
