import test from "node:test";
import assert from "node:assert/strict";
import { clients } from "./mock.ts";
import { totalTax } from "./gst/ledger.ts";
import { clientRegisters, prepareGstr1, prepareGstr3b, prepareReturns, WORKED_EXAMPLE, type Purchase, type Sale } from "./gst/returns.ts";

const base = { kind: "sale" as const, date: "2026-10-10", party: "P", description: "d", rate: "18", supplierState: "29", placeOfSupply: "29", hsn: "3923" };
const sale = (id: string, taxable: number, extra: Partial<Sale> = {}) => ({ ...base, id, taxablePaise: BigInt(taxable * 100), ...extra }) as Sale;
const buy = (id: string, taxable: number, extra: Partial<Purchase> = {}): Purchase =>
  ({ ...base, kind: "purchase", id, taxablePaise: BigInt(taxable * 100), ...extra }) as Purchase;

test("the worked example: ₹2,700 on the sale − ₹1,800 credit from Cholan = ₹900 to pay, split CGST and SGST", () => {
  const { gstr1, gstr3b } = WORKED_EXAMPLE;
  assert.equal(totalTax(gstr3b.outward.tax), 2_700_00n);
  assert.equal(totalTax(gstr3b.credit), 1_800_00n);
  assert.deepEqual([gstr3b.cash.CGST, gstr3b.cash.SGST, gstr3b.cash.IGST], [450_00n, 450_00n, 0n]);
  assert.equal(gstr1.b2cs.get("29|18")?.taxablePaise, 15_000_00n);       // Harshavardhan has no GSTIN: B2C small
});

test("GSTR-1 puts each sale in its table", () => {
  const g = prepareGstr1([
    sale("b2b", 1000, { customerGstin: "29ABCDE9101F1Z5" }),
    sale("b2cl", 90_000, { placeOfSupply: "27" }),                          // interstate, unregistered, ₹1,06,200 with tax
    sale("b2cs-inter", 50_000, { placeOfSupply: "27" }),                    // interstate but ₹59,000: still B2C small
    sale("b2cs", 2000),
    sale("exempt", 500, { rate: "0", supply: "exempt" }), sale("nil", 300, { rate: "0", supply: "nil", placeOfSupply: "27", customerGstin: "27ABCDE9105F1Z1" }),
    sale("cn", 100, { customerGstin: "29ABCDE9101F1Z5", note: "C" }), sale("dn-b2c", 100, { note: "D" }),
  ]);
  assert.deepEqual([...g.b2b.keys()], ["29ABCDE9101F1Z5"]);
  assert.equal(g.b2b.get("29ABCDE9101F1Z5")!.count, 1);                   // the credit note is not an invoice
  assert.deepEqual(g.b2cl.map(s => s.id), ["b2cl"]);
  assert.equal(g.b2cs.get("27|18")!.taxablePaise, 50_000_00n);
  assert.equal(g.b2cs.get("29|18")!.taxablePaise, 2100_00n);              // the B2C debit note is netted in
  assert.equal(g.nil.intraUnreg.exempt, 500_00n);
  assert.equal(g.nil.interReg.nil, 300_00n);
  assert.deepEqual(g.cdnr.map(s => s.id), ["cn"]);
  assert.equal(g.hsn.get("B2B|3923|18")!.taxablePaise, 900_00n);          // invoice less credit note
});

test("GSTR-3B: IGST credit is used on IGST first, CGST and SGST never cross, and the rest is cash", () => {
  const r = prepareGstr3b(
    [sale("local", 10_000), sale("inter", 10_000, { placeOfSupply: "27", customerGstin: "27ABCDE9105F1Z1" }), sale("ex", 999, { rate: "0", supply: "exempt" })],
    [buy("igst-in", 5_000, { supplierState: "27" }), buy("local-in", 2_000), buy("blocked", 1_000, { blockedCredit: true })]);
  assert.deepEqual(r.steps[0], { from: "IGST", to: "IGST", amount: 900_00n });
  assert.ok(!r.steps.some(s => (s.from === "CGST" && s.to === "SGST") || (s.from === "SGST" && s.to === "CGST")));
  assert.equal(r.blocked.CGST, 90_00n);
  assert.equal(r.nilExemptPaise, 999_00n);
  assert.equal(totalTax(r.cash), 3_600_00n - 900_00n - 360_00n);
});

test("a credit note reduces output tax in 3B", () => {
  const r = prepareReturns([sale("s", 10_000), sale("cn", 1_000, { note: "C" })], []);
  assert.equal(totalTax(r.gstr3b.outward.tax), 1_620_00n);
  assert.equal(totalTax(r.gstr3b.cash), 1_620_00n);
});

test("every sample client: prepared 3B cash equals the net GST payable shown on its page", () => {
  for (const c of clients) {
    const { sales, purchases } = clientRegisters(c);
    const { gstr3b } = prepareReturns(sales, purchases);
    assert.equal(totalTax(gstr3b.cash), BigInt(c.netGstPayablePaise), c.id);
  }
});
