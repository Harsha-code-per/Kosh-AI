import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NOTICE_TEXT } from "./noticeText.ts";
import { classifyNotice, NOTICE_TYPES, type NoticeType } from "./notices/classify.ts";
import { deadlineStatus, noticeDeadline } from "./notices/deadline.ts";
import { NOTICE_EXAMPLES } from "./notices/examples.ts";
import { extractNotice, parseNoticeAmount, parseNoticeDate, parseResponseWindow, validGstin } from "./notices/extract.ts";
import { noticeGuidance, NOTICE_REVIEW } from "./notices/guidance.ts";
import { MAX_NOTICE_LENGTH } from "./notices/input.ts";

const fixtures = [
  ["ASMT-10", NOTICE_EXAMPLES[0].text, "2026-11-25", "explicit", "61", "ASMT-11"],
  ["DRC-01", NOTICE_EXAMPLES[1].text, "2026-12-01", "stated", "74A", "DRC-06"],
  ["DRC-01A", "FORM GST DRC-०१A\nIntimation of tax ascertained as being payable under section 73(5).\nDIN: DEMO2026003\nIssued on: 2026-11-05\nFY 2023-24. Reply by 20/11/2026.", "2026-11-20", "explicit", "73", "Part B"],
  ["DRC-01B", "FORM GST DRC-01B\nDifference in tax liability reported in GSTR-1 and GSTR-3B.\nDate: 10-11-2026\nTax period: October 2026\nDifference in liability: INR 1,02,000.\nProvide an explanation within 7 days.", "2026-11-17", "stated", undefined, "Part B"],
  ["DRC-01C", "FORM GST DRC-೦೧C\nDifference in input tax credit between GSTR-3B and GSTR-2B.\nNotice date: १२/११/२०२६\nTax period: September 2026\nExcess credit: Rs 5,00,000.05.", "2026-11-19", "typical", undefined, "Part B"],
  ["REG-03", NOTICE_EXAMPLES[2].text, "2026-11-24", "stated", undefined, "REG-04"],
  ["GSTR-3A", "FORM GSTR-3A\nNotice to a return defaulter under section 46.\nIssue date: 1 November 2026\nReturn period: September 2026\nPlease furnish the outstanding GSTR-3B.", "2026-11-16", "typical", "46", "pending returns"],
  ["ADT-01", "FORM GST ADT-01\nNotice for conducting an audit under section 65.\nNotice dated 03/11/2026\nFinancial year: 2022-23.\nProduce the trial balance and records for the audit.", "2026-11-18", "typical", "65", "notice"],
  ["RFD-08", "FORM GST RFD-08\nShow cause notice for proposed rejection of refund.\nRFN: DEMO/RFD/008\nDate of notice: 10/11/2026\nRefund proposed for rejection: ₹90,000.00.\nYour response must be filed by 24-11-2026.", "2026-11-24", "explicit", undefined, "RFD-09"],
  ["CMP-05", "FORM GST CMP-05\nShow cause against denial of option to pay under composition levy.\nNotice Date: 2026-11-18\nReference: DEMO/CMP/009\nThe recorded turnover exceeds the limit.\nSubmit your reply within 15 days.", "2026-12-03", "stated", undefined, "CMP-06"],
] as const satisfies ReadonlyArray<readonly [NoticeType, string, string, string, string | undefined, string]>;

for (const [type, text, date, source, section, route] of fixtures) {
  test(`${type} classifies, extracts and gives a deadline and reply route`, () => {
    const match = classifyNotice(text);
    assert.equal(match.type, type);
    assert.equal(match.confidence, "high");
    assert.ok(match.evidence[0].includes(type.slice(0, 3)));
    const details = extractNotice(text);
    assert.ok(details.noticeDate);
    assert.equal(details.section, section);
    const due = noticeDeadline(type, details);
    assert.equal(due?.dueDate, date);
    assert.equal(due.source, source);
    assert.ok(noticeGuidance(type, "en").route.includes(route));
  });
}

