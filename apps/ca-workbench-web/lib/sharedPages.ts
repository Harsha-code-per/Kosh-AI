import { roleOf } from "./access.ts";

export function sharedView(role: string | undefined) {
  switch (roleOf(role)) {
    case "OWNER": return "owner";
    case "CLERK": return "clerk";
    case "CA": return "ca";
    default: return null;
  }
}

export const NOTICE_PROGRESS = ["tracked", "reviewing", "drafting", "replied"] as const;
export type NoticeProgress = typeof NOTICE_PROGRESS[number];
