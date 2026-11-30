import assert from "node:assert/strict";
import test from "node:test";
import { defaults, emptyRow, readScenario } from "../app/cash/forecast/scenario.ts";
import { advice } from "./cash/advice.ts";
import { demoBufferPaise, demoForecast } from "./cash/demoData.ts";
import { defaultBid, discount } from "./cash/discount.ts";
import { forecast, latePayables, payableDate, type ForecastInput, type Payable } from "./cash/forecast.ts";
import { addDays } from "./compliance/dates.ts";

const start = "2026-01-01";
const movement = (id: string, amountPaise: bigint, day: number) => ({ id, label: id, amountPaise, date: addDays(start, day) });
const base: ForecastInput = { start, openingPaise: 0n, delayDays: 0, receivables: [], payables: [], fixed: [] };
const quote = { facePaise: 100_000_000n, remainingDays: 60, acceptDate: "2028-02-29" };
const noCharges = { annualRate: "0", feeRate: "0", flatFee: "0", gstRate: "0" };

test("discount uses a 365-day basis and half-up paise rounding", () => {
  assert.deepEqual(discount(quote), {
    discountPaise: 1_479_452n, feesPaise: 500_000n, taxPaise: 90_000n, costPaise: 2_069_452n,
    netPaise: 97_930_548n, effectiveRate: 1_286n, arrivalDate: "2028-03-01",
  });
  assert.equal(discount({ ...quote, facePaise: 100n }).discountPaise, 1n);
  assert.equal(discount({ ...quote, facePaise: 100n }).feesPaise, 1n);
  assert.equal(discount({ ...quote, feeRate: "0", flatFee: "0.50", gstRate: "1" }).taxPaise, 1n);
});

test("zero days, zero rate, flat fees, and nonpositive proceeds have defined results", () => {
  assert.equal(discount({ ...quote, remainingDays: 0 }).effectiveRate, null);
  assert.deepEqual(discount({ ...quote, annualRate: "0", feeRate: "0", flatFee: "100" }), {
    discountPaise: 0n, feesPaise: 10_000n, taxPaise: 1_800n, costPaise: 11_800n,
    netPaise: 99_988_200n, effectiveRate: 7n, arrivalDate: "2028-03-01",
  });
  assert.equal(discount({ ...quote, ...noCharges }).effectiveRate, 0n);
  const noCash = discount({ ...quote, facePaise: 0n, flatFee: "1" });
  assert.equal(noCash.netPaise, -118n);
  assert.equal(noCash.effectiveRate, null);
});

test("discount retains precision above the safe integer range and rejects malformed inputs", () => {
  const facePaise = 10n ** 35n;
  const result = discount({ ...quote, facePaise, remainingDays: 365, feeRate: "0" });
  assert.equal(result.discountPaise, facePaise * 9n / 100n);
  assert.equal(result.netPaise + result.costPaise, facePaise);
  for (const change of [{ annualRate: "101" }, { gstRate: "-1" }, { flatFee: "1.001" }, { feeRate: "x" },
    { facePaise: -1n }, { remainingDays: 1.5 }, { remainingDays: -1 }, { acceptDate: "2026-02-29" }]) {
    assert.throws(() => discount({ ...quote, ...change }));
  }
});

test("forecast places dated flows in thirteen weeks and measures the daily trough", () => {
  const input = {
    ...base, openingPaise: 40n, delayDays: 2,
    receivables: [{ ...movement("receipt", 201n, 2), probabilityBps: 5_000 }, movement("outside", 999n, 89)],
    payables: [movement("bill", 30n, -2)],
    fixed: [movement("wages", 40n, 1), movement("rent", 10n, 7)],
  };
  const result = forecast(input);
  assert.equal(result.weeks.length, 13);
  assert.deepEqual(result.weeks[0], {
    week: 1, start, end: "2026-01-07", opening: 40n, inflows: 101n,
    outflows: 70n, closing: 71n, minimum: -30n, minimumDate: "2026-01-02",
  });
  assert.equal(result.weeks[1].opening, 71n);
  assert.equal(result.weeks[12].closing, 61n);
  assert.equal(result.minimumPaise, -30n);
  assert.equal(result.minimumWeek, 1);
  assert.equal(result.shortfallWeek, 1);
  assert.equal(result.shortfallPaise, 30n);
  assert.deepEqual(forecast(input), result);
});

test("forecast can be empty and replaces a discounted receivable exactly once", () => {
  assert.equal(forecast(base).shortfallWeek, null);
  assert.equal(forecast(base).minimumPaise, 0n);
  assert.equal(forecast({ ...base, openingPaise: -1n }).shortfallPaise, 1n);
  const input = { ...base, receivables: [movement("r", 10n ** 32n, 8)] };
  assert.equal(forecast(input).weeks[1].inflows, 10n ** 32n);
  const advance = { id: "r", netPaise: 90n, arrivalDate: "2026-01-02" };
  const result = forecast(input, [advance]);
  assert.equal(result.weeks[0].inflows, 90n);
  assert.equal(result.weeks[1].inflows, 0n);
  assert.throws(() => forecast(input, [advance, advance]), /one advance/);
  assert.throws(() => forecast(base, [advance]), /match a receivable/);
  assert.throws(() => forecast({ ...base, delayDays: -2 }), /delay/);
  assert.throws(() => forecast({ ...base, receivables: [{ ...movement("r", 1n, 1), probabilityBps: 10_001 }] }), /probability/);
});

