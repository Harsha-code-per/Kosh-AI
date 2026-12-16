import type { Invoice, InvoiceStatus, RegisterValues } from "../mock.ts";
import type { ReconRow } from "../reconApi.ts";
import type { SupplierAnswer } from "../supplierReply.ts";
import { aggregateVendors } from "../vendors.ts";
import type { ReconPlan } from "./plan.ts";
import { amountPaise, gstinOf, invoiceKey, type ImportInvoice, type NoteKind, type TaxHeads } from "./shared.ts";

type Amount = string | number;
type RemoteMatch = { inv_no: string; pos: string; taxable: Amount; tax: Amount; igst?: Amount; cgst?: Amount; sgst?: Amount; amends?: string };
export const claims = ["ELIGIBLE", "LATE", "DEFERRED", "BLOCKED_17_5", "REGISTER_SAYS_NO", "TIME_LIMIT", "OTHER_STATE", "NOT_AVAILABLE", "REVERSE_CHARGE"] as const;
export type Claim = typeof claims[number];
type RemoteRow = ReconRow & { kind?: NoteKind; matched?: RemoteMatch | null; reason?: string; claim?: string; itc_ineligible?: boolean; supplier_reply?: SupplierAnswer };
export type ReconResponse = {
  rows: RemoteRow[]; carried?: RemoteRow[];
  late_itc?: Amount; blocked_itc?: Amount; ineligible_itc?: Amount; rcm_payable?: Amount; rcm_itc?: Amount;
  eligible_itc: Amount; deferred_itc: Amount; to_chase?: string[];
  unmatched_2b?: (RemoteMatch & { gstin: string; kind?: NoteKind; claim?: string })[];
  credit_note_itc?: Amount;
  amendments?: { gstin: string; inv_no: string; amends: string; kind: "INV" | NoteKind; replaced: boolean }[];
  counts?: { purchases: number; gstr2b: number; exact: number; fuzzy: number; mismatch: number; missing_2b: number; unmatched_2b: number };
};
type ResultRow = { source: ImportInvoice; name: string; status: InvoiceStatus; reason?: string; claim?: Claim; matched?: RegisterValues; matchedPos?: string; matchedHeads?: TaxHeads; itcIneligible: boolean; supplierReply?: SupplierAnswer };

function readSupplierReply(value: SupplierAnswer | undefined): SupplierAnswer | undefined {
  if (value?.answer === "FILED" || value?.answer === "NOT_OURS") return { answer: value.answer, by: null };
  if (value?.answer === "WILL_FILE" && typeof value.by === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.by)) {
    return { answer: value.answer, by: value.by };
  }
}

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
  effectPaise?: number; reason?: string; claim?: Claim; note?: "onlyIn2b" | "replaced" | "earlier"; amends?: string };

