import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { Conversion, JournalItem } from "./booksApi.ts";
import { emptyTax, splitTax, summarizePeriod, totalTax } from "./gst/ledger.ts";
import { applyBooksState, fromImport, fromJournal, mergeSources } from "./gst/sources.ts";
import type { ImportInvoice } from "./importer/shared.ts";
import { decimalPaise } from "./money.ts";

const invoice: ImportInvoice = {
  gstin: "29ABCDE1234F1Z5", name: "Supplier", invNo: "A1", row: "1", pos: "", date: "2026-01-15",
  taxablePaise: 10000, taxPaise: 1801, cessPaise: 200,
};
const imports = (...purchases: ImportInvoice[]) => fromImport({ buyerGstin: "29AADCB2230M1ZP",
  sources: { purchases }, body: { return_period: "012026" } });
const item = (narration: string, lines: JournalItem["lines"], date = "2026-01-15"): JournalItem =>
  ({ date, source: "cash_book", narration, lines });
const sale = item("Sale", [
  { ledger: "Sales", side: "Cr", amount: "90.15" }, { ledger: "Service Income", side: "Cr", amount: "10.01" },
  { ledger: "Output GST", side: "Cr", amount: "18.03" }, { ledger: "Cash", side: "Dr", amount: "118.19" },
]);
const purchase = item("Purchase", [
  { ledger: "Purchases", side: "Dr", amount: "100" }, { ledger: "Input GST", side: "Dr", amount: "18.01" },
  { ledger: "Bank", side: "Cr", amount: "118.01" },
]);

test("imported bills use exact tax, supplied states and the buyer-state fallback", () => {
  const { rows, skipped } = imports(invoice, { ...invoice, invNo: "A2", pos: "27", itcAvailable: false, date: undefined });
  assert.equal(skipped, 0);
  assert.equal(rows[0].taxablePaise, 10000n);
  assert.equal(rows[0].taxPaise, 1801n);
  assert.deepEqual(splitTax({ ...rows[0], rate: "5" }), { ...emptyTax(), CGST: 900n, SGST: 901n });
  assert.deepEqual(splitTax(rows[1]), { ...emptyTax(), IGST: 1801n });
  assert.equal(rows[1].date, "");
  assert.equal(rows[1].month, "2026-01");
  const summary = summarizePeriod(rows);
  assert.equal(summary.blockedCredit.IGST, 1801n);
  assert.equal(summary.inputCredit.IGST, 0n);
});

test("imports skip invalid supplier or supply states and negative amounts", () => {
  const { rows, skipped } = imports({ ...invoice, gstin: "XXABCDE1234F1Z5" }, { ...invoice, pos: "00" },
    { ...invoice, taxablePaise: -1 }, { ...invoice, taxPaise: -1 }, { ...invoice, cessPaise: -1 },
    { ...invoice, taxPaise: 0 });
  assert.equal(rows.length, 0);
  assert.equal(skipped, 5);
});

test("the 2B match verdict decides blocked, waiting and reverse charge in the tracker", () => {
  const claims = ["ELIGIBLE", "DEFERRED", "BLOCKED_17_5", "TIME_LIMIT", "REVERSE_CHARGE"];
  const purchases = claims.map((_, index) => ({ ...invoice, invNo: `V${index}` }));
  const { rows } = fromImport({ buyerGstin: "29AADCB2230M1ZP", sources: { purchases }, body: { return_period: "012026" } },
    purchases.map((source, index) => ({ source, status: index === 1 || index === 4 ? "MISSING_2B" : "EXACT", claim: claims[index] })));
  assert.deepEqual(rows.map(row => [row.blockedCredit, row.awaiting2b, row.kind === "purchase" && row.reverseCharge]),
    [[false, undefined, undefined], [true, true, undefined], [true, undefined, undefined], [true, undefined, undefined], [false, undefined, true]]);
});

test("a debit note adds credit like a bill, and a register credit note is never counted as a purchase", () => {
  const { rows, skipped } = imports(invoice, { ...invoice, kind: "C" }, { ...invoice, kind: "D" });
  assert.equal(rows.length, 2);
  assert.equal(skipped, 0);
  assert.equal(totalTax(summarizePeriod(rows).inputCredit), 3602n);
});

test("2B credit notes reduce credit, register-only ones do not, and a shortfall is paid in cash", () => {
  const note: ImportInvoice = { ...invoice, invNo: "C1", kind: "C", taxPaise: 3000 };
  const { rows } = fromImport({ buyerGstin: "29AADCB2230M1ZP", body: { return_period: "012026" },
    sources: { purchases: [invoice, { ...note, invNo: "ONLY-BOOKS" }], gstr2b: [invoice, note, { ...note, invNo: "C2", itcAvailable: false }] } },
    [{ source: invoice, status: "EXACT" }]);
  assert.deepEqual(rows.map(row => [row.description, row.note]), [["A1", undefined], ["C1", "C"]]);
  const summary = summarizePeriod(rows);
  assert.equal(totalTax(summary.inputCredit), 1801n - 3000n);
  assert.equal(totalTax(summary.cashPayable), 1199n);
  assert.equal(totalTax(summary.carriedCredit), 0n);
});

