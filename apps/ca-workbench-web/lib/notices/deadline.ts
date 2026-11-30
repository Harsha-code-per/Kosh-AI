import { addDays, dateMs, dayDifference } from "../compliance/dates.ts";
import type { NoticeType } from "./classify.ts";
import type { NoticeDetails, ResponseWindow } from "./extract.ts";

export const NOTICE_AS_OF = "2026-11-18";
const typical: Partial<Record<NoticeType, ResponseWindow>> = {
  "ASMT-10": { days: 30, workingDays: false },
  "DRC-01": { days: 30, workingDays: false },
  "DRC-01C": { days: 7, workingDays: false },
  "REG-03": { days: 7, workingDays: true },
  "GSTR-3A": { days: 15, workingDays: false },
  "ADT-01": { days: 15, workingDays: false },
};

export function deadlineStatus(dueDate: string, asOf: string) {
  const daysLeft = dayDifference(dueDate, asOf);
  const status = daysLeft < 0 ? "overdue" : daysLeft <= 3 ? "dueSoon" : "upcoming";
  return { daysLeft, status } as const;
}

function addWorkingDays(date: string, days: number) {
  if (!days) return date;
  const weekday = new Date(dateMs(date)).getUTCDay();
  if (weekday === 0 || weekday === 6) {
    date = addDays(date, weekday === 0 ? 1 : 2);
    days--;
  }
  const start = new Date(dateMs(date)).getUTCDay();
  return addDays(date, days + 2 * Math.floor((start - 1 + days) / 5));
}

export function noticeDeadline(type: NoticeType, details: NoticeDetails, asOf = NOTICE_AS_OF) {
  if (details.explicitDueDate) {
    const dueDate = details.explicitDueDate;
    return { dueDate, source: "explicit" as const, ...deadlineStatus(dueDate, asOf) };
  }
  if (details.unparsedDeadline || !details.noticeDate) return undefined;
  const window = details.responseWindow ?? typical[type];
  if (!window) return undefined;
  const dueDate = window.workingDays ? addWorkingDays(details.noticeDate, window.days) : addDays(details.noticeDate, window.days);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return undefined;
  return { dueDate, source: details.responseWindow ? "stated" as const : "typical" as const, ...deadlineStatus(dueDate, asOf) };
}
