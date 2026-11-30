import { dateMs } from "../compliance/dates.ts";
import { paise } from "../tallyFlow.ts";
import { normalizeDigits, noticeInput } from "./input.ts";

export type ResponseWindow = { days: number; workingDays: boolean };
export type NoticeDetails = {
  gstin?: string; reference?: string; noticeDate?: string; taxPeriod?: string; financialYear?: string;
  section?: string; amounts?: bigint[]; explicitDueDate?: string; responseWindow?: ResponseWindow;
  unparsedDeadline?: boolean; receiptBased?: boolean;
};

const months = "January February March April May June July August September October November December".split(" ");
const datePattern = `(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}/\\d{1,2}/\\d{4}|\\d{1,2}-\\d{1,2}-\\d{4}|\\d{1,2}[ \\t]+(?:${months.join("|")})[ \\t]+\\d{4})\\b`;

export function parseNoticeDate(value: string) {
  const input = normalizeDigits(value.trim());
  const numeric = /^(\d{1,2})([/-])(\d{1,2})\2(\d{4})$/.exec(input);
  const named = /^(\d{1,2})[ \t]+([a-z]+)[ \t]+(\d{4})$/i.exec(input);
  let iso = input;
  if (numeric) iso = `${numeric[4]}-${numeric[3].padStart(2, "0")}-${numeric[1].padStart(2, "0")}`;
  if (named) {
    const month = months.findIndex(month => month.toLowerCase() === named[2].toLowerCase()) + 1;
    iso = `${named[3]}-${String(month).padStart(2, "0")}-${named[1].padStart(2, "0")}`;
  }
  try { dateMs(iso); return iso; } catch { return undefined; }
}

export function validGstin(value: string) {
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value)) return false;
  const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const sum = [...value.slice(0, -1)].reduce((total, char, index) => {
    const weighted = alphabet.indexOf(char) * (index % 2 === 0 ? 1 : 2);
    return total + Math.floor(weighted / 36) + weighted % 36;
  }, 0);
  return value[14] === alphabet[(36 - sum % 36) % 36];
}

const moneyPattern = "(?:\\d{1,2}(?:,\\d{2})*,\\d{3}|\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d{1,2})?";
export function parseNoticeAmount(value: string): bigint | undefined {
  const input = normalizeDigits(value.trim());
  if (!new RegExp(`^[+-]?${moneyPattern}$`).test(input)) return undefined;
  const amount = paise(input.replace(/[,+-]/g, ""));
  return input.startsWith("-") ? -amount : amount;
}

export function parseResponseWindow(value: string): ResponseWindow | undefined {
  const match = /^(\d+)[ \t]*(?:(working|calendar)[ \t]+)?days?$/i.exec(normalizeDigits(value.trim()));
  const days = Number(match?.[1]);
  if (!match || !Number.isSafeInteger(days) || days > 366_000) return undefined;
  return { days, workingDays: match[2]?.toLowerCase() === "working" };
}

const dateAfter = (label: string) => new RegExp(`\\b(?:${label})[ \\t]*[:=-]?[ \\t]*(?:the[ \\t]+)?(${datePattern})`, "gi");
const dueLabel = "on or before|no later than|last date(?: to reply| for (?:reply|response|submission))?|(?:reply|response|submission) due(?: date)?|due date for (?:reply|response|submission)|(?:reply |response )?deadline|(?:reply|respond|submit(?: (?:your |the )?reply)?) by|(?:reply|response) (?:must|shall) be (?:filed|submitted) by";
const noticeLabel = "(?:notice|intimation) date|date of (?:issue|(?:the )?(?:notice|intimation))|issued (?:on|dated)|issue date|(?:notice|intimation) dated";
const noticeLineDate = new RegExp(`(?:^|\\n)[ \\t]*(?:date|dated)\\b[ \\t]*[:=-]?[ \\t]*(${datePattern})`, "gi");
const otherAction = /\b(?:pay(?:ment)?|appeal|(?:attend|appear for)(?: the)? hearing)\s*(?:is due|must be made|by|due|of)?\s*$/i;
const foundDates = (input: string, pattern: RegExp) => [...input.matchAll(pattern)].map(match => parseNoticeDate(match[1]));
function singleDate(values: (string | undefined)[]) {
  return values[0] && values.every(date => date === values[0]) ? values[0] : undefined;
}

