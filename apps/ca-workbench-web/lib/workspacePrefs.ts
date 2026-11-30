import { scopeKey } from "./workspace.ts";

export type WorkspacePref = "saveImports" | "saveNotices" | "saveMsme" | "saveCash";

export const workspaceTabKeys = {
  importRun: "kw-import-run",
  importSource: "kw-import-source",
  notices: "kw-notice-tracker",
  noticeChecks: "kw-notice-checks:",
  msme: "kosh-compliance-invoices-v1",
  cash: "kw-cash-forecast-v1",
};

function prefKey(token: string, feature: WorkspacePref) {
  return scopeKey(token) + feature;
}

export function readWorkspacePref(token: string, feature: WorkspacePref) {
  try { return !!token && localStorage.getItem(prefKey(token, feature)) === "1"; } catch { return false; }
}

export function writeWorkspacePref(token: string, feature: WorkspacePref, enabled: boolean) {
  if (!token) return;
  try {
    if (enabled) localStorage.setItem(prefKey(token, feature), "1");
    else localStorage.removeItem(prefKey(token, feature));
  } catch {}
}

export function clearWorkspaceSession(token: string) {
  try {
    const prefix = scopeKey(token);
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith(prefix)) localStorage.removeItem(key);
    }
  } catch {}
  try {
    const keys: readonly string[] = Object.values(workspaceTabKeys);
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const key = sessionStorage.key(i);
      if (key && (keys.includes(key) || key.startsWith(workspaceTabKeys.noticeChecks))) sessionStorage.removeItem(key);
    }
  } catch {}
}
