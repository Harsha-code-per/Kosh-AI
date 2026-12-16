export const taxHeads = ["CGST", "SGST", "UTGST", "IGST"] as const;
export type TaxHead = (typeof taxHeads)[number];
export type TaxAmounts = Record<TaxHead, bigint>;
type PurchaseFlags = { reverseCharge?: boolean; blockedCredit?: boolean };

export type Transaction = {
  id: string;
  date: string;
  party: string;
  description: string;
  taxablePaise: bigint;
  supplierState: string;
  placeOfSupply: string;
  interstate?: true;
} & ({ rate: string; taxPaise?: bigint } | { rate?: string; taxPaise: bigint })
  & ({ kind: "sale"; buyerPays?: true; note?: "C" | "D"; reverseCharge?: never; blockedCredit?: never } | ({ kind: "purchase"; note?: "C" | "D" } & PurchaseFlags));

export type SetOff = { from: TaxHead; to: TaxHead; amount: bigint };
export type TaxLabel = TaxHead | "TGST";

const utgstCodes = new Set(["04", "26", "31", "35", "38", "97"]);
const min = (a: bigint, b: bigint) => a < b ? a : b;
export const emptyTax = (): TaxAmounts => ({ CGST: 0n, SGST: 0n, UTGST: 0n, IGST: 0n });
export const totalTax = (amounts: TaxAmounts) => taxHeads.reduce((sum, head) => sum + amounts[head], 0n);

function parseRate(rate: string) {
  if (!/^\d{1,3}(?:\.\d+)?$/.test(rate)) return null;
  const [whole, fraction = ""] = rate.split(".");
  const scale = 10n ** BigInt(fraction.length);
  const numerator = BigInt(whole + fraction);
  const denominator = 100n * scale;
  return numerator <= denominator ? { numerator, denominator } : null;
}

export function validRate(rate: string) {
  return parseRate(rate) !== null;
}

export function regionalLabel(stateCode: string): TaxLabel {
  if (utgstCodes.has(stateCode)) return "UTGST";
  return stateCode === "36" ? "TGST" : "SGST";
}

export function isInterstate(transaction: Transaction) {
  return transaction.interstate === true || transaction.supplierState !== transaction.placeOfSupply;
}

export function splitTax(transaction: Transaction): TaxAmounts {
  let tax = transaction.taxPaise;
  if (transaction.taxablePaise < 0n || (tax !== undefined && tax < 0n)) throw new RangeError("Invalid GST amount");
  if (tax === undefined) {
    const rate = parseRate(transaction.rate ?? "");
    if (!rate) throw new RangeError("Invalid GST rate");
    tax = (transaction.taxablePaise * rate.numerator + rate.denominator / 2n) / rate.denominator;
  }
  if (!/^\d{2}$/.test(transaction.supplierState) || !/^\d{2}$/.test(transaction.placeOfSupply)) {
    throw new RangeError("GST state codes must have two digits");
  }
  const amounts = emptyTax();
  if (isInterstate(transaction)) {
    amounts.IGST = tax;
  } else {
    amounts.CGST = tax / 2n;
    const head = regionalLabel(transaction.supplierState) === "UTGST" ? "UTGST" : "SGST";
    amounts[head] = tax - amounts.CGST;
  }
  return amounts;
}

