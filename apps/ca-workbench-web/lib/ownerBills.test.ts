import assert from "node:assert/strict";
import test from "node:test";
import { billSummary, billTotals, type OwnerBill } from "./ownerBills.ts";

const bill = (over: Partial<OwnerBill>): OwnerBill => ({ supplier_name: "A", taxable_value: "100.00", cgst_amt: "9.00", sgst_amt: "9.00",
  igst_amt: "0.00", itc_eligibility: "ELIGIBLE", gstr2b_match_status: "EXACT", review_flags: [], ...over });

test("the owner's GST is split into credit back, on hold, waiting for 2B, lost and with the CA", () => {
  const bills = [bill({}), bill({ supplier_name: "Late Co", gstr2b_match_status: "MISSING_2B" }), bill({ gstr2b_match_status: null }),
    bill({ itc_eligibility: "BLOCKED_17_5", review_flags: ["ITC_BLOCKED_17_5"] }), bill({ itc_eligibility: null, review_flags: ["NEEDS_REVIEW"], cgst_amt: "0", sgst_amt: "0" })];
  const t = billTotals(bills);
  assert.deepEqual([t.count, t.gst, t.ready, t.held, t.unchecked, t.lost, t.toCheck], [5, 7200, 1800, 1800, 1800, 1800, 1]);
  assert.deepEqual(t.heldSuppliers, ["Late Co"]);
  const en = billSummary(bills, "en");
  assert.equal(en.length, 6);
  assert.match(en[2], /until Late Co file/);
  for (const lang of ["hi", "kn"] as const) assert.equal(billSummary(bills, lang).length, 6);
});

test("facts that are zero are left out", () => {
  assert.deepEqual(billSummary([bill({})], "en").length, 2);
});
