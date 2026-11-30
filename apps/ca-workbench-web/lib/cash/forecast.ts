import { addDays, dateMs, dayDifference, financialYearEnd } from "../compliance/dates.ts";
import { msme43bh, type Purchase } from "../compliance/msme43bh.ts";
import { roundRatio } from "./discount.ts";

export const FORECAST_WEEKS = 13;
type Movement = { id: string; label: string; amountPaise: bigint; date: string };
export type Receivable = Movement & { probabilityBps?: number };
export type Payable = Movement & { purchase?: Omit<Purchase, "taxablePaise" | "paymentDate"> };
export type ForecastInput = {
  start: string; openingPaise: bigint; delayDays: number;
  receivables: readonly Receivable[]; payables: readonly Payable[]; fixed: readonly Movement[];
};
export type Advance = { id: string; netPaise: bigint; arrivalDate: string };

export function expectedReceipt(row: Receivable) {
  const probability = row.probabilityBps ?? 10_000;
  if (!Number.isInteger(probability) || probability < 0 || probability > 10_000 || row.amountPaise < 0n) {
    throw new RangeError("Invalid receivable amount or probability");
  }
  return roundRatio(row.amountPaise * BigInt(probability), 10_000n);
}

export function payableDate(payable: Payable, start: string) {
  return payable.purchase ? msme43bh({ ...payable.purchase, taxablePaise: 0 }, {
    asOf: start, financialYearEnd: financialYearEnd(start),
  }).dueDate : null;
}

export function forecast(input: ForecastInput, advances: readonly Advance[] = []) {
  const { start, openingPaise, delayDays, receivables, payables, fixed } = input;
  dateMs(start);
  if (!Number.isSafeInteger(delayDays) || delayDays < 0) throw new RangeError("Expected whole delay days");
  const days = Array.from({ length: FORECAST_WEEKS * 7 }, (_, i) => ({
    date: addDays(start, i), inflows: 0n, fixed: 0n, suppliers: [] as { bill: Payable; legal: string | null; due: string }[], closing: 0n,
  }));
  function bucket(date: string, amount: bigint) {
    if (amount < 0n) throw new RangeError("Expected non-negative cash movement");
    return days[Math.max(0, dayDifference(date, start))];
  }
  const byId = new Map(advances.map(advance => [advance.id, advance]));
  if (byId.size !== advances.length) throw new RangeError("Expected one advance per receivable");
  const receipts = new Set<string>();
  for (const row of receivables) {
    if (receipts.has(row.id)) throw new RangeError("Expected unique receivable IDs");
    receipts.add(row.id);
    const expected = expectedReceipt(row);
    const advance = byId.get(row.id);
    const amount = advance?.netPaise ?? expected;
    const day = bucket(advance?.arrivalDate ?? addDays(row.date, delayDays), amount);
    if (day) day.inflows += amount;
  }
  if (advances.some(advance => !receipts.has(advance.id))) throw new RangeError("Advance must match a receivable");
  for (const row of fixed) {
    const day = bucket(row.date, row.amountPaise);
    if (day) day.fixed += row.amountPaise;
  }
  for (const bill of payables) {
    const legal = payableDate(bill, start), due = legal ?? bill.date;
    bucket(due, bill.amountPaise)?.suppliers.push({ bill, legal, due });
  }

  let closing = openingPaise;
  const weeks = Array.from({ length: FORECAST_WEEKS }, (_, i) => {
    const slice = days.slice(i * 7, (i + 1) * 7);
    const opening = closing;
    let inflows = 0n, outflows = 0n, minimum = opening, minimumDate = slice[0].date;
    for (const day of slice) {
      const outgoing = day.fixed + day.suppliers.reduce((sum, row) => sum + row.bill.amountPaise, 0n);
      inflows += day.inflows;
      outflows += outgoing;
      closing += day.inflows - outgoing;
      day.closing = closing;
      if (closing < minimum) {
        minimum = closing;
        minimumDate = day.date;
      }
    }
    return { week: i + 1, start: slice[0].date, end: slice[6].date, opening, inflows, outflows, closing, minimum, minimumDate };
  });
  const minimum = weeks.reduce((lowest, week) => week.minimum < lowest.minimum ? week : lowest);
  return {
    weeks, days, minimumPaise: minimum.minimum, minimumWeek: minimum.week, minimumDate: minimum.minimumDate,
    shortfallWeek: weeks.find(week => week.minimum < 0n)?.week ?? null,
    shortfallPaise: minimum.minimum < 0n ? -minimum.minimum : 0n,
  };
}

export function latePayables({ days }: ReturnType<typeof forecast>, openingPaise: bigint) {
  let cash = openingPaise;
  const pending: (typeof days)[number]["suppliers"] = [];
  const late: { id: string; label: string; due: string; paid: string | null }[] = [];
  for (const day of days) {
    cash += day.inflows - day.fixed;
    pending.push(...[...day.suppliers].sort((a, b) => a.due.localeCompare(b.due)));
    while (pending.length && (pending[0].bill.amountPaise === 0n || cash >= pending[0].bill.amountPaise)) {
      const { bill, legal } = pending.shift()!;
      cash -= bill.amountPaise;
      if (legal && bill.amountPaise > 0n && day.date > legal) late.push({ id: bill.id, label: bill.label, due: legal, paid: day.date });
    }
  }
  for (const { bill, legal } of pending) {
    if (legal && bill.amountPaise > 0n && legal <= days.at(-1)!.date) {
      late.push({ id: bill.id, label: bill.label, due: legal, paid: null });
    }
  }
  return late;
}
