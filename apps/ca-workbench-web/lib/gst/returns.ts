import type { Client } from "../mock.ts";
import { emptyTax, isInterstate, splitTax, summarizePeriod, taxHeads, totalTax, type TaxAmounts, type Transaction } from "./ledger.ts";

/** GSTR-1 and GSTR-3B prepared from the sales and purchase registers. Figures only: filing needs the taxpayer's OTP on the exact draft. */
export type Supply = "taxable" | "nil" | "exempt" | "non-gst";
export type Sale = Extract<Transaction, { kind: "sale" }> & { customerGstin?: string; hsn?: string; supply?: Supply };
export type Purchase = Extract<Transaction, { kind: "purchase" }>;

// Notification 12/2024-Central Tax: B2C large is an interstate invoice to an unregistered buyer above ₹1 lakh (from August 2024).
export const B2CL_LIMIT_PAISE = 1_00_000n * 100n;

type Line = { count: number; taxablePaise: bigint; tax: TaxAmounts };
const line = (): Line => ({ count: 0, taxablePaise: 0n, tax: emptyTax() });
function add(to: Line, taxable: bigint, tax: TaxAmounts, sign = 1n) {
  to.count += 1; to.taxablePaise += sign * taxable;
  for (const h of taxHeads) to.tax[h] += sign * tax[h];
}
const bucket = <K,>(map: Map<K, Line>, key: K) => map.get(key) ?? (map.set(key, line()), map.get(key)!);

export function prepareGstr1(sales: readonly Sale[]) {
  const b2b = new Map<string, Line>(), b2cs = new Map<string, Line>(), hsn = new Map<string, Line>();
  const b2cl: Sale[] = [], cdnr: Sale[] = [], cdnur: Sale[] = [];
  // Table 8: [inter, intra] × [registered, unregistered] × nil / exempt / non-GST, in taxable value.
  const nil = { interReg: { nil: 0n, exempt: 0n, "non-gst": 0n }, interUnreg: { nil: 0n, exempt: 0n, "non-gst": 0n },
    intraReg: { nil: 0n, exempt: 0n, "non-gst": 0n }, intraUnreg: { nil: 0n, exempt: 0n, "non-gst": 0n } };
  for (const s of sales) {
    const tax = splitTax(s), inter = isInterstate(s), registered = Boolean(s.customerGstin);
    if (s.supply && s.supply !== "taxable") { nil[`${inter ? "inter" : "intra"}${registered ? "Reg" : "Unreg"}`][s.supply] += s.taxablePaise; continue; }
    const value = s.taxablePaise + totalTax(tax), large = !registered && inter && value > B2CL_LIMIT_PAISE, sign = s.note === "C" ? -1n : 1n;
    if (s.note) (registered ? cdnr : large ? cdnur : []).push(s);
    // small B2C notes are netted into B2CS, as the portal expects
    if (registered && !s.note) add(bucket(b2b, s.customerGstin!), s.taxablePaise, tax);
    else if (large && !s.note) b2cl.push(s);
    else if (!registered && !large) add(bucket(b2cs, `${s.placeOfSupply}|${s.rate ?? ""}`), s.taxablePaise, tax, sign);
    // Table 12 lists HSN separately for B2B and B2C (GSTN, from the April 2025 period)
    add(bucket(hsn, `${registered ? "B2B" : "B2C"}|${s.hsn ?? ""}|${s.rate ?? ""}`), s.taxablePaise, tax, sign);
  }
  return { b2b, b2cl, b2cs, nil, cdnr, cdnur, hsn };
}

export function prepareGstr3b(sales: readonly Sale[], purchases: readonly Purchase[], opening: Partial<TaxAmounts> = {}) {
  const taxable = sales.filter(s => !s.supply || s.supply === "taxable");
  const period = summarizePeriod([...taxable, ...purchases], opening);
  const outward = line(), interB2c = new Map<string, Line>();          // 3.1(a) and 3.2
  for (const s of taxable) {
    const tax = splitTax(s), sign = s.note === "C" ? -1n : 1n;
    if (!s.buyerPays) add(outward, s.taxablePaise, tax, sign);
    if (!s.customerGstin && isInterstate(s)) add(bucket(interB2c, s.placeOfSupply), s.taxablePaise, tax, sign);
  }
  const value = (kinds: Supply[]) => sales.filter(s => s.supply && kinds.includes(s.supply)).reduce((n, s) => n + s.taxablePaise, 0n);
  return {
    outward, interB2c, nilExemptPaise: value(["nil", "exempt"]), nonGstPaise: value(["non-gst"]),   // 3.1(c), 3.1(e)
    credit: period.inputCredit, blocked: period.blockedCredit, steps: period.steps, cash: period.cashPayable, carried: period.carriedCredit,
  };
}

