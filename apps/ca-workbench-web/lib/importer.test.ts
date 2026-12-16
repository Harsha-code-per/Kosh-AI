import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { encodeCsv } from "./importer/exportCsv.ts";
import { parseGstr2b } from "./importer/gstr2b.ts";
import { buildReconPlan, carriedBills } from "./importer/plan.ts";
import { parsePurchaseCsv } from "./importer/purchaseCsv.ts";
import { mapReconResponse, type ReconResponse } from "./importer/results.ts";
import { amountPaise, MAX_INVOICES } from "./importer/shared.ts";
import { samples } from "./importer/samples.ts";
import { validGstin } from "./notices/extract.ts";
import { vendorReminder } from "./vendors.ts";

const fixture = (path: string) => readFileSync(new URL(`../public${path}`, import.meta.url), "utf8");
const gstr = parseGstr2b(fixture(samples.gstr2b));
const purchases = parsePurchaseCsv(fixture(samples.purchases));
const gstin = purchases.invoices[0].gstin;
const basic = { inum: "S-01", dt: "1/11/2026", txval: "1,234.56", igst: "102.08", cess: 1.23, pos: "7", itcavl: "N" };
const b2b = [{ ctin: gstin.toLowerCase(), trdnm: "Sample Supplier", inv: [basic] }];
const utf16Text = (text: string) => Buffer.from(text, "utf16le").toString("utf16le");

test("GSTR-2B recognizes four detail wrappers, metadata, BOM and decoded UTF-16", () => {
  const variants = [{ data: { docdata: { b2b } } }, { data: { b2b } }, { docdata: { b2b } }, { b2b }];
  for (const wrapper of variants) {
    const result = parseGstr2b(utf16Text("\uFEFF" + JSON.stringify({ ...wrapper, rtnprd: 112026, gstin: gstr.buyerGstin })));
    assert.equal(result.error, undefined);
    assert.equal(result.period, "112026");
    assert.equal(result.buyerGstin, gstr.buyerGstin);
    assert.deepEqual(result.invoices[0], { row: "b2b[1].inv[1]", gstin, name: "Sample Supplier", invNo: "S-01", date: "2026-11-01",
      taxablePaise: 123456, taxPaise: 10208, cessPaise: 123, pos: "07", itcAvailable: false,
      heads: { igst: 10208, cgst: 0, sgst: 0 }, invType: undefined });
  }
});

test("GSTR-2B sums direct and nested items, prefers invoice totals and counts unsupported sections", () => {
  const result = parseGstr2b(JSON.stringify({
    data: { rtnprd: "112026", docdata: { b2b: [{ ctin: gstin, inv: [
      { inum: "I-1", itms: [{ itm_det: { txval: "0.10", cgst: "0.02", cess: "0.01" } }, { txval: "0.20", sgst: "0.03" }] },
      { inum: "I-2", txval: "50.01", igst: "1.25", items: [{ txval: "3.50", igst: "7", cess: "3" }] },
    ] }], cdnr: [{ nt: [{}, {}] }], b2ba: [{ inv: [{}] }], impg: [{}], isd: [] } },
  }));
  assert.deepEqual(result.ignored, { impg: 1 });
  assert.deepEqual(result.issues.map(issue => [issue.row, issue.code]), [["b2ba[1].inv[1]", "record"], ["cdnr[1].nt[1]", "record"], ["cdnr[1].nt[2]", "record"]]);
  assert.deepEqual(result.invoices.map(i => [i.taxablePaise, i.taxPaise, i.cessPaise]), [[30, 5, 1], [5001, 125, 300]]);
});

