import type { Invoice, InvoiceStatus, RegisterValues } from "../mock.ts";
import type { ReconRow } from "../reconApi.ts";
import { aggregateVendors } from "../vendors.ts";
import type { ReconPlan } from "./plan.ts";
import { amountPaise, gstinOf, invoiceKey, type ImportInvoice, type NoteKind, type TaxHeads } from "./shared.ts";

type Amount = string | number;
type RemoteMatch = { inv_no: string; pos: string; taxable: Amount; tax: Amount; igst?: Amount; cgst?: Amount; sgst?: Amount; amends?: string };
export type ReconResponse = {
  rows: (ReconRow & { kind?: NoteKind; matched?: RemoteMatch | null; reason?: string; itc_ineligible?: boolean })[];
  eligible_itc: Amount; deferred_itc: Amount; ineligible_itc?: Amount; to_chase?: string[];
  unmatched_2b?: (RemoteMatch & { gstin: string; kind?: NoteKind })[];
  credit_note_itc?: Amount;
  amendments?: { gstin: string; inv_no: string; amends: string; kind: "INV" | NoteKind; replaced: boolean }[];
  counts?: { purchases: number; gstr2b: number; exact: number; fuzzy: number; mismatch: number; missing_2b: number; unmatched_2b: number };
};
type ResultRow = { source: ImportInvoice; name: string; status: InvoiceStatus; reason?: string; matched?: RegisterValues; matchedPos?: string; matchedHeads?: TaxHeads; itcIneligible: boolean };

function readValues(record: RemoteMatch): RegisterValues | undefined {
  const taxablePaise = amountPaise(record?.taxable);
  const taxPaise = amountPaise(record?.tax);
  if (typeof record?.inv_no !== "string" || taxablePaise === undefined || taxPaise === undefined) return undefined;
  return { invoiceNumber: record.inv_no, taxablePaise, taxPaise };
}

function readHeads(record: RemoteMatch): TaxHeads | undefined {
  const [igst, cgst, sgst] = [amountPaise(record.igst), amountPaise(record.cgst), amountPaise(record.sgst)];
  return igst === undefined || cgst === undefined || sgst === undefined ? undefined : { igst, cgst, sgst };
}

/** One line of "Notes and amendments". effectPaise is what it does to eligible credit; undefined when it is only information. */
export type NoteRow = { kind: NoteKind | "AMEND"; name: string; gstin: string; number: string; bookedPaise?: number; portalPaise?: number;
  effectPaise?: number; reason?: string; note?: "onlyIn2b" | "replaced" | "earlier"; amends?: string };

const isChase = (status: InvoiceStatus) => status === "MISSING_2B" || status === "MISMATCH";

