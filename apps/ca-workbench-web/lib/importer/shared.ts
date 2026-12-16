import { parseNoticeAmount } from "../notices/extract.ts";

export const MAX_INVOICES = 5000;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
// Reserve enough integer precision to sum both files.
export const MAX_AMOUNT_PAISE = Math.floor(Number.MAX_SAFE_INTEGER / (2 * MAX_INVOICES));

/** How the tax splits, in paise. Absent when the source gave only a total. */
export type TaxHeads = { igst: number; cgst: number; sgst: number };
export type NoteKind = "C" | "D";
export type ImportInvoice = {
  gstin: string; name?: string; invNo: string; date?: string; row: string;
  taxablePaise: number; taxPaise: number; cessPaise?: number; pos: string; itcAvailable?: boolean; heads?: TaxHeads; invType?: string;
  /** Absent for an invoice. C credit note, D debit note, as the supplier names them. */
  kind?: NoteKind;
  /** Why GSTR-2B marks the credit as not available ("rsn"): P place of supply, C filed after the yearly cut-off. */
  itcReason?: string;
  reverseCharge?: boolean;
  /** Register only: what the section 17(5) check reads. */
  hsn?: string; ledger?: string;
  /** GSTR-2B amendment: the number of the record this one replaces. */
  amends?: string;
};
export type Issue = { row: string; code: "gstin" | "invoice" | "amount" | "zeroTax" | "duplicate" | "date" | "outside" | "record" | "columns" };
export type Parsed = {
  invoices: ImportInvoice[]; issues: Issue[]; skipped: number;
  error?: "emptyFile" | "badJson" | "detailRequired" | "badCsv" | "rowLimit" | "badMapping";
};

export const clean = (value: unknown) => typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
export const gstinOf = (value: unknown) => clean(value).toUpperCase();
export const invoiceKey = (gstin: string, invNo: string, kind?: string) => JSON.stringify([gstinOf(gstin), invNo, ...(kind && kind !== "INV" ? [kind] : [])]);
export const validInvoiceNo = (value: string) => /[a-z0-9]/i.test(value);
export const validPeriod = (value: string) => /^(0[1-9]|1[0-2])\d{4}$/.test(value);
export const parsed = (): Parsed => ({ invoices: [], issues: [], skipped: 0 });

export function placeOfSupply(value: unknown) {
  const pos = clean(value);
  const code = /^(\d{1,2})(?=$|[\s-])/.exec(pos)?.[1];
  return code ? code.padStart(2, "0") : pos.toUpperCase();
}

export function amountPaise(value: unknown, max = MAX_AMOUNT_PAISE): number | undefined {
  let input = clean(value).replace(/^₹\s*/, "");
  const side = input.match(/\s*(Dr|Cr)$/i)?.[1].toLowerCase();
  if (side) input = input.slice(0, -2).trimEnd();
  const parenthesized = input.startsWith("(") && input.endsWith(")");
  if (parenthesized) input = input.slice(1, -1).trim().replace(/^₹\s*/, "");
  if ((parenthesized || side) && /^[+-]/.test(input)) return undefined;
  const amount = parseNoticeAmount(input);
  if (amount === undefined) return undefined;
  const paise = Number(parenthesized || side === "cr" ? -amount : amount);
  return Math.abs(paise) <= max ? paise : undefined;
}

export function sumTax(values: unknown[]) {
  let total = 0;
  for (const value of values) {
    if (!clean(value) && (value === undefined || value === null || typeof value === "string")) continue;
    const amount = amountPaise(value);
    if (amount === undefined || amount < 0) return undefined;
    total += amount;
    if (total > MAX_AMOUNT_PAISE) return undefined;
  }
  return total;
}