test("GSTR-2B distinguishes empty, malformed and summary-only JSON and keeps valid records", () => {
  assert.equal(parseGstr2b(" \uFEFF").error, "emptyFile");
  assert.equal(parseGstr2b("{").error, "badJson");
  assert.equal(parseGstr2b('{"data":{"docsumm":{"b2b":[]}}}').error, "detailRequired");
  assert.equal(parseGstr2b('{"b2b":[]}').error, undefined);
  const result = parseGstr2b(JSON.stringify({ b2b: [null, { ctin: "invalid", inv: [basic] }, {
    ctin: gstin, inv: [basic, null, { ...basic, dt: "31-11-2026" }, { ...basic, txval: true }, { ...basic, igst: -2 }],
  }] }));
  assert.equal(result.invoices.length, 2);
  assert.equal(result.skipped, 5);
  assert.deepEqual(result.issues.map(issue => issue.code), ["record", "gstin", "invoice", "amount", "date", "amount", "amount"]);
  assert.equal(result.issues.at(-1)?.row, "b2b[3].inv[5]");
});

test("money parses Indian grouping, currency markers and accounting signs as integer paise", () => {
  assert.equal(amountPaise("₹ 1,23,456.07 Dr"), 12345607);
  assert.equal(amountPaise("(₹1,200.15)"), -120015);
  assert.equal(amountPaise("0.03 Cr"), -3);
  assert.equal(amountPaise(-0.99), -99);
  for (const bad of ["1,2,34", "1.234", "-10 Dr", "₹1Rs", "", "90071992547409.93", "NaN", true]) {
    assert.equal(amountPaise(bad), undefined);
  }
});

test("CSV detects four delimiters, aliases and BOM; decodes quoted multiline fields and counts skipped rows", () => {
  for (const delimiter of [",", "\t", ";", "|"]) {
    const csv = utf16Text("\uFEFF" + [
      "Synthetic purchase register",
      ["GSTIN/UIN", "Supplier Invoice No.", "Bill Date", "Party Name", "Basic Amount", "SGST/UTGST", "CGST", "Place of Supply"].join(delimiter),
      [gstin.toLowerCase(), '"B,1"', "1/11/2026", '"Sample ""A""\r\nWorks"', '"₹1,23,456.07 Dr"', "0.02", "0.10", "7 - Delhi"].join(delimiter),
      "",
      "Grand Total",
    ].join("\r\n"));
    const result = parsePurchaseCsv(csv);
    assert.equal(result.error, undefined);
    assert.equal(result.needsMapping, undefined);
    assert.equal(result.invoices.length, 1);
    assert.equal(result.skipped, 2);
    assert.deepEqual(result.invoices[0], { gstin, invNo: "B,1", name: 'Sample "A"\r\nWorks', date: "2026-11-01",
      taxablePaise: 12345607, taxPaise: 12, row: "3", pos: "07", heads: { igst: 0, cgst: 10, sgst: 2 } });
  }
});

test("CSV supports explicit mapping and total tax takes precedence over components", () => {
  const { needsMapping } = parsePurchaseCsv(`Who;Ref;Base;Levy;IGST\n${gstin};B1;14.03;2.02;99`);
  assert.deepEqual(needsMapping?.headers, ["Who", "Ref", "Base", "Levy", "IGST"]);
  assert.deepEqual(needsMapping?.suggested, { igst: 4 });
  assert.equal(needsMapping?.applyMapping({}).error, "badMapping");
  assert.equal(needsMapping?.applyMapping({ supplierGstin: 0, invoice: 0, taxable: 2, totalTax: 3 }).error, "badMapping");
  assert.equal(needsMapping?.applyMapping({ supplierGstin: 0, invoice: 1, taxable: 2, totalTax: 9 }).error, "badMapping");
  const result = needsMapping?.applyMapping({ supplierGstin: 0, invoice: 1, taxable: 2, totalTax: 3, igst: 4 });
  assert.equal(result?.invoices[0].taxPaise, 202);
  assert.equal(result?.invoices[0].heads, undefined);      // IGST 99 does not add up to 2.02, so the split is not trusted
  const unrecognized = parsePurchaseCsv(`A;B;C;D\n${gstin};B1;1,23,456.07;2.02`).needsMapping;
  assert.deepEqual(unrecognized?.headers, ["A", "B", "C", "D"]);
  assert.equal(unrecognized?.applyMapping({ supplierGstin: 0, invoice: 1, taxable: 2, totalTax: 3 }).invoices[0].taxablePaise, 12345607);
});

