import type { JournalItem } from "../booksApi.ts";
import { dateMs } from "../compliance/dates.ts";
import { gstinOf, invoiceKey, validPeriod, type ImportInvoice } from "../importer/shared.ts";
import { parseRupeePaise } from "../money.ts";
import type { Transaction } from "./ledger.ts";

type ImportPlan = { buyerGstin: string; sources: { purchases: readonly ImportInvoice[]; gstr2b?: readonly ImportInvoice[] }; body: { return_period: string } };
type Match = { source: ImportInvoice; status: string; claim?: string; matched?: { invoiceNumber: string } };
type ImportedRow = Transaction & { source: "imported"; month: string; taxPaise: bigint; awaiting2b?: true };
type BooksRow = Transaction & { source: "books"; stateAssumed: true; month: string; taxPaise: bigint };
export type PulledRow = ImportedRow | BooksRow;

export function validStateCode(value: unknown): value is string {
  return typeof value === "string" && value.length === 2 && /^(?:0[1-9]|[12]\d|3[0-8]|9[67])$/.test(value);
}

function knownDate(date: string | undefined) {
  if (!date) return "";
  try { dateMs(date); return date; } catch { return ""; }
}

function rowIds(source: PulledRow["source"]) {
  const occurrences = new Map<string, number>();
  return (identity: unknown[]) => {
    // Hash the source identity so saving a choice does not store its invoice or journal details.
    const key = JSON.stringify(identity);
    let hash = 0xcbf29ce484222325n;
    for (let index = 0; index < key.length; index++) {
      hash = BigInt.asUintN(64, (hash ^ BigInt(key.charCodeAt(index))) * 0x100000001b3n);
    }
    const fingerprint = hash.toString(16);
    const count = (occurrences.get(fingerprint) ?? 0) + 1;
    occurrences.set(fingerprint, count);
    return `${source}-${fingerprint}-${count}`;
  };
}

export function fromImport(plan?: ImportPlan, matches?: readonly Match[]) {
  const rows: ImportedRow[] = [];
  let skipped = 0;
  if (!plan) return { rows, skipped };
  const buyerGstin = gstinOf(plan.buyerGstin);
  const period = plan.body.return_period;
  const periodMonth = validPeriod(period) ? `${period.slice(2)}-${period.slice(0, 2)}` : "";
  const idFor = rowIds("imported");
  const key = (invoice: ImportInvoice, invNo = invoice.invNo) => invoiceKey(invoice.gstin, invNo, invoice.kind);
  // Same rule as the GSTR-2B match: only exact and near matches are claimable (CGST Act s.16(2)(aa)).
  const matched = new Map((matches ?? []).filter(match => match.status === "EXACT" || match.status === "FUZZY")
    .map(match => [key(match.source), match.matched?.invoiceNumber ?? match.source.invNo]));
  const claimOf = new Map((matches ?? []).map(match => [key(match.source), match.claim]));
  const unavailable = new Set((plan.sources.gstr2b ?? []).filter(record => record.itcAvailable === false).map(record => key(record)));
  // As the GSTR-2B match does: every usable credit note in 2B reduces credit, and one only in the register is not deducted.
  const statement = plan.sources.gstr2b ?? [];
  const amended = new Set(statement.filter(record => record.amends).map(record => key(record, record.amends)));
  const creditNotes = statement.filter(record => record.kind === "C" && record.itcAvailable !== false
    && (record.amends !== undefined || !amended.has(key(record))));
  for (const invoice of [...plan.sources.purchases.filter(record => record.kind !== "C"), ...creditNotes]) {
    const gstin = gstinOf(invoice.gstin);
    const supplierState = gstin.slice(0, 2);
    const placeOfSupply = invoice.pos.length === 2 && /^\d{2}$/.test(invoice.pos) ? invoice.pos : buyerGstin.slice(0, 2);
    if (!Number.isSafeInteger(invoice.taxablePaise) || invoice.taxablePaise < 0
      || !Number.isSafeInteger(invoice.taxPaise) || invoice.taxPaise < 0
      || (invoice.cessPaise !== undefined && invoice.cessPaise < 0)) {
      skipped++;
      continue;
    }
    if (!validStateCode(supplierState) || !validStateCode(placeOfSupply)) {
      skipped++;
      continue;
    }
    if (invoice.taxPaise === 0) continue;
    const date = knownDate(invoice.date);
    const creditNote = invoice.kind === "C";   // taken from 2B itself, so no register match or claim applies
    const number2b = matched.get(key(invoice));
    const claim = creditNote ? undefined : claimOf.get(key(invoice));
    const reverseCharge = claim === "REVERSE_CHARGE" || invoice.reverseCharge === true;
    const awaiting2b = claim ? claim === "DEFERRED" : !creditNote && matches !== undefined && number2b === undefined;
    const refused = claim ? !["ELIGIBLE", "LATE", "DEFERRED", "REVERSE_CHARGE"].includes(claim) : invoice.itcAvailable === false || (number2b !== undefined && unavailable.has(key(invoice, number2b)));
    rows.push({ source: "imported", kind: "purchase", id: idFor([buyerGstin, gstin, invoice.invNo, date || period, ...(invoice.kind ? [invoice.kind] : [])]),
      date, month: date.slice(0, 7) || periodMonth, party: invoice.name || gstin, description: invoice.invNo,
      supplierState, placeOfSupply, taxablePaise: BigInt(invoice.taxablePaise), taxPaise: BigInt(invoice.taxPaise),
      blockedCredit: awaiting2b || refused, ...(reverseCharge && { reverseCharge }), ...(awaiting2b ? { awaiting2b: true } as const : {}),
      ...(invoice.kind ? { note: invoice.kind } : {}) });
  }
  return { rows, skipped };
}

