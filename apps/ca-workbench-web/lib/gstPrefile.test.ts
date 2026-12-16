import test from "node:test";
import assert from "node:assert/strict";
import { clients } from "./mock.ts";
import { creditAtRisk } from "./month.ts";
import { beforeYouFile, clientFigures, heldBack, type FilingFigures } from "./gst/prefile.ts";

const L = 1_00_000 * 100;      // ₹1 lakh in paise
const base = { gstr1TaxPaise: 100 * L, gstr3bTaxPaise: 100 * L, credit3bPaise: 50 * L, credit2bPaise: 50 * L, daysLate: 0, cashTaxPaise: 50 * L };
const level = (f: FilingFigures, id: string) => beforeYouFile(f).find(c => c.id === id)?.level;

test("DRC-01B needs a gap above ₹25 lakh AND above 20% of GSTR-1 tax; smaller gaps are still flagged", () => {
  assert.equal(level(base, "sales"), "ok");
  assert.equal(level({ ...base, gstr3bTaxPaise: 99 * L }, "sales"), "warn");                         // ₹1 lakh short
  assert.equal(level({ ...base, gstr3bTaxPaise: 74 * L }, "sales"), "notice");                       // ₹26 lakh and 26%
  assert.equal(level({ ...base, gstr1TaxPaise: 200 * L, gstr3bTaxPaise: 170 * L }, "sales"), "warn"); // ₹30 lakh but 15%
});

test("DRC-01C: 3B credit above 2B credit by more than ₹25 lakh and 20%", () => {
  assert.equal(level({ ...base, credit3bPaise: 51 * L }, "credit"), "warn");
  assert.equal(level({ ...base, credit3bPaise: 80 * L }, "credit"), "notice");                       // ₹30 lakh and 60%
  assert.equal(level({ ...base, credit3bPaise: 40 * L }, "credit"), "ok");                           // claiming less is not a notice
});

test("late filing: ₹50 a day (₹20 nil) plus 18% a year interest on cash tax", () => {
  const late = beforeYouFile({ ...base, daysLate: 10, cashTaxPaise: 3_65_000 * 100 }).find(c => c.id === "late")!;
  assert.equal(late.gapPaise, 500 * 100 + 1_800 * 100);
  const nil = beforeYouFile({ ...base, daysLate: 10, cashTaxPaise: 0 }).find(c => c.id === "late")!;
  assert.equal(nil.gapPaise, 200 * 100);
});

test("e-way bills above GSTR-1 sales and credit from cancelled suppliers are flagged only when data is present", () => {
  assert.equal(beforeYouFile(base).length, 2);
  assert.equal(level({ ...base, ewayValuePaise: 10 * L, gstr1ValuePaise: 8 * L }, "eway"), "warn");
  assert.equal(level({ ...base, cancelledSupplierCreditPaise: L }, "suppliers"), "notice");
});

test("for a sample client, the credit gap is exactly the credit at risk", () => {
  const c = clients.find(x => creditAtRisk(x) > 0)!;
  const credit = beforeYouFile(clientFigures(c)).find(x => x.id === "credit")!;
  assert.equal(credit.gapPaise, creditAtRisk(c));
  assert.equal(credit.level, "warn");
});

test("sending for approval holds back a return whose checks are not clear", () => {
  const risky = clients.find(x => creditAtRisk(x) > 0)!, clear = clients.find(x => creditAtRisk(x) === 0)!;
  assert.deepEqual(heldBack(clients, [risky.id, clear.id]).map(c => c.id), [risky.id]);
  assert.deepEqual(heldBack(clients, [clear.id]), []);
});