test("CSV collects physical line issues and retains date and zero-tax warnings", () => {
  const input = [
    "Party GSTIN,Bill No,Taxable Value,Total Tax,Date",
    `${gstin},B1,1.11,0,2026-10-31`,
    `${gstin},B1,2.22,0.01,2026-11-02`,
    `invalid,B2,10,0.01,2026-11-02`,
    `${gstin},,10,0.01,2026-11-02`,
    `${gstin},B4,0,0.01,2026-11-02`,
    `${gstin},B5,10,2Cr,2026-11-02`,
    `${gstin},B6,10,0.01,29-02-2026`,
    `${gstin},B7,10`,
  ].join("\n");
  const result = parsePurchaseCsv(input, "112026");
  assert.deepEqual(result.invoices.map(i => i.invNo), ["B1", "B6"]);
  assert.equal(result.skipped, 6);
  assert.deepEqual(result.issues.map(({ row, code }) => [row, code]), [
    ["2", "zeroTax"], ["2", "outside"], ["3", "duplicate"], ["4", "gstin"], ["5", "invoice"],
    ["6", "amount"], ["7", "amount"], ["8", "date"], ["9", "columns"],
  ]);
  assert.equal(parsePurchaseCsv(" ").error, "emptyFile");
  assert.equal(parsePurchaseCsv("\u0000").error, "badCsv");
  assert.equal(parsePurchaseCsv(input + '\n"unclosed').error, "badCsv");
  assert.equal(parsePurchaseCsv(input + "\n\uFFFD").error, "badCsv");
});

test("both formats accept exactly 5,000 candidate invoices and block oversize files even with bad rows", () => {
  const csv = (n: number) => ["GSTIN,Invoice No,Value,IGST", ...Array.from({ length: n }, (_, i) => `bad,I${i},100,18`)].join("\n");
  const json = (n: number) => JSON.stringify({ b2b: [{ ctin: gstin, inv: Array.from({ length: n }, () => basic) }] });
  assert.equal(parsePurchaseCsv(csv(MAX_INVOICES)).error, undefined);
  assert.equal(parsePurchaseCsv(csv(MAX_INVOICES + 1)).error, "rowLimit");
  assert.equal(parseGstr2b(json(MAX_INVOICES)).invoices.length, MAX_INVOICES);
  assert.equal(parseGstr2b(json(MAX_INVOICES + 1)).error, "rowLimit");
});

test("sample plan contains only Decimal invoice fields and reports exclusions and metadata conflicts", () => {
  const plan = buildReconPlan(gstr, purchases, "112026", { buyerGstin: ` ${gstr.buyerGstin?.toLowerCase()} ` });
  assert.equal(plan.error, undefined);
  assert.ok(validGstin(plan.buyerGstin));
  assert.ok([...purchases.invoices, ...gstr.invoices].every(i => validGstin(i.gstin)));
  assert.equal(plan.body.return_period, "112026");
  assert.deepEqual(plan.body.purchases[0], { gstin, inv_no: "SYN-001", taxable: "1100.00", tax: "198.00", pos: "27" });
  assert.deepEqual(plan.quality.counts, { purchases: 40, gstr2b: 40 });
  assert.deepEqual(plan.quality.ignored, {});
  assert.deepEqual(plan.quality.warnings, { itcUnavailable: 1, outsidePeriod: 0 });
  assert.equal(buildReconPlan(gstr, purchases, "112026", { buyerGstin: gstin }).error, "buyerMismatch");
  assert.equal(buildReconPlan(gstr, purchases, "2026-11").error, "invalidPeriod");
  const wrongPeriod = buildReconPlan(gstr, purchases, "102026");
  assert.equal(wrongPeriod.error, "periodMismatch");
  assert.equal(wrongPeriod.quality.warnings.outsidePeriod, 40);
  assert.equal(buildReconPlan({ ...gstr, invoices: [], skipped: 1 }, purchases, "112026").error, "noGstr2b");
});

