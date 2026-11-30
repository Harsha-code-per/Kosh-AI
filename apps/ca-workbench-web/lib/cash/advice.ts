import { addDays, dayDifference } from "../compliance/dates.ts";
import { discount, SETTLEMENT_DAYS, type Bid } from "./discount.ts";
import { expectedReceipt, forecast, latePayables, type ForecastInput } from "./forecast.ts";

export function advice(input: ForecastInput, bufferPaise: bigint, bid: Bid, before = forecast(input)) {
  if (bufferPaise < 0n) throw new RangeError("Expected a non-negative cash buffer");
  const { start, receivables, openingPaise } = input;
  const arrival = addDays(start, SETTLEMENT_DAYS);
  const candidates = receivables.filter(row => row.date > arrival).map(row => ({
    id: row.id, label: row.label, due: row.date, expectedPaise: expectedReceipt(row),
    ...discount({ ...bid, facePaise: row.amountPaise, remainingDays: dayDifference(row.date, start), acceptDate: start }),
  })).filter(row => row.netPaise > 0n).sort((a, b) => {
    const difference = a.costPaise * b.netPaise - b.costPaise * a.netPaise;
    return difference === 0n ? a.due.localeCompare(b.due) || a.id.localeCompare(b.id) : difference < 0n ? -1 : 1;
  });
  const plan: typeof candidates = [];
  let after = before;
  // shortcut: greedy selection can miss a cheaper combination, use a constrained optimizer if exact pricing is needed.
  for (let i = 0; i < after.days.length; i++) {
    // Recheck each deficit after the chosen receipt replaces the original collection.
    while (after.days[i].closing < bufferPaise) {
      const index = candidates.findIndex(row => row.arrivalDate <= after.days[i].date &&
        (after.days[i].date < addDays(row.due, input.delayDays) || row.netPaise > row.expectedPaise));
      if (index < 0) break;
      const [candidate] = candidates.splice(index, 1);
      plan.push(candidate);
      after = forecast(input, plan);
    }
  }
  for (let i = plan.length - 1; i >= 0; i--) {
    const without = forecast(input, plan.filter((_, index) => index !== i));
    const target = after.minimumPaise < bufferPaise ? after.minimumPaise : bufferPaise;
    if (without.minimumPaise >= target) {
      plan.splice(i, 1);
      after = without;
    }
  }
  if (after.minimumPaise <= before.minimumPaise) {
    plan.length = 0;
    after = before;
  }
  return {
    plan, after, cashRaisedPaise: plan.reduce((sum, row) => sum + row.netPaise, 0n),
    costPaise: plan.reduce((sum, row) => sum + row.costPaise, 0n), newMinimumPaise: after.minimumPaise,
    remainingGapPaise: after.minimumPaise < bufferPaise ? bufferPaise - after.minimumPaise : 0n,
    lateBefore: latePayables(before, openingPaise), lateAfter: latePayables(after, openingPaise),
  };
}
