import assert from "node:assert/strict";
import test from "node:test";
import { guides } from "./filing/guides.ts";
import type { Tri } from "./filing/types.ts";
import * as values from "./filing/values.ts";
import { FILING } from "./filingText.ts";

const sales = { turnoverDigitalPaise: 100000n, turnoverCashPaise: 50000n };
const fees = { professionReceiptsPaise: 24680000n };
const gst = {
  outputIgstPaise: 100n, itcIgstPaise: 200n,
  outputCgstPaise: 300n, itcCgstPaise: 100n,
  outputSgstPaise: 50n, itcSgstPaise: 60n,
};
const composition = { compositionTurnoverPaise: 12345n, compositionRatePercent: 1.5 };

test("44AD applies 6% and 8% then rounds the combined result half up", () => {
  assert.equal(values.presumptive44AD(sales)?.amountPaise, 10000n);
  const compute = (cash: bigint) => values.presumptive44AD({ turnoverDigitalPaise: 500n, turnoverCashPaise: cash });
  assert.equal(compute(249n)?.amountPaise, 0n);
  assert.equal(compute(250n)?.amountPaise, 100n);
});

test("missing inputs stay missing and explicit zero is valid", () => {
  for (const calculate of Object.values(values)) assert.equal(calculate({}), null);
  assert.equal(values.presumptive44AD({ turnoverDigitalPaise: 0n }), null);
  assert.equal(values.presumptive44AD({ turnoverCashPaise: 0n, turnoverDigitalPaise: 0n })?.copyText, "0");
  assert.equal(values.gstr3bTax({ outputIgstPaise: 10n }), null);
});

test("44ADA halves gross receipts and produces plain rupees", () => {
  assert.equal(values.presumptive44ADA(fees)?.copyText, "123400");
  assert.equal(values.presumptive44ADA({ professionReceiptsPaise: 10100n })?.amountPaise, 5100n);
});

test("gross income supports either activity or both without silently dropping incomplete sales", () => {
  const extra = { bankInterestPaise: 1200n, otherIncomePaise: 300n };
  assert.equal(values.grossTotalIncome({ ...sales, ...extra })?.copyText, "115");
  assert.equal(values.grossTotalIncome({ ...fees, ...extra })?.copyText, "123415");
  assert.equal(values.grossTotalIncome({ ...fees, ...sales, ...extra })?.copyText, "123515");
  assert.equal(values.grossTotalIncome({ ...fees, ...extra, turnoverCashPaise: 0n }), null);
  assert.equal(values.grossTotalIncome(sales), null);
});

test("3B shows output, eligible ITC and non-negative balances independently", () => {
  const heads = ["Igst", "Cgst", "Sgst"] as const;
  assert.deepEqual(heads.map(h => values.outputTax(gst, h)?.amountPaise), [100n, 300n, 50n]);
  assert.deepEqual(heads.map(h => values.eligibleCredit(gst, h)?.amountPaise), [200n, 100n, 60n]);
  assert.deepEqual(heads.map(h => values.gstr3bTax(gst, h)?.amountPaise), [0n, 200n, 0n]);
});

test("composition uses the entered rate with half-up paise rounding", () => {
  assert.equal(values.compositionTax(composition)?.copyText, "1.85");
  assert.equal(values.compositionTax({ ...composition, compositionTurnoverPaise: 100n })?.amountPaise, 2n);
  assert.equal(values.compositionTax({ ...composition, compositionRatePercent: 0 })?.copyText, "0");
  for (const rate of [-1, NaN, Infinity, 101]) {
    assert.equal(values.compositionTax({ ...composition, compositionRatePercent: rate }), null);
  }
});

function tri(text: Tri) {
  assert.equal(text.length, 3);
  for (const item of text) assert.ok(item.trim());
}

test("all values are deterministic, leave inputs intact and copy only digits and optional paise", () => {
  const input = Object.freeze({ ...sales, ...fees, ...gst, ...composition,
    taxableOutwardPaise: 1234567890123456789n, bankInterestPaise: 103n, otherIncomePaise: 0n });
  const before = { ...input };
  for (const calculate of Object.values(values)) {
    const result = calculate(input);
    assert.ok(result);
    tri(result.label);
    tri(result.basis);
    assert.match(result.copyText, /^\d+(?:\.\d{2})?$/);
    assert.deepEqual(calculate(input), result);
  }
  assert.equal(values.taxableOutward(input)?.copyText, "12345678901234567.89");
  assert.deepEqual(input, before);
});

test("six unique unverified guides use official roots and complete translated steps", () => {
  assert.deepEqual(guides.map(g => g.id).sort(), ["cmp08", "gstr1", "gstr3b", "gstr4", "itr1", "itr4"]);
  for (const g of guides) {
    assert.equal(g.verified, false);
    assert.equal(g.lastVerified, null);
    assert.ok(g.sourceNote.trim() && g.appliesTo.trim());
    assert.equal(g.portalUrl, g.portal === "gst" ? "https://www.gst.gov.in/" : "https://www.incometax.gov.in/");
    for (const video of g.videos) assert.equal(new URL(video.url).protocol, "https:");
    tri(g.title);
    tri(g.whoCanUse);
    assert.ok(g.prerequisites.length);
    g.prerequisites.forEach(tri);
    assert.ok(g.steps.length >= 6 && g.steps.length <= 12);
    for (const step of g.steps) {
      tri(step.portalPath);
      tri(step.explain);
      assert.ok(step.mistake);
      tri(step.mistake);
      assert.ok(step.fieldLabel.trim());
      if (step.value) assert.equal(typeof values[step.value], "function");
    }
  }
  for (const messages of Object.values(FILING)) {
    for (const message of Object.values(messages)) assert.ok(message.trim());
  }
});