test("fixed sample response maps by supplier and invoice, with engine counts, chase groups and legacy fallback", () => {
  const plan = buildReconPlan(gstr, purchases, "112026");
  const byNo = new Map(plan.body.gstr2b.map(item => [item.inv_no, item]));
  const response: ReconResponse = {
    rows: plan.body.purchases.map<ReconResponse["rows"][number]>((item, i) => ({
      gstin: item.gstin, inv_no: item.inv_no,
      status: i === 0 ? "FUZZY" : i < 3 ? "MISMATCH" : i >= 36 ? "MISSING_2B" : "EXACT",
      matched: byNo.get(i === 0 ? "SYN-001X" : item.inv_no) ?? null, reason: i === 1 ? "Tax differs" : undefined,
      itc_ineligible: item.inv_no === "SYN-004" ? true : undefined,
      supplier_reply: item.inv_no === "SYN-037" ? { answer: "FILED", by: null } : undefined,
    })).reverse(),
    eligible_itc: "17766.00", deferred_itc: 3942, ineligible_itc: "252.00",
    unmatched_2b: ["ONLY-1", "ONLY-2", "ONLY-3"].map(invNo => byNo.get(invNo)!),
    counts: { purchases: 40, gstr2b: 39, exact: 33, fuzzy: 1, mismatch: 2, missing_2b: 4, unmatched_2b: 3 },
  };
  const result = mapReconResponse(response, plan);
  assert.deepEqual(result.counts, { EXACT: 33, FUZZY: 1, MISMATCH: 2, MISSING_2B: 4 });
  assert.deepEqual([result.eligiblePaise, result.deferredPaise, result.ineligiblePaise, result.extraCount], [1776600, 394200, 25200, 3]);
  assert.deepEqual(result.extra?.map(r => [r.invNo, r.date, r.taxPaise]), [["ONLY-1", "2026-11-25", 4500],
    ["ONLY-2", "2026-11-25", 4500], ["ONLY-3", "2026-11-25", 4500]]);
  const fuzzy = result.rows.find(row => row.status === "FUZZY");
  assert.deepEqual([fuzzy?.source.invNo, fuzzy?.matched?.invoiceNumber, fuzzy?.source.date, fuzzy?.name],
    ["SYN-001", "SYN-001X", "2026-11-01", "Sample Supplier A"]);
  assert.equal(result.chase.length, 6);
  assert.equal(result.chase.find(row => row.source.invNo === "SYN-002")?.reason, "Tax differs");
  assert.deepEqual(result.suppliers.map(supplier => supplier.atRiskPaise), [111600, 108000, 90000, 84600]);
  const vendor = result.toVendors().find(vendor => vendor.gstin === gstin)!;
  assert.deepEqual([vendor.invoiceCount, vendor.score, vendor.tier], [10, 76, "Watch"]);
  const followedUp = vendor.affectedClients.flatMap(client => client.invoices)
    .find(invoice => invoice.register.invoiceNumber === "SYN-037");
  assert.deepEqual(followedUp?.supplierReply, { answer: "FILED", by: null });
  assert.equal(followedUp?.status, "MISSING_2B");
  assert.match(vendorReminder(vendor, "en"), /SYN-037/);
  const old = mapReconResponse({ rows: response.rows.map(({ gstin, inv_no, status }) => ({ gstin, inv_no, status })),
    eligible_itc: "18018", deferred_itc: "3942" }, plan);
  assert.equal(old.extraCount, undefined);
  assert.equal(old.extra, undefined);
  assert.equal(old.ineligiblePaise, undefined);
  assert.equal(old.eligiblePaise, 1801800);
  assert.equal(old.rows.at(-1)?.matched, undefined);
  assert.deepEqual(old.counts, result.counts);
  assert.throws(() => mapReconResponse({ ...response, rows: response.rows.slice(1) }, plan), /Invalid reconciliation response/);
});

