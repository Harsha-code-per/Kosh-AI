import { addDays } from "../compliance/dates.ts";

export type IcsEvent = {
  id: string;
  date: string;
  summary: string;
  form: string;
  period?: string;
  source: string;
  detail?: string;
  categories: readonly string[];
};

const encoder = new TextEncoder();
const escapeText = (value: string) => value.replaceAll("\\", "\\\\")
  .replace(/\r\n|\r|\n/g, "\\n").replaceAll(";", "\\;").replaceAll(",", "\\,");

function fold(line: string) {
  let result = "", width = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (width + bytes > 75) {
      result += "\r\n ";
      width = 1;
    }
    result += char;
    width += bytes;
  }
  return result;
}

export function buildIcs(events: readonly IcsEvent[], { now, reminder }: { now: Date; reminder?: boolean | 3 }) {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kosh AI//Compliance//EN", "CALSCALE:GREGORIAN"];
  for (const event of events) {
    const end = addDays(event.date, 1);
    if (end.startsWith("+")) throw new RangeError("The exclusive end date must have a four-digit year");
    const description = [event.form, event.period, event.source, event.detail,
      "Verify with your CA; dates change by notification"].filter(Boolean).join("\n");
    lines.push("BEGIN:VEVENT", `UID:${escapeText(event.id)}@kosh-ai`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${event.date.replaceAll("-", "")}`, `DTEND;VALUE=DATE:${end.replaceAll("-", "")}`,
      `SUMMARY:${escapeText(event.summary)}`, `DESCRIPTION:${escapeText(description)}`,
      `CATEGORIES:${event.categories.map(escapeText).join(",")}`);
    if (reminder) lines.push("BEGIN:VALARM", `TRIGGER:-P${reminder === true ? 1 : reminder}D`, "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText(event.summary)}`, "END:VALARM");
    lines.push("END:VEVENT");
  }
  return lines.map(fold).join("\r\n") + "\r\nEND:VCALENDAR\r\n";
}
