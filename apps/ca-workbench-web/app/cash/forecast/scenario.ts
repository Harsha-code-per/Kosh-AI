import { demoBufferPaise, demoForecast } from "../../../lib/cash/demoData.ts";
import { defaultBid, discount } from "../../../lib/cash/discount.ts";
import type { ForecastInput, Payable } from "../../../lib/cash/forecast.ts";
import { dateMs } from "../../../lib/compliance/dates.ts";
import { decimalPaise } from "../../../lib/money.ts";
import { paise } from "../../../lib/tallyFlow.ts";
import type { WorkspaceData } from "../../../lib/workspace.ts";
import { workspaceTabKeys } from "../../../lib/workspacePrefs.ts";

const { start } = demoForecast;
export const sessionKey = workspaceTabKeys.cash;
export const maxDelay = 60;

export type DraftRow = { id: string; label: string; amount: string; date: string; eligible: boolean; accepted: string; credit: string };
export const emptyRow = (id: string): DraftRow => ({ id, label: "", amount: "0", date: start, eligible: false, accepted: start, credit: "0" });

const toDraft = (row: ForecastInput["receivables"][number] & Pick<Payable, "purchase">): DraftRow => ({
  ...emptyRow(row.id), label: row.label, amount: decimalPaise(row.amountPaise), date: row.date,
  eligible: Boolean(row.purchase), accepted: row.purchase?.acceptanceDate ?? row.purchase?.invoiceDate ?? start,
  credit: String(row.purchase?.agreement.kind === "written" ? row.purchase.agreement.creditDays : 0),
});

export const defaults = {
  opening: decimalPaise(demoForecast.openingPaise), buffer: decimalPaise(demoBufferPaise), delay: demoForecast.delayDays,
  bid: defaultBid, receivables: demoForecast.receivables.map(toDraft), payables: demoForecast.payables.map(toDraft),
  fixed: demoForecast.fixed.map(row => decimalPaise(row.amountPaise)),
};
export type Draft = typeof defaults;
export type Scenario = { draft: Draft; applied: boolean };

export function parseScenario(data: WorkspaceData): Scenario | undefined {
  const { draft, applied } = data as Partial<Scenario>;
  if (!draft || typeof applied !== "boolean") return;
  try {
    readScenario(draft);
    if ([...draft.payables, ...draft.receivables].every(row => typeof row.eligible === "boolean" &&
      typeof row.accepted === "string" && typeof row.credit === "string")) return { draft, applied };
  } catch { return undefined; }
}

export function readScenario(draft: Draft) {
  function amount(value: string) {
    if (typeof value !== "string" || value.length > 30) throw new RangeError();
    return paise(value);
  }
  function row({ id, label, amount: value, date }: DraftRow) {
    if (typeof id !== "string" || !id || typeof label !== "string") throw new RangeError();
    dateMs(date);
    return { id, label: label.trim() || id, date, amountPaise: amount(value) };
  }
  function payable(draftRow: DraftRow): Payable {
    const movement = row(draftRow);
    if (typeof draftRow.eligible !== "boolean") throw new RangeError();
    if (!draftRow.eligible) return movement;
    const { accepted, credit } = draftRow;
    dateMs(accepted);
    if (typeof credit !== "string" || !/^\d{1,3}$/.test(credit)) throw new RangeError();
    return { ...movement, purchase: {
      invoiceDate: accepted, udyam: true, size: "micro", supplierType: "manufacturer",
      agreement: Number(credit) === 0 ? { kind: "none" } : { kind: "written", creditDays: Number(credit) },
    } };
  }

  if (!Number.isInteger(draft.delay) || draft.delay < 0 || draft.delay > maxDelay ||
      !Array.isArray(draft.fixed) || draft.fixed.length !== defaults.fixed.length ||
      !Array.isArray(draft.payables) || !Array.isArray(draft.receivables)) throw new RangeError();
  const ids = new Set([...draft.payables, ...draft.receivables].map(row => row.id));
  if (ids.size !== draft.payables.length + draft.receivables.length) throw new RangeError();
  for (const key of Object.keys(defaultBid) as (keyof typeof defaultBid)[]) amount(draft.bid[key]);
  discount({ ...draft.bid, facePaise: 0n, remainingDays: 0, acceptDate: start });
  const input: ForecastInput = {
    start, openingPaise: draft.opening.startsWith("-") ? -amount(draft.opening.slice(1)) : amount(draft.opening),
    delayDays: draft.delay, receivables: draft.receivables.map(row), payables: draft.payables.map(payable),
    fixed: demoForecast.fixed.map((row, i) => ({ ...row, amountPaise: amount(draft.fixed[i]) })),
  };
  return { input, buffer: amount(draft.buffer) };
}