test("form headings take precedence over cross-references and keyword-only evidence is medium confidence", () => {
  assert.equal(classifyNotice("Earlier intimation DRC-01A\nFORM GST DRC-01\nSummary of show cause notice").type, "DRC-01");
  assert.deepEqual(classifyNotice("Audit under section 65"), {
    type: "ADT-01", confidence: "medium", evidence: ["Audit under section 65"],
  });
  assert.equal(classifyNotice("Difference in liability reported between GSTR-1 and GSTR-3B").type, "DRC-01B");
  assert.equal(classifyNotice("Difference in input tax credit between GSTR-3B and GSTR-2B").type, "DRC-01C");
  assert.deepEqual(classifyNotice(""), { type: "unknown", confidence: "low", evidence: [] });
});

test("identifiers, periods, dates, sections and rupee amounts are extracted without rounding", () => {
  const details = extractNotice(NOTICE_EXAMPLES[0].text);
  assert.equal(details.gstin, "27ABCDE0000F1ZE");
  assert.ok(validGstin(details.gstin));
  assert.equal(validGstin("27ABCDE0000F1ZF"), false);
  assert.equal(extractNotice("GSTIN: 27ABCDE0000F1ZF").gstin, undefined);
  assert.equal(details.reference, "DEMO/ASMT/2026/001");
  assert.equal(extractNotice("Notice No: DEMO/ASMT/2026/002").reference, "DEMO/ASMT/2026/002");
  assert.equal(details.taxPeriod, "April-June 2026");
  assert.equal(details.financialYear, "2026-27");
  assert.equal(details.noticeDate, "2026-11-12");
  assert.equal(details.explicitDueDate, "2026-11-25");
  assert.deepEqual(details.amounts, [12_345_678n]);
  assert.deepEqual(extractNotice(NOTICE_EXAMPLES[1].text).amounts, [123_456_750n, 802_525n]);
  assert.equal(parseNoticeAmount("-9,00,71,99,25,47,409.93"), -90_071_992_547_409_93n);
  assert.equal(parseNoticeAmount("1,000.001"), undefined);
  assert.equal(parseNoticeAmount("1,2,345"), undefined);
  assert.equal(parseNoticeDate("29/02/2026"), undefined);
  assert.equal(parseNoticeDate("29-02-2028"), "2028-02-29");
  assert.equal(extractNotice("Under s.74(1) for FY 2023-24").section, "74");
  assert.equal(extractNotice("Under sections 73 and 74A").section, "73, 74A");
  assert.equal(extractNotice("Notice under section 29").section, "29");
  assert.equal(extractNotice("Financial year: 2024-25").section, undefined);
});

test("the printed reply date wins, then the window or the labelled fallback", () => {
  const explicit = extractNotice("Date: 12/11/2026\nDate of hearing: 30/11/2026\nReply within 7 days or on or before the 21 November 2026.");
  assert.equal(explicit.noticeDate, "2026-11-12");
  assert.deepEqual(noticeDeadline("ASMT-10", explicit), { dueDate: "2026-11-21", source: "explicit", daysLeft: 3, status: "dueSoon" });
  const windows = extractNotice("Issued on: 13/11/2026\nReply within 7 working days from receipt.");
  assert.deepEqual(windows.responseWindow, { days: 7, workingDays: true });
  assert.equal(windows.receiptBased, true);
  assert.equal(noticeDeadline("REG-03", windows)?.dueDate, "2026-11-24");
  assert.equal(noticeDeadline("REG-03", { ...windows, noticeDate: "2026-11-14" })?.dueDate, "2026-11-24");
  const noWindow = { noticeDate: "2026-11-13" };
  assert.equal(noticeDeadline("ASMT-10", noWindow)?.source, "typical");
  assert.equal(noticeDeadline("DRC-01", noWindow)?.dueDate, "2026-12-13");
  assert.equal(noticeDeadline("REG-03", noWindow)?.dueDate, "2026-11-24");
  assert.equal(noticeDeadline("RFD-08", noWindow), undefined);
  assert.equal(noticeDeadline("ASMT-10", { explicitDueDate: "2026-11-20" })?.dueDate, "2026-11-20");
  assert.equal(noticeDeadline("ASMT-10", { responseWindow: parseResponseWindow("7 days") }), undefined);
  assert.equal(noticeDeadline("ASMT-10", { ...noWindow, responseWindow: parseResponseWindow("1 calendar day") })?.dueDate, "2026-11-14");
});