test("SYN-004 carries unavailable ITC to the API and stays out of supplier reminders even if amounts differ", () => {
  const plan = buildReconPlan(gstr, purchases, "112026");
  const invNo = "SYN-004";
  const statement = plan.body.gstr2b.find(item => item.inv_no === invNo)!;
  const source = plan.sources.purchases.find(item => item.invNo === invNo)!;
  assert.equal(statement.itc_available, false);
  assert.equal(statement.tax, "252.00");
  for (const status of ["EXACT", "MISMATCH"] as const) {
    const result = mapReconResponse({
      rows: [{ gstin: source.gstin, inv_no: invNo, status, matched: statement, itc_ineligible: true }],
      eligible_itc: "0.00", deferred_itc: "0.00", ineligible_itc: "252.00",
    }, { ...plan, sources: { ...plan.sources, purchases: [source] } });
    assert.equal(result.rows[0].itcIneligible, true);
    assert.equal(result.ineligiblePaise, 25200);
    assert.deepEqual(result.chase, []);
    assert.equal(result.suppliers[0].atRiskPaise, 0);
    assert.deepEqual(result.toVendors()[0].affectedClients, []);
  }
});

test("GSTR-2B notes and amendments are read with their kind and original number", () => {
  const note = { dt: "02-11-2026", txval: 100, cgst: 9, sgst: 9, pos: "27", suptyp: "R" };
  const result = parseGstr2b(JSON.stringify({ data: { docdata: { b2b: [],
    b2ba: [{ ctin: gstin, inv: [{ ...basic, inum: "I-1A", oinum: "I-1" }, { ...basic, oinum: "I-2", txval: 0, igst: 0 }, { ...basic }] }],
    cdnr: [{ ctin: gstin, nt: [{ ...note, ntnum: "C-1", typ: "C" }, { ...note, ntnum: "D-1", typ: "D" }, { ...note, ntnum: "X", typ: "R" }] }],
    cdnra: [{ ctin: gstin, nt: [{ ...note, ntnum: "C-9", typ: "C", ontnum: "C-8" }] }] } } }));
  assert.equal(result.error, undefined);
  assert.deepEqual(result.invoices.map(i => [i.invNo, i.kind, i.amends, i.taxablePaise]), [["I-1A", undefined, "I-1", 123456], ["S-01", undefined, "I-2", 0],
    ["C-1", "C", undefined, 10000], ["D-1", "D", undefined, 10000], ["C-9", "C", "C-8", 10000]]);
  assert.deepEqual(result.issues.map(issue => issue.row), ["b2ba[1].inv[3]", "cdnr[1].nt[3]"]);
});

test("register notes are named from the supplier's side, and a negative row is a credit note", () => {
  const read = (header: string, ...rows: string[]) => parsePurchaseCsv([`GSTIN,Invoice No,Taxable Value,CGST,SGST,${header}`, ...rows.map(row => `${gstin},${row}`)].join("\n"));
  const kinds = (csv: ReturnType<typeof read>) => csv.invoices.map(i => [i.invNo, i.kind, i.taxablePaise, i.taxPaise]);
  assert.deepEqual(kinds(read("Note Type", "A,100,9,9,", "B,100,9,9,Credit Note", "C,100,9,9,D")), [["A", undefined, 10000, 1800], ["B", "C", 10000, 1800], ["C", "D", 10000, 1800]]);
  // Tally: the buyer's debit note voucher is a purchase return, which the supplier reports as a credit note
  assert.deepEqual(kinds(read("Voucher Type", "A,100,9,9,Purchase", "B,100,9,9,Debit Note", "C,-100,-9,-9,Debit Note")), [["A", undefined, 10000, 1800], ["B", "C", 10000, 1800], ["C", "C", 10000, 1800]]);
  const negative = read("Place of supply", "A,-100,-9,-9,27", "A,100,9,9,27", "B,-100,9,9,27");
  assert.deepEqual(kinds(negative), [["A", "C", 10000, 1800], ["A", undefined, 10000, 1800]]);      // same number, different kind: not a duplicate
  assert.deepEqual(negative.issues.map(issue => [issue.row, issue.code]), [["4", "amount"]]);        // signs disagree
});