const eligible: Payable = {
  ...movement("supplier", 100n, 60),
  purchase: { size: "small", udyam: true, supplierType: "service", invoiceDate: start, agreement: { kind: "none" } },
};

test("supplier timing follows the MSME engine and shows late and unpaid bills", () => {
  assert.equal(payableDate(eligible, start), "2026-01-16");
  assert.equal(payableDate({ ...eligible, purchase: { ...eligible.purchase!, agreement: { kind: "written", creditDays: 90 } } }, start), "2026-02-15");
  assert.equal(payableDate({ ...eligible, purchase: { ...eligible.purchase!, supplierType: "trader" } }, start), null);
  const input = { ...base, payables: [eligible], receivables: [movement("r", 200n, 25)] };
  const before = forecast(input);
  assert.equal(before.weeks[2].outflows, 100n);
  assert.deepEqual(latePayables(before, 0n), [{ id: "supplier", label: "supplier", due: "2026-01-16", paid: "2026-01-26" }]);
  assert.equal(latePayables(forecast({ ...input, receivables: [] }), 0n)[0].paid, null);
  const suggested = advice(input, 0n, noCharges);
  assert.equal(suggested.lateBefore.length, 1);
  assert.deepEqual(suggested.lateAfter, []);
  assert.deepEqual(latePayables(before, 0n), suggested.lateBefore);
});

test("advice returns an empty plan when the buffer is already met", () => {
  const result = advice({ ...base, openingPaise: 100n, receivables: [movement("r", 500n, 10)] }, 100n, defaultBid);
  assert.deepEqual(result.plan, []);
  assert.equal(result.remainingGapPaise, 0n);
  assert.equal(result.newMinimumPaise, 100n);
});

test("advice picks the lower cost per rupee, then earliest due date at equal cost", () => {
  const input = {
    ...base, openingPaise: 10_000n, fixed: [movement("rent", 50_000n, 4)],
    receivables: [movement("later", 80_000n, 40), movement("earlier", 60_000n, 21)],
  };
  const suggested = advice(input, 5_000n, defaultBid);
  assert.deepEqual(suggested.plan.map(row => row.id), ["earlier"]);
  assert.equal(suggested.cashRaisedPaise, suggested.plan[0].netPaise);
  assert.equal(suggested.costPaise, suggested.plan[0].costPaise);
  assert.equal(suggested.newMinimumPaise, 10_000n);
  assert.equal(advice(input, 5_000n, noCharges).plan[0].id, "earlier");
});

test("advice can require several invoices and reports the residual when they are insufficient", () => {
  const input = {
    ...base, openingPaise: 10n, fixed: [movement("rent", 200n, 4)],
    receivables: [movement("a", 125n, 20), movement("b", 125n, 30)],
  };
  const suggested = advice(input, 10n, noCharges);
  assert.deepEqual(suggested.plan.map(row => row.id), ["a", "b"]);
  assert.equal(suggested.remainingGapPaise, 0n);
  const partial = advice({ ...input, receivables: [input.receivables[0]] }, 10n, noCharges);
  assert.equal(partial.newMinimumPaise, -65n);
  assert.equal(partial.remainingGapPaise, 75n);
  const tooLate = advice({ ...input, fixed: [movement("rent", 200n, 0)] }, 10n, noCharges);
  assert.equal(tooLate.remainingGapPaise, 200n);
  assert.deepEqual(tooLate.plan, []);
  assert.throws(() => advice(input, -1n, noCharges), /buffer/);
});

test("generated business and forecast drafts preserve the week five shortfall and a viable fix", () => {
  const saved = JSON.parse(JSON.stringify(defaults));
  const { input, buffer } = readScenario(saved);
  const baseline = forecast(input);
  const suggested = advice(input, buffer, saved.bid, baseline);
  assert.equal(input.receivables.length, 12);
  assert.equal(input.payables.length, 10);
  assert.equal(baseline.shortfallWeek, 5);
  assert.equal(baseline.minimumPaise, -8_500_000n);
  assert.deepEqual(baseline.weeks, forecast(demoForecast).weeks);
  assert.equal(buffer, demoBufferPaise);
  assert.equal(suggested.remainingGapPaise, 0n);
  assert.equal(suggested.plan.length, 1);
  assert.equal(suggested.lateBefore.length, 2);
  assert.equal(suggested.lateAfter.length, 0);
  const edited = readScenario({ ...saved, opening: "0", delay: 60, fixed: saved.fixed.map(() => "0"), payables: [],
    receivables: [{ ...emptyRow("added"), amount: "1.01" }] });
  assert.equal(forecast(edited.input).weeks[8].closing, 101n);
  assert.equal(forecast(edited.input).shortfallWeek, null);
  assert.throws(() => readScenario({ ...saved, fixed: [] }));
  assert.throws(() => readScenario({ ...saved, buffer: "-1" }));
  assert.throws(() => readScenario({ ...saved, delay: 61 }));
});