export function mapReconResponse(response: ReconResponse, plan: Pick<ReconPlan, "buyerGstin" | "sources">) {
  const counts = { EXACT: 0, FUZZY: 0, MISMATCH: 0, MISSING_2B: 0 };
  const eligiblePaise = amountPaise(response?.eligible_itc, Number.MAX_SAFE_INTEGER);
  const deferredPaise = amountPaise(response?.deferred_itc, Number.MAX_SAFE_INTEGER);
  const ineligiblePaise = amountPaise(response?.ineligible_itc, Number.MAX_SAFE_INTEGER);
  if (!Array.isArray(response?.rows) || response.rows.length !== plan.sources.purchases.length ||
    eligiblePaise === undefined || deferredPaise === undefined || deferredPaise < 0 ||
    (response.ineligible_itc !== undefined && (ineligiblePaise === undefined || ineligiblePaise < 0))) throw new Error("Invalid reconciliation response");
  const purchases = new Map(plan.sources.purchases.map(source => [invoiceKey(source.gstin, source.invNo, source.kind), source]));
  const byInvoice = new Map(plan.sources.gstr2b.map(source => [invoiceKey(source.gstin, source.invNo, source.kind), source]));
  const names = new Map<string, string>();
  for (const source of [...plan.sources.gstr2b, ...plan.sources.purchases]) if (source.name) names.set(gstinOf(source.gstin), source.name);
  const all = response.rows.map((remote): ResultRow => {
    const key = invoiceKey(remote?.gstin, remote?.inv_no, remote?.kind);
    const source = purchases.get(key);
    if (!source || !Object.hasOwn(counts, remote.status)) throw new Error("Invalid reconciliation row");
    purchases.delete(key);
    if (!source.kind) counts[remote.status]++;
    return { source, status: remote.status, name: source.name || names.get(gstinOf(source.gstin)) || source.gstin,
      reason: typeof remote.reason === "string" ? remote.reason : undefined, itcIneligible: remote.itc_ineligible === true,
      matched: remote.matched ? readValues(remote.matched) : undefined, matchedPos: remote.matched?.pos,
      matchedHeads: remote.matched ? readHeads(remote.matched) : undefined };
  });
  const rows = all.filter(row => !row.source.kind);
  const extras = Array.isArray(response.unmatched_2b) ? response.unmatched_2b.flatMap(record => {
    const values = readValues(record);
    const gstin = gstinOf(record?.gstin);
    if (!values || !gstin) return [];
    const source = byInvoice.get(invoiceKey(gstin, values.invoiceNumber, record.kind));
    return [{ gstin, invNo: values.invoiceNumber, taxablePaise: values.taxablePaise, taxPaise: values.taxPaise,
      pos: record.pos, name: source?.name || names.get(gstin) || gstin, date: source?.date, kind: record.kind, heads: readHeads(record) }];
  }) : undefined;
  const extra = extras?.filter(record => !record.kind);
  const notes: NoteRow[] = [
    ...all.flatMap(({ source, name, status, matched, reason }): NoteRow[] => source.kind ? [{ kind: source.kind, name, gstin: source.gstin, number: source.invNo,
      bookedPaise: source.taxPaise, portalPaise: matched?.taxPaise, reason,
      effectPaise: source.kind === "C" ? -(matched?.taxPaise ?? 0) : isChase(status) ? 0 : source.taxPaise }] : []),
    ...(extras ?? []).flatMap((record): NoteRow[] => record.kind ? [{ kind: record.kind, name: record.name, gstin: record.gstin, number: record.invNo,
      portalPaise: record.taxPaise, note: "onlyIn2b", effectPaise: record.kind === "C" ? -record.taxPaise : 0 }] : []),
    ...(response.amendments ?? []).map((record): NoteRow => {
      const source = byInvoice.get(invoiceKey(record.gstin, record.inv_no, record.kind));
      return { kind: "AMEND", name: source?.name || names.get(gstinOf(record.gstin)) || record.gstin, gstin: record.gstin, number: record.inv_no,
        portalPaise: source?.taxPaise, amends: record.amends, note: record.replaced ? "replaced" : "earlier" };
    }),
  ];
  // A credit note takes credit away, so one that is missing is not credit to chase.
  const chase = all.filter(row => row.source.kind !== "C" && !row.itcIneligible && isChase(row.status));      // 2B says unavailable: report, not chase
  const vendors = aggregateVendors([{ id: plan.buyerGstin, businessName: plan.buyerGstin, invoices: all.filter(row => row.source.kind !== "C").map(({ source, name, status, matched, itcIneligible }): Invoice => ({
    id: source.row, vendor: name, vendorGstin: gstinOf(source.gstin), date: source.date ?? "", status, itcIneligible,
    register: { invoiceNumber: source.invNo, taxablePaise: source.taxablePaise, taxPaise: source.taxPaise },
    gstr2b: matched ?? null, rule37: false, rcm: false, cashShortfall: false,
  })) }]);
  const remoteExtraCount = response.counts?.unmatched_2b;
  const extraCount = Number.isSafeInteger(remoteExtraCount) && remoteExtraCount! >= 0 ? remoteExtraCount : extra?.length;
  return { rows, counts, eligiblePaise, deferredPaise, ineligiblePaise, extra, extraCount, chase, notes,
    creditNotePaise: amountPaise(response.credit_note_itc ?? 0, Number.MAX_SAFE_INTEGER) ?? 0,
    suppliers: vendors.map(({ gstin, name, invoiceCount, atRiskPaise }) => ({ gstin, name, invoiceCount, atRiskPaise })),
    toVendors: () => vendors,
  };
}