test("notes leave the invoice counts alone and explain their effect on credit", () => {
  const two = parseGstr2b(JSON.stringify({ b2b: [{ ctin: gstin, trdnm: "Sample Supplier", inv: [basic] }],
    b2ba: [{ ctin: gstin, inv: [{ ...basic, inum: "S-02", oinum: "OLD" }] }],
    cdnr: [{ ctin: gstin, nt: [{ ntnum: "S-01", typ: "C", txval: 100, igst: 18 }, { ntnum: "CN-2", typ: "C", txval: 50, igst: 9 }] }] }));
  const books = parsePurchaseCsv(`GSTIN,Invoice No,Taxable Value,IGST,Note Type\n${gstin},S-01,1234.56,102.08,\n${gstin},S-01,100,18,C\n${gstin},D-1,10,1.80,D`);
  const plan = buildReconPlan(two, books, "112026", { buyerGstin: gstr.buyerGstin });
  assert.deepEqual(plan.body.purchases.map(item => item.kind), [undefined, "C", "D"]);
  assert.equal(plan.body.gstr2b[1].amends, "OLD");
  const item = (i: number) => plan.body.gstr2b[i];
  const result = mapReconResponse({ rows: [{ gstin, inv_no: "S-01", status: "EXACT", matched: item(0) },
    { gstin, inv_no: "S-01", kind: "C", status: "EXACT", matched: item(2) }, { gstin, inv_no: "D-1", kind: "D", status: "MISSING_2B" }],
    eligible_itc: "-7.00", deferred_itc: "1.80", credit_note_itc: "27.00", unmatched_2b: [item(1), item(3)],
    amendments: [{ gstin, inv_no: "S-02", amends: "OLD", kind: "INV", replaced: false }] }, plan);
  assert.deepEqual(result.counts, { EXACT: 1, FUZZY: 0, MISMATCH: 0, MISSING_2B: 0 });
  assert.deepEqual([result.eligiblePaise, result.creditNotePaise, result.extra?.length], [-700, 2700, 1]);
  assert.deepEqual(result.notes.map(note => [note.kind, note.number, note.effectPaise, note.note]),
    [["C", "S-01", -1800, undefined], ["D", "D-1", 0, undefined], ["C", "CN-2", -900, "onlyIn2b"], ["AMEND", "S-02", undefined, "earlier"]]);
  assert.deepEqual(result.chase.map(row => row.source.invNo), ["D-1"]);
});

test("tax heads travel from both files to the request and back, and stay out when only a total is known", () => {
  const sez = parseGstr2b(JSON.stringify({ b2b: [{ ctin: gstin, inv: [{ ...basic, typ: "SEWP" }] }] }));
  const split = parsePurchaseCsv(`GSTIN,Invoice No,Taxable Value,IGST,CGST,SGST\n${gstin},S-01,1234.56,102.08,,`);
  const plan = buildReconPlan(sez, split, "112026", { buyerGstin: gstr.buyerGstin });
  const heads = { igst: "102.08", cgst: "0.00", sgst: "0.00" };
  assert.deepEqual(plan.body.purchases[0], { gstin, inv_no: "S-01", taxable: "1234.56", tax: "102.08", pos: "", ...heads });
  assert.deepEqual(plan.body.gstr2b[0], { gstin, inv_no: "S-01", taxable: "1234.56", tax: "102.08", pos: "07", ...heads, cess: "1.23", inv_type: "SEWP", itc_available: false });
  const [row] = mapReconResponse({ rows: [{ gstin, inv_no: "S-01", status: "MISMATCH", matched: plan.body.gstr2b[0] }],
    eligible_itc: "0", deferred_itc: "102.08" }, plan).rows;
  assert.deepEqual(row.matchedHeads, { igst: 10208, cgst: 0, sgst: 0 });
  const totalOnly = buildReconPlan(gstr, purchases, "112026").body.purchases[0];
  assert.equal("igst" in totalOnly, false);
});

