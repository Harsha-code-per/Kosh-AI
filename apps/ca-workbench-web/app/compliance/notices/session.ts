import { NOTICE_TYPES, type NoticeType } from "../../../lib/notices/classify";
import type { noticeDeadline } from "../../../lib/notices/deadline";
import { parseNoticeDate } from "../../../lib/notices/extract";
import { workspaceTabKeys } from "../../../lib/workspacePrefs";
import { NOTICE_PROGRESS, type NoticeProgress } from "../../../lib/sharedPages";

type Source = NonNullable<ReturnType<typeof noticeDeadline>>["source"];
export type TrackedNotice = {
  id: number; type: NoticeType; reference?: string; dueDate?: string; source?: Source; edited?: boolean;
  calendarId?: string; period?: string; progress?: NoticeProgress;
};

const trackerKey = workspaceTabKeys.notices;

export function readTracker(): TrackedNotice[] {
  return parseTracker(JSON.parse(sessionStorage.getItem(trackerKey) ?? "[]"));
}

export function parseTracker(value: unknown): TrackedNotice[] {
  return Array.isArray(value) ? value.filter((row): row is TrackedNotice => row && Number.isSafeInteger(row.id)
    && NOTICE_TYPES.includes(row.type) && (row.reference === undefined || typeof row.reference === "string")
    && (row.calendarId === undefined || typeof row.calendarId === "string")
    && (row.period === undefined || typeof row.period === "string")
    && (row.edited === undefined || typeof row.edited === "boolean")
    && (row.progress === undefined || NOTICE_PROGRESS.includes(row.progress))
    && (row.dueDate === undefined || (typeof row.dueDate === "string" && parseNoticeDate(row.dueDate) === row.dueDate))
    && (row.source === undefined || ["explicit", "stated", "typical"].includes(row.source))) : [];
}

export function saveTracker(entries: TrackedNotice[]) {
  sessionStorage.setItem(trackerKey, JSON.stringify(entries));
}

export async function checklistKey(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return workspaceTabKeys.noticeChecks + Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
