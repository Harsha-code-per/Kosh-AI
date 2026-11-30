import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildIcs, type IcsEvent } from "./export/ics.ts";
import { EXPORT_TEXT } from "./exportText.ts";

const now = new Date("2026-11-30T09:10:11.123Z");
const event: IcsEvent = {
  id: "deadline-2026-11-30-TDS", date: "2026-11-30", summary: "TDS",
  form: "TDS", period: "Period 2026-10", source: "Standard date", detail: "Clients (4)", categories: ["TDS"],
};
const unfold = (ics: string) => ics.replaceAll("\r\n ", "");

test("calendar exports an empty RFC 5545 envelope with CRLF line endings", () => {
  assert.equal(buildIcs([], { now }), [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kosh AI//Compliance//EN", "CALSCALE:GREGORIAN", "END:VCALENDAR", "",
  ].join("\r\n"));
});

test("calendar escapes text values and includes the reminder display description", () => {
  const summary = "Reply, Karnataka; C:\\notices\r\nLine 2\rLine 3\nLine 4";
  const escaped = "Reply\\, Karnataka\\; C:\\\\notices\\nLine 2\\nLine 3\\nLine 4";
  const ics = unfold(buildIcs([{ ...event, summary, categories: ["GST, TDS", "Notice"] }], { now, reminder: true }));
  assert.ok(ics.includes(`SUMMARY:${escaped}\r\n`));
  assert.ok(ics.includes("DESCRIPTION:TDS\\nPeriod 2026-10\\nStandard date\\nClients (4)\\nVerify with your CA\\; dates change by notification\r\n"));
  assert.ok(ics.includes("CATEGORIES:GST\\, TDS,Notice\r\n"));
  assert.ok(ics.includes(`BEGIN:VALARM\r\nTRIGGER:-P1D\r\nACTION:DISPLAY\r\nDESCRIPTION:${escaped}\r\nEND:VALARM\r\n`));
  assert.ok(buildIcs([event], { now, reminder: 3 }).includes("TRIGGER:-P3D\r\n"));
  assert.ok(!buildIcs([event], { now, reminder: false }).includes("VALARM"));
});

test("folded Hindi and Kannada properties keep whole UTF-8 code points within 75 octets", () => {
  const summary = "अंतिम तारीख ಮತ್ತು ಗಡುವು 🗓️ ".repeat(20);
  const ics = buildIcs([{ ...event, summary }], { now });
  assert.ok(ics.includes("\r\n "));
  for (const line of ics.split("\r\n")) {
    assert.ok(Buffer.byteLength(line) <= 75);
    assert.equal(Buffer.from(line).toString(), line);
  }
  assert.ok(unfold(ics).includes(`SUMMARY:${summary}\r\n`));
});

test("all-day end dates roll forward in UTC and UIDs survive changes to event fields", () => {
  const yearEnd = { ...event, id: "year-end", date: "2026-12-31" };
  const leapDay = { ...event, id: "leap-day", date: "2028-02-29" };
  const ics = buildIcs([event, yearEnd, leapDay], { now });
  assert.ok(ics.includes("DTSTAMP:20261130T091011Z\r\n"));
  for (const [start, end] of [["20261130", "20261201"], ["20261231", "20270101"], ["20280229", "20280301"]]) {
    assert.ok(ics.includes(`DTSTART;VALUE=DATE:${start}\r\nDTEND;VALUE=DATE:${end}\r\n`));
  }
  const uids = ics.match(/^UID:.*$/gm);
  assert.deepEqual(uids, ["UID:deadline-2026-11-30-TDS@kosh-ai", "UID:year-end@kosh-ai", "UID:leap-day@kosh-ai"]);
  assert.equal(buildIcs([{ ...event, summary: "Due", date: "2026-11-29" }], { now: new Date("2026-12-01") }).match(/^UID:.*$/m)?.[0], uids?.[0]);
});

test("print CSS hides workbench chrome and keeps margins, headers and rows printable", () => {
  const css = readFileSync(new URL("../app/print.css", import.meta.url), "utf8").split("@media print")[1];
  assert.match(css, /\.sidebar[^{}]*\{\s*display:\s*none/);
  assert.match(css, /@page\s*\{\s*margin:\s*14mm/);
  assert.match(css, /thead\s*\{\s*display:\s*table-header-group/);
  assert.match(css, /\btr\s*\{\s*break-inside:\s*avoid/);
});

test("export translations have matching, nonempty keys in English, Hindi and Kannada", () => {
  for (const lang of ["hi", "kn"] as const) {
    assert.deepEqual(Object.keys(EXPORT_TEXT[lang]).sort(), Object.keys(EXPORT_TEXT.en).sort());
    assert.ok(Object.values(EXPORT_TEXT[lang]).every(value => value.trim()));
  }
});
