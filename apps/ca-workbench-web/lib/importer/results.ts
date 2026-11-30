import type { Invoice, InvoiceStatus, RegisterValues } from "../mock.ts";
import type { ReconRow } from "../reconApi.ts";
import { aggregateVendors } from "../vendors.ts";
import type { ReconItem, ReconPlan } from "./plan.ts";
import { amountPaise, gstinOf, invoiceKey, type ImportInvoice } from "./shared.ts";

type Amount = string | number;
type RemoteMatch = Omit<ReconItem, "gstin" | "taxable" | "tax"> & { taxable: Amount; tax: Amount };
export type ReconResponse = {
  rows: (ReconRow & { matched?: RemoteMatch | null; reason?: string })[];
  eligible_itc: Amount; deferred_itc: Amount; to_chase?: string[];
  unmatched_2b?: (RemoteMatch & { gstin: string })[];
  counts?: { purchases: number; gstr2b: number; exact: number; fuzzy: number; mismatch: number; missing_2b: number; unmatched_2b: number };
};
type ResultRow = { source: ImportInvoice; name: string; status: InvoiceStatus; reason?: string; matched?: RegisterValues; matchedPos?: string };

function readValues(record: RemoteMatch): RegisterValues | undefined {
  const taxablePaise = amountPaise(record?.taxable);
  const taxPaise = amountPaise(record?.tax);
  if (typeof record?.inv_no !== "string" || taxablePaise === undefined || taxPaise === undefined) return undefined;
  return { invoiceNumber: record.inv_no, taxablePaise, taxPaise };
}

const isChase = (status: InvoiceStatus) => status === "MISSING_2B" || status === "MISMATCH";

export function mapReconResponse(response: ReconResponse, plan: Pick<ReconPlan, "buyerGstin" | "sources">) {
  const counts = { EXACT: 0, FUZZY: 0, MISMATCH: 0, MISSING_2B: 0 };
  const eligiblePaise = amountPaise(response?.eligible_itc, Number.MAX_SAFE_INTEGER);
  const deferredPaise = amountPaise(response?.deferred_itc, Number.MAX_SAFE_INTEGER);
  if (!Array.isArray(response?.rows) || response.rows.length !== plan.sources.purchases.length ||
    eligiblePaise === undefined || deferredPaise === undefined || eligiblePaise < 0 || deferredPaise < 0) throw new Error("Invalid reconciliation response");
  const purchases = new Map(plan.sources.purchases.map(source => [invoiceKey(source.gstin, source.invNo), source]));
  const byInvoice = new Map(plan.sources.gstr2b.map(source => [invoiceKey(source.gstin, source.invNo), source]));
  const names = new Map<string, string>();
  for (const source of [...plan.sources.gstr2b, ...plan.sources.purchases]) if (source.name) names.set(gstinOf(source.gstin), source.name);
  const rows = response.rows.map((remote): ResultRow => {
    const key = invoiceKey(remote?.gstin, remote?.inv_no);
    const source = purchases.get(key);
    if (!source || !Object.hasOwn(counts, remote.status)) throw new Error("Invalid reconciliation row");
    purchases.delete(key);
    counts[remote.status]++;
    return { source, status: remote.status, name: source.name || names.get(gstinOf(source.gstin)) || source.gstin,
      reason: typeof remote.reason === "string" ? remote.reason : undefined,
      matched: remote.matched ? readValues(remote.matched) : undefined, matchedPos: remote.matched?.pos };
  });
  const extra = Array.isArray(response.unmatched_2b) ? response.unmatched_2b.flatMap(record => {
    const values = readValues(record);
    const gstin = gstinOf(record?.gstin);
    if (!values || !gstin) return [];
    const source = byInvoice.get(invoiceKey(gstin, values.invoiceNumber));
    return [{ gstin, invNo: values.invoiceNumber, taxablePaise: values.taxablePaise, taxPaise: values.taxPaise,
      pos: record.pos, name: source?.name || names.get(gstin) || gstin, date: source?.date }];
  }) : undefined;
  const chase = rows.filter(row => isChase(row.status));
  const vendors = aggregateVendors([{ id: plan.buyerGstin, businessName: plan.buyerGstin, invoices: rows.map(({ source, name, status, matched }): Invoice => ({
    id: source.row, vendor: name, vendorGstin: gstinOf(source.gstin), date: source.date ?? "", status,
    register: { invoiceNumber: source.invNo, taxablePaise: source.taxablePaise, taxPaise: source.taxPaise },
    gstr2b: matched ?? null, rule37: false, rcm: false, cashShortfall: false,
  })) }]);
  const remoteExtraCount = response.counts?.unmatched_2b;
  const extraCount = Number.isSafeInteger(remoteExtraCount) && remoteExtraCount! >= 0 ? remoteExtraCount : extra?.length;
  return { rows, counts, eligiblePaise, deferredPaise, extra, extraCount, chase,
    suppliers: vendors.map(({ gstin, name, invoiceCount, atRiskPaise }) => ({ gstin, name, invoiceCount, atRiskPaise })),
    toVendors: () => vendors,
  };
}