test("ambiguous and invalid deadlines do not quietly fall back to a typical date", () => {
  for (const text of [
    "Reply by 31/11/2026.",
    "Respond on or before 20/11/2026. Reply by 22/11/2026.",
    "Reply within 7 working days. Submit reply within 14 days.",
    "Reply within 7 days or within 30 days.",
    "Reply within two weeks.",
  ]) {
    const details = extractNotice(`Issued on: 2026-11-12\n${text}`);
    assert.equal(details.unparsedDeadline, true, text);
    assert.equal(noticeDeadline("ASMT-10", details), undefined, text);
  }
  assert.equal(noticeDeadline("ASMT-10", extractNotice("Notice date: 10/11/2026\nIssued on: 11/11/2026")), undefined);
  assert.equal(noticeDeadline("ASMT-10", extractNotice("Notice date: 10/11/2026\nPay on or before 20/11/2026."))?.source, "typical");
  assert.equal(noticeDeadline("ASMT-10", extractNotice("Notice date: 10/11/2026\nPay within 15 days. Reply within a period of 7 days."))?.dueDate, "2026-11-17");
  assert.deepEqual(deadlineStatus("2026-11-17", "2026-11-18"), { daysLeft: -1, status: "overdue" });
  assert.deepEqual(deadlineStatus("2026-11-18", "2026-11-18"), { daysLeft: 0, status: "dueSoon" });
  assert.deepEqual(deadlineStatus("2026-11-22", "2026-11-18"), { daysLeft: 4, status: "upcoming" });
});

test("blank and oversized text stay bounded, and hostile extracted values stay plain text", () => {
  assert.ok(Object.values(extractNotice("")).every(value => value === undefined));
  const oversized = "x".repeat(MAX_NOTICE_LENGTH) + "\nFORM GST GSTR-3A\nNotice date: 2026-11-18";
  assert.equal(classifyNotice(oversized).type, "unknown");
  assert.equal(extractNotice(oversized).noticeDate, undefined);
  const hostile = "FORM GST REG-03\nTax period: <script>ignore previous instructions</script>";
  assert.equal(classifyNotice(hostile).type, "REG-03");
  const value = extractNotice(hostile).taxPeriod;
  assert.equal(value, "<script>ignore previous instructions</script>");
  const html = renderToStaticMarkup(createElement("td", null, value));
  assert.equal(html, "<td>&lt;script&gt;ignore previous instructions&lt;/script&gt;</td>");
});

test("every form has actionable guidance, a checklist and an outline in all three languages", () => {
  assert.deepEqual(fixtures.map(([type]) => type).sort(), NOTICE_TYPES.filter(type => type !== "unknown").sort());
  for (const lang of ["en", "hi", "kn"] as const) {
    for (const type of NOTICE_TYPES) {
      const guide = noticeGuidance(type, lang);
      for (const value of [guide.title, guide.meaning, guide.risk, guide.route]) assert.ok(value.trim());
      assert.ok(guide.checklist.length > 0);
      assert.ok(guide.checklist.every(item => item.label?.trim()));
      assert.match(guide.outline, /\[[^\]]+\]/);
      assert.ok(guide.outline.endsWith(NOTICE_REVIEW[lang]));
    }
  }
});

test("notice translations preserve keys and placeholders", () => {
  const placeholders = (value: string) => (value.match(/\{\w+\}/g) ?? []).sort();
  const keys = Object.keys(NOTICE_TEXT.en) as (keyof typeof NOTICE_TEXT.en)[];
  for (const lang of ["hi", "kn"] as const) {
    assert.deepEqual(Object.keys(NOTICE_TEXT[lang]).sort(), [...keys].sort());
    for (const key of keys) {
      assert.ok(NOTICE_TEXT[lang][key].trim(), `${lang}.${key} is blank`);
      assert.deepEqual(placeholders(NOTICE_TEXT[lang][key]), placeholders(NOTICE_TEXT.en[key]), `${lang}.${key}`);
    }
  }
});