export function summarizePeriod(transactions: readonly Transaction[], opening: Partial<TaxAmounts> = {}) {
  const outputTax = emptyTax();
  const inputCredit = emptyTax();
  const supplierTax = emptyTax();
  const blockedCredit = emptyTax();
  const reverseChargeTax = emptyTax();
  const rows = transactions.map(transaction => {
    const tax = splitTax(transaction);
    for (const head of taxHeads) {
      if (transaction.kind === "sale") {
        // CGST Act s.9(3): on a reverse-charge supply the buyer owes the tax, not the seller.
        if (!transaction.buyerPays) outputTax[head] += transaction.note === "C" ? -tax[head] : tax[head];   // a credit note gives tax back
      } else if (transaction.note === "C") {
        // A supplier's credit note takes credit back (CGST Act s.34).
        supplierTax[head] -= tax[head];
        inputCredit[head] -= tax[head];
      } else {
        (transaction.reverseCharge ? reverseChargeTax : supplierTax)[head] += tax[head];
        (transaction.blockedCredit ? blockedCredit : inputCredit)[head] += tax[head];
      }
    }
    return { transaction, tax };
  });
  // shortcut: credit notes above a head's output tax are floored at zero here; the excess belongs to a later month.
  for (const head of taxHeads) if (outputTax[head] < 0n) outputTax[head] = 0n;
  const openingCredit = { ...emptyTax(), ...opening };
  const carriedCredit = { ...inputCredit };
  for (const head of taxHeads) {
    if (openingCredit[head] < 0n) throw new RangeError("Opening GST credit must be nonnegative");
    carriedCredit[head] += openingCredit[head];
  }
  const remaining = { ...outputTax };
  // Credit notes larger than the credit on hand have to be paid back.
  for (const head of taxHeads) {
    if (carriedCredit[head] < 0n) {
      remaining[head] -= carriedCredit[head];
      carriedCredit[head] = 0n;
    }
  }
  const steps: SetOff[] = [];

  function use(from: TaxHead, to: TaxHead, limit = remaining[to]) {
    const amount = min(carriedCredit[from], min(remaining[to], limit));
    if (amount <= 0n) return;
    carriedCredit[from] -= amount;
    remaining[to] -= amount;
    steps.push({ from, to, amount });
  }

  const localHeads = ["CGST", "SGST", "UTGST"] as const;
  use("IGST", "IGST");
  // Cover deficits first so IGST credit can pay liabilities that own-head credit cannot cover.
  for (const head of localHeads) use("IGST", head, remaining[head] - carriedCredit[head]);
  for (const head of localHeads) use("IGST", head);
  use("CGST", "CGST");
  use("CGST", "IGST");
  for (const head of ["SGST", "UTGST"] as const) {
    use(head, head);
    if (carriedCredit.CGST === 0n) use(head, "IGST");
  }

  // Eligible reverse-charge credit assumes the cash payment is made before set-off.
  const cashPayable = { ...remaining };
  for (const head of taxHeads) cashPayable[head] += reverseChargeTax[head];
  return { rows, outputTax, openingCredit, inputCredit, supplierTax, blockedCredit, reverseChargeTax, steps, cashPayable, carriedCredit };
}

type MonthlyRow = { month: string; transaction: Transaction; excluded?: boolean };

export function summarizeMonths(rows: readonly MonthlyRow[], opening: Partial<TaxAmounts> = {}) {
  const groups = new Map<string, Transaction[]>();
  for (const { month, transaction, excluded } of rows) {
    const group = groups.get(month) ?? [];
    if (!excluded) group.push(transaction);
    groups.set(month, group);
  }

  const months = [...groups.keys()].filter(Boolean).sort(); // Month keys are YYYY-MM.
  // Run undated rows as a final period so their credit cannot offset any dated month.
  if (groups.has("")) months.push("");

  const all = summarizePeriod([], opening);
  const byMonth = new Map<string, ReturnType<typeof summarizePeriod>>();
  const totals = ["outputTax", "inputCredit", "supplierTax", "blockedCredit", "reverseChargeTax", "cashPayable"] as const;
  for (const month of months) {
    const summary = summarizePeriod(groups.get(month) ?? [], all.carriedCredit);
    byMonth.set(month, summary);
    for (const field of totals) {
      for (const head of taxHeads) all[field][head] += summary[field][head];
    }
    for (const row of summary.rows) all.rows.push(row);
    for (const step of summary.steps) all.steps.push(step);
    all.carriedCredit = summary.carriedCredit;
  }
  return { byMonth, all };
}

// CGST Rule 86B: above this much taxable sales in a month, credit may cover at most 99% of output tax (exceptions apply).
const rule86bPaise = 50_00_000_00n;

export function rule86bMonths(transactions: readonly Transaction[]) {
  const sales = new Map<string, bigint>();
  for (const row of transactions) {
    if (row.kind !== "sale" || row.buyerPays || totalTax(splitTax(row)) === 0n) continue;
    const month = row.date.slice(0, 7);
    if (month) sales.set(month, (sales.get(month) ?? 0n) + row.taxablePaise);
  }
  return [...sales].filter(([, value]) => value > rule86bPaise).map(([month]) => month).sort();
}