export const prepareReturns = (sales: readonly Sale[], purchases: readonly Purchase[]) =>
  ({ gstr1: prepareGstr1(sales), gstr3b: prepareGstr3b(sales, purchases) });

/** The mentor's example: the owner buys from Cholan for ₹10,000 + ₹1,800 GST and sells to Harshavardhan for ₹15,000 + ₹2,700, all in Karnataka. */
export const WORKED_EXAMPLE = prepareReturns(
  [{ id: "ex-sale", kind: "sale", date: "2026-10-12", party: "Harshavardhan", description: "Sale", taxablePaise: 15_000_00n, rate: "18", supplierState: "29", placeOfSupply: "29", hsn: "3923" }],
  [{ id: "ex-buy", kind: "purchase", date: "2026-10-05", party: "Cholan", description: "Purchase", taxablePaise: 10_000_00n, rate: "18", supplierState: "29", placeOfSupply: "29" }],
);

const pct = (n: number, p: number) => BigInt(Math.round(n * p));
const fromTax = (tax: bigint) => (tax * 100n + 9n) / 18n;          // taxable value for 18% tax, rounded up

/**
 * Sample sales register for a sample client, built so that output tax minus eligible credit equals the client's net GST payable.
 * shortcut: sample data only; real clients' sales come from their books or sales register import.
 */
export function clientRegisters(c: Client) {
  const state = c.gstin.slice(0, 2), other = state === "29" ? "27" : "29", date = "2026-10-15";
  const eligible = c.invoices.filter(i => (i.status === "EXACT" || i.status === "FUZZY") && !i.itcIneligible);
  const purchases: Purchase[] = c.invoices.filter(i => i.status === "EXACT" || i.status === "FUZZY").map(i => ({
    id: i.id, kind: "purchase", date: i.date, party: i.vendor, description: i.register.invoiceNumber, taxablePaise: BigInt(i.register.taxablePaise),
    taxPaise: BigInt(i.register.taxPaise), supplierState: i.vendorGstin.slice(0, 2), placeOfSupply: state, ...(i.itcIneligible && { blockedCredit: true }) }));
  const credit = eligible.reduce((n, i) => n + i.register.taxPaise, 0), T = c.netGstPayablePaise + credit;
  // interstate sales only when credit is at most half the tax, so local credit is always used in full
  const inter = credit <= T / 2, b2cl = inter && T >= 60_000_00 ? 16_200_00 : 0;
  const parts = { b2bA: pct(T, 0.35), b2bB: pct(T, 0.2), b2bInter: inter ? pct(T, 0.15) : 0n, b2cl: BigInt(b2cl), note: pct(T, 0.02) };
  const b2cs = BigInt(T) - parts.b2bA - parts.b2bB - parts.b2bInter - parts.b2cl + parts.note;
  const sale = (id: string, party: string, tax: bigint, extra: Partial<Sale> = {}): Sale => ({ id, kind: "sale", date, party, description: "Sales",
    taxablePaise: fromTax(tax), taxPaise: tax, rate: "18", supplierState: state, placeOfSupply: state, hsn: "3923", ...extra } as Sale);
  const sales = [
    sale("S-101", "Shree Traders", parts.b2bA, { customerGstin: `${state}ABCDE9101F1Z5` }),
    sale("S-102", "Annapoorna Stores", parts.b2bB, { customerGstin: `${state}ABCDE9102F1Z3` }),
    sale("S-103", "Walk-in customers", b2cs),
    sale("CN-7", "Shree Traders", parts.note, { customerGstin: `${state}ABCDE9101F1Z5`, note: "C" }),
    sale("S-104", "Farm produce (exempt)", 0n, { taxablePaise: 12_500_00n, taxPaise: undefined, rate: "0", supply: "exempt", hsn: "0401" }),
    ...(parts.b2bInter ? [sale("S-105", "Kaveri Distributors", parts.b2bInter, { customerGstin: `${other}ABCDE9105F1Z1`, placeOfSupply: other })] : []),
    ...(b2cl ? [sale("S-106", "Online order, one buyer", parts.b2cl, { placeOfSupply: other })] : []),
  ].filter(s => s.taxablePaise > 0n);
  return { sales, purchases };
}
