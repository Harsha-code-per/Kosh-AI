import assert from "node:assert/strict";
import test from "node:test";
import { emptyTax, regionalLabel, rule86bMonths, splitTax, summarizeMonths, summarizePeriod, totalTax, validRate } from "./gst/ledger.ts";
import type { TaxAmounts, Transaction } from "./gst/ledger.ts";
import { formatMoney } from "./money.ts";

const wood = {
  id: "wood", date: "2026-01-01", kind: "purchase", party: "Wood supplier", description: "Wood",
  taxablePaise: 40000n, rate: "5", supplierState: "29", placeOfSupply: "29",
} satisfies Transaction;
const chair: Transaction = {
  ...wood, id: "chair", kind: "sale", party: "Y", description: "Chair", taxablePaise: 80000n,
};
const interstate = { ...chair, placeOfSupply: "33" };
const tax = (amounts: Partial<TaxAmounts>) => ({ ...emptyTax(), ...amounts });

test("the chair example collects ₹40, pays suppliers ₹20 and owes ₹20 in cash", () => {
  const summary = summarizePeriod([wood, chair]);
  assert.deepEqual(summary.outputTax, tax({ CGST: 2000n, SGST: 2000n }));
  assert.deepEqual(summary.inputCredit, tax({ CGST: 1000n, SGST: 1000n }));
  assert.deepEqual(summary.supplierTax, summary.inputCredit);
  assert.deepEqual(summary.cashPayable, tax({ CGST: 1000n, SGST: 1000n }));
  assert.deepEqual(summary.carriedCredit, emptyTax());
});

test("inter-state sales charge IGST only", () => {
  assert.deepEqual(summarizePeriod([interstate]).outputTax, tax({ IGST: 4000n }));
});

test("CGST credit and regional credit cannot pay each other's liabilities", () => {
  for (const [placeOfSupply, head] of [["29", "SGST"], ["04", "UTGST"]] as const) {
    const sale: Transaction = { ...chair, supplierState: placeOfSupply, placeOfSupply };
    assert.deepEqual(summarizePeriod([sale], { CGST: 4000n }).cashPayable, tax({ [head]: 2000n }));
    assert.deepEqual(summarizePeriod([sale], { [head]: 4000n }).cashPayable, tax({ CGST: 2000n }));
  }
});

test("IGST credit pays IGST first, then fills own-credit shortfalls before local credit is used", () => {
  const summary = summarizePeriod([chair, interstate], { IGST: 6000n, CGST: 2000n });
  assert.deepEqual(summary.steps, [
    { from: "IGST", to: "IGST", amount: 4000n },
    { from: "IGST", to: "SGST", amount: 2000n },
    { from: "CGST", to: "CGST", amount: 2000n },
  ]);
  assert.deepEqual(summary.cashPayable, emptyTax());
});

test("SGST pays its own liability and can pay IGST once CGST credit is exhausted", () => {
  const summary = summarizePeriod([chair, interstate], { CGST: 3000n, SGST: 6000n });
  assert.deepEqual(summary.steps, [
    { from: "CGST", to: "CGST", amount: 2000n },
    { from: "CGST", to: "IGST", amount: 1000n },
    { from: "SGST", to: "SGST", amount: 2000n },
    { from: "SGST", to: "IGST", amount: 3000n },
  ]);
  assert.deepEqual(summary.carriedCredit, tax({ SGST: 1000n }));
});

test("reverse charge stays payable in cash and eligible tax enters input credit", () => {
  const summary = summarizePeriod([{ ...wood, reverseCharge: true }, chair], { CGST: 1000n, SGST: 1000n });
  assert.deepEqual(summary.reverseChargeTax, tax({ CGST: 1000n, SGST: 1000n }));
  assert.deepEqual(summary.cashPayable, summary.reverseChargeTax);
  assert.deepEqual(summary.inputCredit, summary.reverseChargeTax);
  assert.deepEqual(summary.supplierTax, emptyTax());
});

test("blocked credit is excluded even when the purchase is under reverse charge", () => {
  for (const reverseCharge of [false, true]) {
    const summary = summarizePeriod([{ ...wood, blockedCredit: true, reverseCharge }]);
    assert.deepEqual(summary.blockedCredit, tax({ CGST: 1000n, SGST: 1000n }));
    assert.deepEqual(summary.inputCredit, emptyTax());
    assert.deepEqual(summary.cashPayable, reverseCharge ? summary.blockedCredit : emptyTax());
  }
});

test("tax rounds to whole paise and the regional head takes the odd paisa", () => {
  assert.deepEqual(splitTax({ ...chair, rate: "0.25", taxablePaise: 1000n }), tax({ CGST: 1n, SGST: 2n }));
  assert.deepEqual(splitTax({ ...chair, rate: "0.25", taxablePaise: 199n }), emptyTax());
  assert.deepEqual(splitTax({ ...chair, rate: "100", taxablePaise: 9007199254740993n }),
    tax({ CGST: 4503599627370496n, SGST: 4503599627370497n }));
  assert.equal(formatMoney(9007199254740993n), "₹9,00,71,99,25,47,409.93");
  assert.equal(validRate("100.01"), false);
  assert.equal(validRate("1e1"), false);
});

