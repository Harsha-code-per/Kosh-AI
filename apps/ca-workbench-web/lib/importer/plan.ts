import { decimalPaise } from "../money.ts";
import { validGstin } from "../notices/extract.ts";
import type { Gstr2b } from "./gstr2b.ts";
import { outsidePeriod } from "./purchaseCsv.ts";
import { gstinOf, MAX_INVOICES, validPeriod, type ImportInvoice, type Issue, type NoteKind, type Parsed } from "./shared.ts";

export type ReconItem = { gstin: string; inv_no: string; taxable: string; tax: string; pos: string; igst?: string; cgst?: string; sgst?: string; cess?: string; inv_type?: string; kind?: NoteKind; amends?: string;
  itc_available?: boolean; itc_reason?: string; reverse_charge?: boolean; hsn?: string; ledger?: string };

function requestItem(invoice: ImportInvoice): ReconItem {
  return { gstin: gstinOf(invoice.gstin), inv_no: invoice.invNo, taxable: decimalPaise(invoice.taxablePaise),
    tax: decimalPaise(invoice.taxPaise), pos: invoice.pos,
    ...(invoice.heads && { igst: decimalPaise(invoice.heads.igst), cgst: decimalPaise(invoice.heads.cgst), sgst: decimalPaise(invoice.heads.sgst) }),
    ...(invoice.cessPaise !== undefined && { cess: decimalPaise(invoice.cessPaise) }),
    ...(invoice.invType && { inv_type: invoice.invType.slice(0, 10) }),
    ...(invoice.kind && { kind: invoice.kind }), ...(invoice.amends && { amends: invoice.amends }),
    ...(invoice.itcAvailable !== undefined && { itc_available: invoice.itcAvailable }), ...(invoice.itcReason && { itc_reason: invoice.itcReason }),
    ...(invoice.reverseCharge && { reverse_charge: true }), ...(invoice.hsn && { hsn: invoice.hsn }), ...(invoice.ledger && { ledger: invoice.ledger }) };
}

type LastRun = { plan?: { buyerGstin: string; body: { return_period: string }; sources: { carried?: ImportInvoice[] } };
  result?: { chase: { source: ImportInvoice; status: string }[] } };
const sortable = (period: string) => period.slice(2) + period.slice(0, 2);

/** Bills the last run left waiting because GSTR-2B did not have them. A later month checks them again; the same month repeats its own list. */
export function carriedBills({ plan, result }: LastRun, buyerGstin: string, period: string): ImportInvoice[] {
  if (!plan || !result || plan.buyerGstin !== gstinOf(buyerGstin) || !validPeriod(period)) return [];
  const last = plan.body.return_period;
  if (last === period) return plan.sources.carried ?? [];
  if (sortable(last) > sortable(period)) return [];
  return result.chase.filter(row => row.status === "MISSING_2B").slice(0, MAX_INVOICES)
    .map(({ source }) => ({ ...source, row: source.row.includes("/") ? source.row : `${last}/${source.row}` }));
}

export function buildReconPlan(gstr2b: Gstr2b, purchases: Parsed, period: string, opts: { buyerGstin?: string; carried?: ImportInvoice[] } = {}) {
  const buyerGstin = gstinOf(opts.buyerGstin ?? gstr2b.buyerGstin);
  const purchaseIssues = purchases.issues.filter(issue => issue.code !== "outside");
  for (const invoice of purchases.invoices) {
    if (outsidePeriod(invoice.date, period)) purchaseIssues.push({ row: invoice.row, code: "outside" });
  }
  const counts = { purchases: purchases.invoices.length, gstr2b: gstr2b.invoices.length };
  const buyerMismatch = !!gstr2b.buyerGstin && validGstin(gstr2b.buyerGstin) && buyerGstin !== gstr2b.buyerGstin;
  const periodMismatch = !!gstr2b.period && validPeriod(gstr2b.period) && period !== gstr2b.period;
  const error = [
    purchases.error, gstr2b.error, counts.purchases > MAX_INVOICES || counts.gstr2b > MAX_INVOICES ? "rowLimit" : undefined,
    !validGstin(buyerGstin) ? "invalidBuyer" : undefined, !validPeriod(period) ? "invalidPeriod" : undefined,
    buyerMismatch ? "buyerMismatch" : undefined, periodMismatch ? "periodMismatch" : undefined,
    !counts.purchases ? "noPurchases" : undefined,
    !counts.gstr2b && gstr2b.skipped ? "noGstr2b" : undefined,
  ] as const;
  return {
    buyerGstin, error: error.find(Boolean),
    body: { return_period: period, purchases: purchases.invoices.map(requestItem), gstr2b: gstr2b.invoices.map(requestItem),
      ...(opts.carried?.length && { carried: opts.carried.map(requestItem) }) },
    sources: { purchases: purchases.invoices, gstr2b: gstr2b.invoices, ...(opts.carried?.length && { carried: opts.carried }) } as { purchases: ImportInvoice[]; gstr2b: ImportInvoice[]; carried?: ImportInvoice[] },
    quality: { counts, ignored: gstr2b.ignored, skipped: { purchases: purchases.skipped, gstr2b: gstr2b.skipped },
      issues: { purchases: purchaseIssues, gstr2b: gstr2b.issues } satisfies Record<string, Issue[]>,
      warnings: { itcUnavailable: gstr2b.invoices.filter(invoice => invoice.itcAvailable === false).length,
        outsidePeriod: purchaseIssues.filter(issue => issue.code === "outside").length } },
  };
}

export type ReconPlan = ReturnType<typeof buildReconPlan>;