const waits = (status: InvoiceStatus) => status === "MISSING_2B" || status === "MISMATCH";
/** Credit the supplier can still unlock. Older API versions send no claim, so the status decides. */
const isChase = (row: { status: InvoiceStatus; claim?: Claim; itcIneligible: boolean }) => row.claim ? row.claim === "DEFERRED" : !row.itcIneligible && waits(row.status);
const readClaim = (value: unknown) => claims.find(claim => claim === value);
/** A credit note takes eligible credit away, unless the original gave none or went through reverse charge. */
const noCredit: (Claim | undefined)[] = ["BLOCKED_17_5", "REGISTER_SAYS_NO", "OTHER_STATE", "REVERSE_CHARGE"];
const noteEffect = (claim: Claim | undefined, paise: number) => noCredit.includes(claim) ? 0 : -paise;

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
  const read = (from: Map<string, ImportInvoice>, counted: boolean) => (remote: RemoteRow): ResultRow => {
    const key = invoiceKey(remote?.gstin, remote?.inv_no, remote?.kind);
    const source = from.get(key);
    if (!source || !Object.hasOwn(counts, remote.status)) throw new Error("Invalid reconciliation row");
    from.delete(key);
    if (counted && !source.kind) counts[remote.status]++;
    return { source, status: remote.status, name: source.name || names.get(gstinOf(source.gstin)) || source.gstin,
      supplierReply: readSupplierReply(remote.supplier_reply),
      reason: typeof remote.reason === "string" ? remote.reason : undefined, claim: readClaim(remote.claim), itcIneligible: remote.itc_ineligible === true,
      matched: remote.matched ? readValues(remote.matched) : undefined, matchedPos: remote.matched?.pos,
      matchedHeads: remote.matched ? readHeads(remote.matched) : undefined };
  };
  const booked = response.rows.map(read(purchases, true));
  // The API leaves out a carried bill that this month's register lists again.
  const carried = (response.carried ?? []).map(read(new Map((plan.sources.carried ?? []).map(source => [invoiceKey(source.gstin, source.invNo, source.kind), source])), false));
  const all = [...booked, ...carried];
  const rows = booked.filter(row => !row.source.kind);
  const extras = Array.isArray(response.unmatched_2b) ? response.unmatched_2b.flatMap(record => {
    const values = readValues(record);
    const gstin = gstinOf(record?.gstin);
    if (!values || !gstin) return [];
    const source = byInvoice.get(invoiceKey(gstin, values.invoiceNumber, record.kind));
    return [{ gstin, invNo: values.invoiceNumber, taxablePaise: values.taxablePaise, taxPaise: values.taxPaise,
      pos: record.pos, name: source?.name || names.get(gstin) || gstin, date: source?.date, kind: record.kind, claim: readClaim(record.claim), heads: readHeads(record) }];
  }) : undefined;
  const extra = extras?.filter(record => !record.kind);
  const notes: NoteRow[] = [
    ...booked.flatMap(({ source, name, status, claim, matched, reason }): NoteRow[] => source.kind ? [{ kind: source.kind, name, gstin: source.gstin, number: source.invNo,
      bookedPaise: source.taxPaise, portalPaise: matched?.taxPaise, reason, claim,
      effectPaise: source.kind === "C" ? noteEffect(claim, matched?.taxPaise ?? 0) : waits(status) || (claim && claim !== "ELIGIBLE") ? 0 : source.taxPaise }] : []),
    ...(extras ?? []).flatMap((record): NoteRow[] => record.kind ? [{ kind: record.kind, name: record.name, gstin: record.gstin, number: record.invNo,
      portalPaise: record.taxPaise, note: "onlyIn2b", claim: record.claim, effectPaise: record.kind === "C" ? noteEffect(record.claim, record.taxPaise) : 0 }] : []),
    ...(response.amendments ?? []).map((record): NoteRow => {
      const source = byInvoice.get(invoiceKey(record.gstin, record.inv_no, record.kind));
      return { kind: "AMEND", name: source?.name || names.get(gstinOf(record.gstin)) || record.gstin, gstin: record.gstin, number: record.inv_no,
        portalPaise: source?.taxPaise, amends: record.amends, note: record.replaced ? "replaced" : "earlier" };
    }),
  ];
  // A credit note takes credit away, so one that is missing is not credit to chase.
  const chase = all.filter(row => row.source.kind !== "C" && isChase(row));
  const vendors = aggregateVendors([{ id: plan.buyerGstin, businessName: plan.buyerGstin, invoices: all.filter(row => row.source.kind !== "C").map((row): Invoice => {
    const { source, name, status, matched } = row;
    return {
    id: source.row, vendor: name, vendorGstin: gstinOf(source.gstin), date: source.date ?? "", status, itcIneligible: !isChase(row) && (row.itcIneligible || waits(status)),      // not credit the supplier puts at risk
    supplierReply: row.supplierReply,
    register: { invoiceNumber: source.invNo, taxablePaise: source.taxablePaise, taxPaise: source.taxPaise },
    gstr2b: matched ?? null, rule37: false, rcm: false, cashShortfall: false };
  }) }]);
  const money = (value?: Amount) => amountPaise(value ?? 0, Number.MAX_SAFE_INTEGER) ?? 0;
  const split = response.blocked_itc === undefined ? undefined : {
    late: money(response.late_itc), deferred: deferredPaise, blocked: money(response.blocked_itc), unavailable: money(response.ineligible_itc),
    rcmPayable: money(response.rcm_payable), rcmCredit: money(response.rcm_itc) };
  const remoteExtraCount = response.counts?.unmatched_2b;
  const extraCount = Number.isSafeInteger(remoteExtraCount) && remoteExtraCount! >= 0 ? remoteExtraCount : extra?.length;
  return { rows, counts, eligiblePaise, deferredPaise, ineligiblePaise, extra, extraCount, chase, notes, carried, split,
    creditNotePaise: money(response.credit_note_itc),
    suppliers: vendors.map(({ gstin, name, invoiceCount, atRiskPaise }) => ({ gstin, name, invoiceCount, atRiskPaise })),
    toVendors: () => vendors,
  };
}
