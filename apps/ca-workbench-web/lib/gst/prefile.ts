import type { Client } from "../mock.ts";
import { formatMoney } from "../money.ts";
import { creditAtRisk } from "../month.ts";

/**
 * "Before you file": the mismatch checks the GST system runs after filing, run before it, so the notice never comes.
 * Notice thresholds: the portal raises DRC-01B (Rule 88C, GSTR-1 tax above 3B tax) and DRC-01C (Rule 88D, 3B credit above
 * 2B credit) when the gap is more than ₹25 lakh AND more than 20%. That figure comes from GST Council recommendations
 * (48th and 50th meetings), not a notified rule. Any smaller gap is still wrong tax or credit, so it is flagged amber.
 */
export const NOTICE_GAP_PAISE = 25_00_000 * 100, NOTICE_GAP_SHARE = 0.2;
// CGST Act s.47 late fee for GSTR-3B: ₹50 a day (₹20 for a nil return); s.50 interest at 18% a year on tax paid late.
export const LATE_FEE_PER_DAY_PAISE = 50 * 100, NIL_LATE_FEE_PER_DAY_PAISE = 20 * 100, INTEREST_RATE = 0.18;

export type Level = "ok" | "warn" | "notice";
export type Check = { id: "sales" | "credit" | "eway" | "suppliers" | "late"; level: Level; gapPaise: number; title: string; why: string; fix: string };
export type FilingFigures = {
  gstr1TaxPaise: number; gstr3bTaxPaise: number;          // tax on sales as reported in GSTR-1, and as paid in 3B
  credit3bPaise: number; credit2bPaise: number;           // credit being claimed in 3B, and credit available in 2B
  ewayValuePaise?: number; gstr1ValuePaise?: number;      // e-way bill value generated, and taxable sales in GSTR-1
  cancelledSupplierCreditPaise?: number;                  // credit from suppliers whose registration is cancelled
  daysLate: number; cashTaxPaise: number;
};

const crosses = (gap: number, base: number) => gap > NOTICE_GAP_PAISE && gap > base * NOTICE_GAP_SHARE;

export function beforeYouFile(f: FilingFigures): Check[] {
  const checks: Check[] = [];
  const sales = f.gstr1TaxPaise - f.gstr3bTaxPaise;
  checks.push(sales > 0
    ? { id: "sales", level: crosses(sales, f.gstr1TaxPaise) ? "notice" : "warn", gapPaise: sales, title: `3B pays ${formatMoney(sales)} less tax than GSTR-1 reports`,
        why: crosses(sales, f.gstr1TaxPaise) ? "Above ₹25 lakh and 20%: the portal sends DRC-01B (Rule 88C) and can block your next GSTR-1." : "Below the notice limit, but the tax is still short and earns interest.",
        fix: "Pay the difference in this 3B, or correct GSTR-1 if a sale was reported twice." }
    : { id: "sales", level: "ok", gapPaise: 0, title: "Tax on sales agrees between GSTR-1 and 3B", why: "", fix: "" });
  const credit = f.credit3bPaise - f.credit2bPaise;
  checks.push(credit > 0
    ? { id: "credit", level: crosses(credit, f.credit2bPaise) ? "notice" : "warn", gapPaise: credit, title: `3B claims ${formatMoney(credit)} more credit than 2B shows`,
        why: crosses(credit, f.credit2bPaise) ? "Above ₹25 lakh and 20%: the portal sends DRC-01C (Rule 88D) and can block your next GSTR-1." : "Credit not in 2B cannot be claimed yet (section 16(2)(aa)). It will be asked back with interest.",
        fix: "Claim only the credit in 2B now. Chase the suppliers; claim the rest in the month it appears." }
    : { id: "credit", level: "ok", gapPaise: 0, title: "Credit claimed is within 2B", why: "", fix: "" });
  if (f.ewayValuePaise !== undefined && f.gstr1ValuePaise !== undefined && f.ewayValuePaise > f.gstr1ValuePaise) {
    const gap = f.ewayValuePaise - f.gstr1ValuePaise;
    checks.push({ id: "eway", level: "warn", gapPaise: gap, title: `E-way bills show ${formatMoney(gap)} more sales than GSTR-1`,
      why: "Goods moved but not reported as sales is a common reason for a scrutiny notice (ASMT-10).", fix: "Report the missing sales, or cancel e-way bills for trips that did not happen." });
  }
  if (f.cancelledSupplierCreditPaise) checks.push({ id: "suppliers", level: "notice", gapPaise: f.cancelledSupplierCreditPaise,
    title: `${formatMoney(f.cancelledSupplierCreditPaise)} credit from suppliers whose registration is cancelled`,
    why: "Credit from a cancelled registration is not allowed and is a frequent demand notice.", fix: "Drop this credit from 3B and ask the supplier for a fresh bill once they are registered again." });
  if (f.daysLate > 0) {
    const fee = (f.cashTaxPaise > 0 ? LATE_FEE_PER_DAY_PAISE : NIL_LATE_FEE_PER_DAY_PAISE) * f.daysLate;
    const interest = Math.round(f.cashTaxPaise * INTEREST_RATE * f.daysLate / 365);
    checks.push({ id: "late", level: "warn", gapPaise: fee + interest, title: `${f.daysLate} days late: ${formatMoney(fee)} late fee and ${formatMoney(interest)} interest so far`,
      why: "The late fee runs every day until the return is filed; interest runs on the tax paid late.", fix: "File today. The fee keeps growing each day." });
  }
  return checks;
}

/** Sample-data figures for a client: GSTR-1 and 3B are prepared from the same books here; 3B claims register credit as a CA might by default. */
export function clientFigures(c: Client, daysLate = 0): FilingFigures {
  const register = c.invoices.reduce((n, i) => n + i.register.taxPaise, 0);
  const sales = c.netGstPayablePaise + register - creditAtRisk(c);
  // shortcut: sample clients have no e-way bill or supplier-status data; those checks run once #94 brings real figures.
  return { gstr1TaxPaise: sales, gstr3bTaxPaise: sales, credit3bPaise: register, credit2bPaise: register - creditAtRisk(c), daysLate, cashTaxPaise: c.netGstPayablePaise };
}

/** The clients among `ids` whose returns have a check that is not clear: sending them for approval needs the CA to confirm. */
export const heldBack = (clients: readonly Client[], ids: readonly string[]) =>
  clients.filter(c => ids.includes(c.id) && beforeYouFile(clientFigures(c)).some(check => check.level !== "ok"));
