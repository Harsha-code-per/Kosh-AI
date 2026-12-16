import assert from "node:assert/strict";
import test from "node:test";
import { calculateImport, lutRefund, paidIgstRefund, parseRupees } from "./gst/trade.ts";

const example = { assessableValue: 10_000_000n, bcdRate: "10", igstRate: "18" };

test("import with default SWS and Bill of Entry credit", () => {
  assert.deepEqual(calculateImport(example), {
    bcd: 1_000_000n, sws: 100_000n, igst: 1_998_000n,
    customsTotal: 3_098_000n, credit: 1_998_000n, landedCost: 11_100_000n,
  });
});

test("blocked credit includes IGST in cost and other duty in the tax base", () => {
  const result = calculateImport({ ...example, creditNotAllowed: true, otherDuty: 100_000n });
  assert.equal(result.credit, 0n);
  assert.equal(result.igst, 2_016_000n);
  assert.equal(result.landedCost, 13_216_000n);
});

test("Rule 89(4) allocates credit and reaches the cap at full export turnover", () => {
  assert.equal(lutRefund(30_000n, 50_000n, 9000n), 5400n);
  assert.equal(lutRefund(50n, 50n, 9000n), 9000n);
  assert.equal(lutRefund(0n, 50n, 9000n), 0n);
  assert.throws(() => lutRefund(51n, 50n, 9000n), RangeError);
  assert.throws(() => lutRefund(0n, 0n, 9000n), RangeError);
});

test("paise rounding, three decimal rates and notified goods", () => {
  assert.equal(lutRefund(1n, 2n, 1n), 1n);
  assert.equal(paidIgstRefund(10_000n, "1.235", false), 124n);
  assert.equal(paidIgstRefund(10_000n, "1.234", false), 123n);
  assert.throws(() => paidIgstRefund(100n, "18", true), RangeError);
  assert.throws(() => calculateImport({ ...example, bcdRate: "1.0001" }), RangeError);
  assert.equal(parseRupees("9007199254740993.1"), 900719925474099310n);
  for (const value of ["", "-1", "1e3", "1.001", "1..2"]) assert.throws(() => parseRupees(value), RangeError);
});

test("the LUT refund never exceeds the credit ledger balance", () => {
  assert.equal(lutRefund(100n, 100n, 20_000n, 5_000n), 5_000n);
  assert.equal(lutRefund(100n, 100n, 20_000n, 50_000n), 20_000n);
  assert.throws(() => lutRefund(100n, 100n, 20_000n, -1n), RangeError);
});