test("Books take taxable amounts from the GST posting side and ignore set-off, cash payments and refunds", () => {
  const setOff = item("Set off input tax credit against output GST", [
    { ledger: "Output GST", side: "Dr", amount: "18.01" }, { ledger: "Input GST", side: "Cr", amount: "18.01" },
  ]);
  const payment = item("GST paid", [
    { ledger: "Output GST", side: "Dr", amount: "0.02" }, { ledger: "Bank", side: "Cr", amount: "0.02" },
  ]);
  const refund = item("GST refund", [
    { ledger: "Input GST", side: "Cr", amount: "1.50" }, { ledger: "Bank", side: "Dr", amount: "1.50" },
  ]);
  const salesReturn = item("sales returns", [
    { ledger: "Sales Returns", side: "Dr", amount: "10" }, { ledger: "Debtors", side: "Cr", amount: "10" },
  ]);
  const { rows, skipped, returns } = fromJournal([sale, purchase, setOff, payment, refund, salesReturn], "29");
  assert.deepEqual(rows.map(row => [row.kind, row.taxablePaise, row.taxPaise]), [
    ["sale", 10016n, 1803n], ["purchase", 10000n, 1801n],
  ]);
  assert.equal(rows[0].stateAssumed, true);
  assert.equal(rows[0].supplierState, "29");
  assert.equal(rows[0].placeOfSupply, "29");
  assert.equal(skipped, 0);
  assert.equal(returns, 1);
  assert.deepEqual(splitTax(applyBooksState(rows[0], true)), { ...emptyTax(), IGST: 1803n });
  assert.deepEqual(splitTax(applyBooksState(rows[0], false)), { ...emptyTax(), CGST: 901n, SGST: 902n });
  assert.equal(fromJournal([purchase, sale], "27").rows[1].id, rows[0].id);
});

test("matching imported bills replace only one Books purchase each and prefer known date matches", () => {
  const { rows: imported } = imports({ ...invoice, pos: "27" });
  const otherDate = { ...purchase, date: "2026-01-16" };
  const unknownDate = { ...purchase, date: "" };
  const { rows: books } = fromJournal([unknownDate, purchase, purchase, otherDate, sale], "29");
  const merged = mergeSources(imported, books);
  assert.equal(merged.duplicates, 1);
  assert.deepEqual(merged.rows, [imported[0], books[0], books[2], books[3], books[4]]);
  assert.equal(merged.rows[0].placeOfSupply, "27");
  assert.equal(mergeSources(imported, [books[3]]).duplicates, 0);
  assert.equal(mergeSources(imported, [books[0]]).duplicates, 1);
  assert.equal(mergeSources(imports({ ...invoice, date: undefined }).rows, [books[3]]).duplicates, 1);
  assert.equal(mergeSources(imports({ ...invoice, taxPaise: 1800 }).rows, books).duplicates, 0);
});

test("the GST trader's converted report reconciles with the pulled journal totals", () => {
  const report: Conversion = JSON.parse(readFileSync(new URL("./fixtures/books_gst_trader_full_year.json", import.meta.url), "utf8"));
  const { rows, skipped } = fromJournal(report.journal, "29");
  const summary = summarizePeriod(rows);
  assert.equal(skipped, 0);
  assert.equal(decimalPaise(totalTax(summary.outputTax)), report.statements.gst.output_tax_collected);
  assert.equal(decimalPaise(totalTax(summary.inputCredit)), report.statements.gst.input_tax_credit);
});

test("bill credit counts only when the GSTR-2B match is exact or near", () => {
  const purchases = [invoice, { ...invoice, invNo: "A2" }, { ...invoice, invNo: "A3" }];
  const { rows } = fromImport({ buyerGstin: "29AADCB2230M1ZP", body: { return_period: "012026" },
    sources: { purchases, gstr2b: [{ ...invoice, invNo: "A-2", itcAvailable: false }] } }, [
    { source: purchases[0], status: "EXACT" },
    { source: purchases[1], status: "FUZZY", matched: { invoiceNumber: "A-2" } },
    { source: purchases[2], status: "MISSING_2B" },
  ]);
  assert.deepEqual(rows.map(row => [row.blockedCredit, row.awaiting2b]), [[false, undefined], [true, undefined], [true, true]]);
  assert.equal(totalTax(summarizePeriod(rows).inputCredit), 1801n);
});