export function fromJournal(journal: readonly JournalItem[] | undefined, homeState: string) {
  const rows: BooksRow[] = [];
  let skipped = 0;
  let returns = 0;
  const idFor = rowIds("books");
  for (const item of Array.isArray(journal) ? journal as readonly JournalItem[] : []) {
    if (!item || !Array.isArray(item.lines)) { skipped++; continue; }
    const gstLines = item.lines.filter(line => line?.ledger === "Output GST" || line?.ledger === "Input GST");
    const reversed = gstLines.some(line => line.side !== (line.ledger === "Output GST" ? "Cr" : "Dr"));
    const isReturn = item.category === "sales_returns" || item.category === "purchase_returns"
      || item.lines.some(line => line?.ledger === "Sales Returns" || line?.ledger === "Purchase Returns")
      || (reversed && /\b(?:sales? returns?|purchase returns?|reversal)\b/i.test(item.narration));
    if (isReturn) { returns++; continue; }
    if (!gstLines.length || reversed) continue;

    for (const side of ["Cr", "Dr"] as const) {
      const taxes = gstLines.filter(line => line.side === side);
      if (!taxes.length) continue;
      const other = item.lines.filter(line => line?.side === side && !gstLines.includes(line));
      const tax = taxes.map(line => parseRupeePaise(line.amount));
      const taxable = other.map(line => parseRupeePaise(line.amount));
      if (!validStateCode(homeState) || tax.some(amount => amount === null) || taxable.some(amount => amount === null)) {
        skipped++;
        continue;
      }
      const taxPaise = tax.reduce<bigint>((sum, amount) => sum + (amount ?? 0n), 0n);
      if (taxPaise === 0n) continue;
      const taxablePaise = taxable.reduce<bigint>((sum, amount) => sum + (amount ?? 0n), 0n);
      const date = knownDate(item.date);
      const lines = item.lines.map(line => JSON.stringify([line?.side, line?.ledger, line?.amount])).sort();
      rows.push({ source: "books", stateAssumed: true,
        ...(side === "Cr" ? { kind: "sale" } as const : { kind: "purchase" } as const),
        id: idFor([item.date, item.narration, side, lines]), date, month: date.slice(0, 7), party: "",
        description: item.narration || other[0]?.ledger || taxes[0].ledger,
        taxablePaise, taxPaise, supplierState: homeState, placeOfSupply: homeState });
    }
  }
  return { rows, skipped, returns };
}

export function applyBooksState(row: BooksRow, otherState: boolean): BooksRow {
  return { ...row, interstate: otherState ? true : undefined };
}

export function mergeSources(imported: readonly ImportedRow[], books: readonly BooksRow[]) {
  const amounts = ({ taxablePaise, taxPaise }: PulledRow) => `${taxablePaise}/${taxPaise}`;
  const byAmount = new Map<string, { remaining: number; undated: number; dates: Map<string, number> }>();
  for (const row of imported) {
    if (row.note === "C") continue;
    const amount = amounts(row);
    const bucket = byAmount.get(amount) ?? { remaining: 0, undated: 0, dates: new Map() };
    bucket.remaining++;
    if (row.date) bucket.dates.set(row.date, (bucket.dates.get(row.date) ?? 0) + 1);
    else bucket.undated++;
    byAmount.set(amount, bucket);
  }
  const duplicates = new Set<string>();
  // Reserve exact dates before matching purchases with a missing date on either side.
  for (const row of books) {
    if (row.kind !== "purchase" || !row.date) continue;
    const bucket = byAmount.get(amounts(row));
    const available = bucket?.dates.get(row.date) ?? 0;
    if (!bucket || !available) continue;
    bucket.dates.set(row.date, available - 1);
    bucket.remaining--;
    duplicates.add(row.id);
  }
  for (const row of books) {
    if (row.kind !== "purchase" || !row.date || duplicates.has(row.id)) continue;
    const bucket = byAmount.get(amounts(row));
    if (!bucket?.undated) continue;
    bucket.undated--;
    bucket.remaining--;
    duplicates.add(row.id);
  }
  for (const row of books) {
    if (row.kind !== "purchase" || row.date) continue;
    const bucket = byAmount.get(amounts(row));
    if (!bucket?.remaining) continue;
    bucket.remaining--;
    duplicates.add(row.id);
  }
  return { rows: [...imported, ...books.filter(row => !duplicates.has(row.id))], duplicates: duplicates.size };
}
