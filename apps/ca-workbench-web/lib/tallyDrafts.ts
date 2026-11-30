import { scope } from "./cache.ts";
import type { Batch, Bill, Draft, Entry, Setup, Statement } from "./tallyApi.ts";

export type TallyMode = "demo" | "connected";

export function emptyTallyDrafts() {
  return {
    mode: "demo" as TallyMode,
    modeChosen: false,        // true only after the user picks a mode on the Setup page; a plain sign-in then means Connected
    setup: { company: "", business_type: "trader", state_code: "29" } as Setup,
    text: "",
    entry: null as Entry | null,
    billText: "",
    bill: undefined as Bill | undefined,
    statement: null as Statement | null,
    remember: {} as Record<number, boolean>,
    batch: [] as Draft[],
    selected: null as Batch | null,
  };
}

export type TallyDrafts = ReturnType<typeof emptyTallyDrafts>;
export const tallyCachePrefix = (token: string) => `tally:${scope(token)}:`;
const draftKey = (token: string) => `tally-drafts:${scope(token)}`;

export function readTallyDrafts(token: string): TallyDrafts {
  const empty = emptyTallyDrafts();
  if (token) empty.mode = "connected";      // a live workbench sign-in already is the connection; Demo stays a deliberate choice on the Setup page
  try {
    const saved = JSON.parse(sessionStorage.getItem(draftKey(token)) ?? "null") as TallyDrafts | null;
    if (saved && (saved.mode === "demo" || saved.mode === "connected") && Array.isArray(saved.batch)) {
      const merged = { ...empty, ...saved };
      if (token && !merged.modeChosen) merged.mode = "connected";      // an old default "demo" is not a choice
      return merged;
    }
  } catch {}
  return empty;
}

export function writeTallyDrafts(token: string, drafts: TallyDrafts): void {
  try { sessionStorage.setItem(draftKey(token), JSON.stringify(drafts)); } catch {}
}

export function clearTallyDrafts(token: string): void {
  try { sessionStorage.removeItem(draftKey(token)); } catch {}
}

export function tallyStatusText(mode: TallyMode, signedIn: boolean, company: string, batches?: readonly Batch[]) {
  const waiting = batches?.reduce((count, batch) => count + (batch.status === "PENDING_APPROVAL" ? batch.summary.count : 0), 0);
  return {
    connection: mode === "demo" ? "Demo" : signedIn ? "Signed in" : "Sign-in needed",
    company: company.trim() || "No company set",
    approvals: signedIn && waiting === undefined ? "Waiting for approval: —" : `${waiting ?? 0} ${waiting === 1 ? "item" : "items"} waiting for approval`,
    notice: "Nothing reaches your Tally until you approve it.",
  };
}

export function tallyEmptyAction(page: "approvals" | "connection", mode: TallyMode, signedIn: boolean, company: string) {
  if (!signedIn && (page === "connection" || mode === "connected")) {
    return { href: "/tally/setup#mode-title", label: "Choose Connected and sign in" };
  }
  if (page === "connection" && !company.trim()) {
    return { href: "/tally/setup#setup-title", label: "Set your company name" };
  }
  return page === "approvals" ? { href: "/tally", label: "Draft an entry" } : null;
}
