import test from "node:test";
import assert from "node:assert/strict";
import { clients, type Invoice } from "./mock.ts";
import { aggregateVendors, vendorReminder } from "./vendors.ts";
import { VENDOR_TEXT } from "./vendorText.ts";

const invoice = (id: string, vendorGstin: string, status: Invoice["status"], taxablePaise: number, taxPaise: number): Invoice => ({
  ...clients[0].invoices[0], id, vendorGstin, status, register: { invoiceNumber: id, taxablePaise, taxPaise },
});

test("vendor risk groups by GSTIN, uses register tax, and links only at-risk invoices", () => {
  const vendors = aggregateVendors([
    { ...clients[0], invoices: [invoice("E1", "A", "EXACT", 70, 14), invoice("M1", "A", "MISMATCH", 20, 4), invoice("E2", "B", "EXACT", 50, 10)] },
    { ...clients[1], invoices: [invoice("M2", "A", "MISSING_2B", 10, 2), invoice("F1", "C", "FUZZY", 20, 4)] },
  ]);
  const [vendor, reliable, fuzzy] = vendors;
  assert.equal(vendor.gstin, "A");
  assert.deepEqual([vendor.invoiceCount, vendor.taxablePaise, vendor.taxPaise, vendor.atRiskPaise], [3, 100, 20, 6]);
  assert.deepEqual(vendor.counts, { EXACT: 1, FUZZY: 0, MISMATCH: 1, MISSING_2B: 1 });
  assert.deepEqual(vendor.affectedClients.map(c => [c.id, ...c.invoices.map(i => i.id)]), [[clients[0].id, "M1"], [clients[1].id, "M2"]]);
  assert.equal(vendor.score, 68);
  assert.equal(vendor.tier, "Watch");
  assert.deepEqual([reliable.score, reliable.tier, fuzzy.score, fuzzy.tier, fuzzy.atRiskPaise], [100, "Reliable", 0, "High risk", 0]);
  for (const lang of ["en", "hi", "kn"] as const) {
    const text = vendorReminder(vendor, lang);
    assert.ok(text.startsWith(VENDOR_TEXT[lang].greeting));
    assert.ok(text.includes("M1") && text.includes("M2") && !text.includes("E1"));
  }
});

test("score tiers include their boundaries, and zero taxable value uses counts", () => {
  const vendors = aggregateVendors([{ ...clients[0], invoices: [
    invoice("1", "A", "EXACT", 85, 0), invoice("2", "A", "FUZZY", 15, 0),
    invoice("3", "B", "EXACT", 60, 0), invoice("4", "B", "MISMATCH", 40, 0),
    invoice("5", "C", "MISSING_2B", 0, 0),
  ] }]);
  assert.deepEqual(vendors.map(v => [v.score, v.tier]), [[85, "Reliable"], [60, "Watch"], [0, "High risk"]]);
  assert.deepEqual(aggregateVendors([]), []);
});