export function extractNotice(text: string): NoticeDetails {
  const input = noticeInput(text);
  const replyOnly = (match: RegExpMatchArray) => !otherAction.test(input.slice(Math.max(0, (match.index ?? 0) - 50), match.index));
  const replyDates = [...input.matchAll(dateAfter(dueLabel))].filter(replyOnly);
  const explicitDates = replyDates.map(match => parseNoticeDate(match[1]));
  const explicitDueDate = singleDate(explicitDates);
  const noticeDates = foundDates(input, dateAfter(noticeLabel));
  const noticeDate = singleDate(noticeDates.length ? noticeDates : foundDates(input, noticeLineDate));
  const windows = [...input.matchAll(/\bwithin[ \t]+(?:a period of[ \t]+)?(\d+[ \t]*(?:(?:working|calendar)[ \t]+)?days?)\b(?=([^\n.;]{0,100}))/gi)]
    .filter(replyOnly);
  const parsedWindows = windows.map(match => parseResponseWindow(match[1]));
  const firstWindow = parsedWindows[0];
  const responseWindow = firstWindow && parsedWindows.every(window => window?.days === firstWindow.days &&
    window.workingDays === firstWindow.workingDays) ? firstWindow : undefined;
  const receiptBased = windows.some(match => /\b(?:receipt|service|communication)\b/i.test(match[2]));
  const section = [...new Set([...input.matchAll(/\b(?:sections?|sec\.|u\/s\.?|s\.)[ \t]*(\d{1,3}[A-Z]?(?:[ \t]*(?:\/|,(?=[ \t]*\d)|\band\b|\bor\b)[ \t]*\d{1,3}[A-Z]?)*)(?![\w])/gi)]
    .flatMap(match => match[1].toUpperCase().match(/\d+[A-Z]?/g) ?? []))].join(", ") || undefined;
  const amounts = [...input.matchAll(/(?:₹|\bINR\b|\bRs\.?[ \t]*|\bRupees\b)[ \t]*([+-]?\d(?:[\d,]*\d)?(?:\.\d+)?)(?!\d|[,.]\d)/gi)]
    .flatMap(match => { const value = parseNoticeAmount(match[1]); return value === undefined ? [] : [value]; });
  const unparsedDeadline = (explicitDates.length > 0 && !explicitDueDate) || (windows.length > 0 && !responseWindow) ||
    (!explicitDates.length && [...input.matchAll(new RegExp(`\\b(?:${dueLabel})[ \\t]*[:=-]?[ \\t]*(?:the[ \\t]+)?(?=\\d)`, "gi"))].some(replyOnly)) ||
    (!responseWindow && [...input.matchAll(/\bwithin[ \t]+(?:[\w()-]+[ \t]+){1,5}(?:(?:working|calendar)[ \t]+)?(?:days?|weeks?|months?|hours?)\b/gi)].some(replyOnly));

  return {
    gstin: [...input.toUpperCase().matchAll(/\b\d{2}[A-Z0-9]{13}\b/g)].map(match => match[0]).find(validGstin),
    reference: /\b(?:reference(?:[ \t]*(?:number|no\.?))?|ref\.?[ \t]*(?:no\.?)?|(?:notice|document)[ \t]+(?:number|no\.?)|DIN|RFN)[ \t]*[:#.-]?[ \t]*([A-Z0-9][A-Z0-9/_.-]*\d[A-Z0-9/_.-]*|\d)(?=$|[^A-Z0-9/_.-])/i.exec(input)?.[1]?.replace(/[.-]$/, ""),
    noticeDate, taxPeriod: /\b(?:tax period|return period)[ \t]*[:=-]?[ \t]*([^\n;]+?)(?=[.]\s|[ \t]+(?:FY\b|financial year\b)|$|[\n;])/im.exec(input)?.[1].trim().replace(/\.$/, "") || undefined,
    financialYear: /\b(?:FY|F\.?Y\.|financial year)[ \t]*[:=-]?[ \t]*(\d{4}[ \t]*[-/][ \t]*(?:\d{4}|\d{2}))\b/i.exec(input)?.[1].replace(/[ \t]/g, ""),
    section, amounts: amounts.length ? amounts : undefined, explicitDueDate, responseWindow,
    unparsedDeadline: unparsedDeadline || undefined, receiptBased: receiptBased || undefined,
  };
}