test("register flags and 2B flags reach the request", () => {
  const csv = parsePurchaseCsv(["GSTIN,Invoice No,Taxable Value,IGST,HSN/SAC,Ledger,Reverse Charge,ITC Eligible", `${gstin},A,100,18,9963,Staff food,No,`,
    `${gstin},B,100,18,,Cement,,Yes`, `${gstin},C,100,0,,Freight,Y,No`].join("\n"));
  const two = parseGstr2b(JSON.stringify({ b2b: [{ ctin: gstin, inv: [{ ...basic, rsn: "C", rev: "Y" }, { ...basic, inum: "S-02", itcavl: "Y", rsn: "", rev: "N" }] }] }));
  const { body } = buildReconPlan(two, csv, "112026", { buyerGstin: gstr.buyerGstin });
  const flags = ({ hsn, ledger, reverse_charge, itc_available, itc_reason }: typeof body.purchases[number]) => [hsn, ledger, reverse_charge, itc_available, itc_reason];
  assert.deepEqual(body.purchases.map(flags), [["9963", "Staff food", undefined, undefined, undefined], [undefined, "Cement", undefined, true, undefined], [undefined, "Freight", true, false, undefined]]);
  assert.deepEqual(body.gstr2b.map(flags), [[undefined, undefined, true, false, "C"], [undefined, undefined, undefined, true, undefined]]);
});

test("a bill missing in one month is carried to the next, and only forwards", () => {
  const books = parsePurchaseCsv(`GSTIN,Invoice No,Taxable Value,IGST,Ledger\n${gstin},OLD,1000,180,\n${gstin},STUCK,100,18,\n${gstin},LUNCH,100,18,food`);
  const october = buildReconPlan(parseGstr2b('{"b2b":[]}'), books, "102026", { buyerGstin: gstr.buyerGstin });
  const missing = (inv_no: string, claim: string) => ({ gstin, inv_no, status: "MISSING_2B" as const, claim });
  const last = { plan: october, result: mapReconResponse({ rows: [missing("OLD", "DEFERRED"), missing("STUCK", "DEFERRED"), missing("LUNCH", "BLOCKED_17_5")],
    eligible_itc: 0, deferred_itc: "198", blocked_itc: "18" }, october) };
  assert.deepEqual(last.result.suppliers.map(supplier => supplier.atRiskPaise), [19800]);      // blocked credit is not at risk
  const carried = carriedBills(last, october.buyerGstin, "112026");
  assert.deepEqual(carried.map(bill => [bill.invNo, bill.row]), [["OLD", "102026/2"], ["STUCK", "102026/3"]]);
  assert.deepEqual([carriedBills(last, october.buyerGstin, "102026"), carriedBills(last, october.buyerGstin, "092026"), carriedBills(last, gstin, "112026"),
    carriedBills({}, gstin, "112026")], [[], [], [], []]);
  assert.equal(carriedBills(last, october.buyerGstin, "012027").length, 2);                    // across the year end

  const november = buildReconPlan(gstr, purchases, "112026", { carried });
  assert.deepEqual(november.body.carried?.map(item => item.inv_no), ["OLD", "STUCK"]);
  const result = mapReconResponse({ rows: november.body.purchases.map(item => ({ gstin: item.gstin, inv_no: item.inv_no, status: "EXACT" as const, claim: "ELIGIBLE" })),
    carried: [{ gstin, inv_no: "OLD", status: "EXACT", claim: "LATE" }, missing("STUCK", "DEFERRED")],
    eligible_itc: "500", late_itc: "180", deferred_itc: "18", blocked_itc: "0", ineligible_itc: "0", rcm_payable: "0", rcm_itc: "0" }, november);
  assert.equal(result.counts.EXACT, 40);
  assert.deepEqual(result.carried.map(row => row.claim), ["LATE", "DEFERRED"]);
  assert.deepEqual([result.split?.late, result.split?.deferred], [18000, 1800]);
  const again = { plan: november, result };
  assert.deepEqual(carriedBills(again, november.buyerGstin, "112026"), carried);               // the same month can be run twice
  assert.deepEqual(carriedBills(again, november.buyerGstin, "122026").map(bill => bill.row), ["102026/3"]);
});

test("CSV download escapes formulas, whitespace prefixes, separators and embedded quotes", () => {
  assert.equal(encodeCsv([["=1", "+1", "-1", "@a", " =x", "supplier, \"A\"\nSouth", undefined, "001.00"]]),
    '\uFEFF"\'=1","\'+1","\'-1","\'@a","\' =x","supplier, ""A""\nSouth","","001.00"\r\n');
});
