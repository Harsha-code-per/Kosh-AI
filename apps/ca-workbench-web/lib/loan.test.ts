import assert from "node:assert/strict";
import test from "node:test";
import { demoReadiness } from "./loan/demoData.ts";
import { normalise, readiness, type ReadinessInput } from "./loan/readiness.ts";
import { LOAN } from "./loanText.ts";

const perfect: ReadinessInput = {
  yearsInBusiness: 5, annualTurnoverPaise: 100_000_000n, gstRegistered: true, udyamRegistered: true,
  gstOnTimeMonths: 12, booksUpToDateMonths: 12, bankStatementMonths: 12, digitalReceiptPct: 100,
  shortfallWeeks: 0, overdueMsmeBills: 0, itrFiledYears: 3, repaymentHistory: "on_time",
};

test("a perfect input earns 100 points with no fixes", () => {
  const result = readiness(perfect);
  assert.equal(result.score, 100);
  assert.equal(result.band, "ready");
  assert.deepEqual(result.factors.map(({ max }) => max), [20, 15, 15, 15, 10, 10, 10, 5]);
  assert.equal(result.factors.reduce((sum, row) => sum + row.max, 0), 100);
  assert.ok(result.factors.every(row => row.points === row.max && row.status === "good"));
  assert.deepEqual(result.fixes, []);
});

test("empty and zero inputs score low", () => {
  const result = readiness({});
  assert.ok(result.score < 50);
  assert.equal(result.band, "notYet");
  assert.deepEqual(readiness(normalise()), result);
});

test("bands switch at exactly 50 and 75 points", () => {
  const at75 = { ...perfect, yearsInBusiness: 0, gstOnTimeMonths: 0 };
  const at50 = { ...perfect, booksUpToDateMonths: 0, gstOnTimeMonths: 0, shortfallWeeks: 13 };
  for (const [input, score, band] of [
    [at75, 75, "ready"], [{ ...at75, digitalReceiptPct: 99 }, 74, "almost"],
    [at50, 50, "almost"], [{ ...at50, digitalReceiptPct: 99 }, 49, "notYet"],
  ] as const) {
    const result = readiness(input);
    assert.equal(result.score, score);
    assert.equal(result.band, band);
  }
});

test("fixes rank missing points first and break ties by factor id", () => {
  const { score, factors, fixes } = readiness({});
  assert.deepEqual(fixes.map(row => row.factorId), ["books", "bankVisibility", "gst", "incomeTax", "trackRecord", "hygiene", "repayment"]);
  assert.equal(fixes.reduce((sum, row) => sum + row.recoverablePoints, 0), 100 - score);
  for (const row of factors) {
    assert.equal(fixes.find(fix => fix.factorId === row.id)?.recoverablePoints, row.points < row.max ? row.max - row.points : undefined);
  }
});

test("normalise clamps ranges and defaults malformed values without coercion", () => {
  assert.deepEqual(normalise({
    yearsInBusiness: 51, annualTurnoverPaise: -1n, gstRegistered: "true", udyamRegistered: true,
    gstOnTimeMonths: -2, booksUpToDateMonths: 13, bankStatementMonths: 3.9, digitalReceiptPct: NaN,
    shortfallWeeks: 14, overdueMsmeBills: Number.MAX_VALUE, itrFiledYears: 4, repaymentHistory: "unknown",
  }), {
    yearsInBusiness: 50, annualTurnoverPaise: 0n, gstRegistered: false, udyamRegistered: true,
    gstOnTimeMonths: 0, booksUpToDateMonths: 12, bankStatementMonths: 3, digitalReceiptPct: 0,
    shortfallWeeks: 13, overdueMsmeBills: Number.MAX_SAFE_INTEGER, itrFiledYears: 3, repaymentHistory: "none",
  });
  assert.deepEqual(normalise(null), normalise({ annualTurnoverPaise: 1, yearsInBusiness: Infinity, overdueMsmeBills: -1 }));
  assert.deepEqual(normalise({ get annualTurnoverPaise() { throw new Error("Unreadable amount"); } }), normalise());
  assert.equal(normalise({ annualTurnoverPaise: 10n ** 35n }).annualTurnoverPaise, 10n ** 35n);
});

test("every factor and fix has text in English, Hindi and Kannada", () => {
  for (const input of [{}, { gstRegistered: true, shortfallWeeks: 13 }]) {
    const { factors, fixes } = readiness(input);
    const keys = [...factors.map(row => row.id), ...fixes.map(row => row.actionKey)];
    for (const language of Object.values(LOAN)) {
      for (const key of keys) assert.ok(language[key]?.trim(), `Missing translation for ${key}`);
    }
  }
});

test("the demo is deterministic and turnover does not change the result", () => {
  const result = readiness(demoReadiness);
  assert.deepEqual(readiness({ ...demoReadiness }), result);
  assert.deepEqual(readiness({ ...demoReadiness, annualTurnoverPaise: 0n }), result);
  assert.equal(result.band, "almost");
});