test("regional tax labels cover UTGST, SGST and Telangana's TGST", () => {
  for (const code of ["04", "26", "31", "35", "38", "97"]) {
    assert.equal(regionalLabel(code), "UTGST");
    assert.deepEqual(splitTax({ ...chair, supplierState: code, placeOfSupply: code }), tax({ CGST: 2000n, UTGST: 2000n }));
  }
  for (const code of ["07", "34", "01"]) assert.equal(regionalLabel(code), "SGST");
  assert.equal(regionalLabel("36"), "TGST");
  assert.deepEqual(splitTax({ ...chair, supplierState: "36", placeOfSupply: "36" }), tax({ CGST: 2000n, SGST: 2000n }));
});

test("unused opening credit and new credits carry forward by head", () => {
  const first = summarizePeriod([wood], { CGST: 250n, UTGST: 10n, IGST: 40n });
  assert.deepEqual(first.carriedCredit, tax({ CGST: 1250n, SGST: 1000n, UTGST: 10n, IGST: 40n }));
  const next = summarizePeriod([chair], first.carriedCredit);
  assert.deepEqual(next.cashPayable, tax({ CGST: 710n, SGST: 1000n }));
  assert.deepEqual(next.carriedCredit, tax({ UTGST: 10n }));
});

test("later credit does not pay earlier tax", () => {
  const { all, byMonth } = summarizeMonths([
    { month: "2026-03", transaction: { ...chair, date: "2026-03-01" } },
    { month: "2026-02", transaction: { ...wood, date: "" } },
    { month: "2026-01", transaction: chair },
  ], { CGST: 500n, UTGST: 10n });

  assert.deepEqual([...byMonth.keys()], ["2026-01", "2026-02", "2026-03"]);
  assert.deepEqual(byMonth.get("2026-01")?.cashPayable, tax({ CGST: 1500n, SGST: 2000n }));
  assert.deepEqual(byMonth.get("2026-02")?.openingCredit, tax({ UTGST: 10n }));
  assert.deepEqual(byMonth.get("2026-03")?.openingCredit, tax({ CGST: 1000n, SGST: 1000n, UTGST: 10n }));
  assert.deepEqual(byMonth.get("2026-03")?.cashPayable, tax({ CGST: 1000n, SGST: 1000n }));
  assert.deepEqual(all.openingCredit, tax({ CGST: 500n, UTGST: 10n }));
  assert.deepEqual(all.outputTax, tax({ CGST: 4000n, SGST: 4000n }));
  assert.deepEqual(all.inputCredit, tax({ CGST: 1000n, SGST: 1000n }));
  assert.deepEqual(all.cashPayable, tax({ CGST: 2500n, SGST: 3000n }));
  assert.deepEqual(all.carriedCredit, tax({ UTGST: 10n }));
});

test("rows without a month run last and excluded rows never enter the set-off", () => {
  const opening = tax({ UTGST: 10n });
  const { all, byMonth } = summarizeMonths([
    { month: "", transaction: { ...wood, date: "" } },
    { month: "2026-02", transaction: { ...wood, date: "2026-02-01" }, excluded: true },
    { month: "2026-01", transaction: chair },
  ], opening);

  assert.deepEqual([...byMonth.keys()], ["2026-01", "2026-02", ""]);
  assert.deepEqual(byMonth.get("2026-02")?.openingCredit, opening);
  assert.deepEqual(byMonth.get("2026-02")?.inputCredit, emptyTax());
  assert.deepEqual(byMonth.get("")?.openingCredit, opening);
  assert.deepEqual(all.cashPayable, tax({ CGST: 2000n, SGST: 2000n }));
  assert.deepEqual(all.carriedCredit, tax({ CGST: 1000n, SGST: 1000n, UTGST: 10n }));
  assert.deepEqual(summarizeMonths([], opening).all.carriedCredit, opening);
});

test("buyer-pays sales add no output tax and Rule 86B months are flagged above 50 lakh", () => {
  const sale = { id: "s", date: "2026-05-01", kind: "sale" as const, party: "p", description: "d", rate: "18",
    taxablePaise: 50_00_000_01n, supplierState: "29", placeOfSupply: "29" };
  assert.equal(totalTax(summarizePeriod([{ ...sale, buyerPays: true }]).outputTax), 0n);
  assert.deepEqual(rule86bMonths([sale]), ["2026-05"]);
  assert.deepEqual(rule86bMonths([{ ...sale, taxablePaise: 50_00_000_00n }]), []);
  assert.deepEqual(rule86bMonths([{ ...sale, buyerPays: true }]), []);
  assert.ok(splitTax({ ...sale, interstate: true }).IGST > 0n);
});
