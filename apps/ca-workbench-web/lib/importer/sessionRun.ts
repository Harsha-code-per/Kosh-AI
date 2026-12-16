import { useEffect, useMemo, useState } from "react";
import { scope } from "../cache.ts";
import { currentSession } from "../session.ts";
import { tallySignOutEvent } from "../tallyFlow.ts";
import { useWorkspace } from "../useWorkspace";
import type { WorkspaceData } from "../workspace.ts";
import { workspaceTabKeys } from "../workspacePrefs.ts";
import type { ReconPlan } from "./plan.ts";
import { mapReconResponse, type ReconResponse } from "./results.ts";
import { MAX_INVOICES, type ImportInvoice } from "./shared.ts";

type Run = {
  plan: Pick<ReconPlan, "buyerGstin" | "sources"> & {
    body: Pick<ReconPlan["body"], "return_period">;
    quality: { warnings: Pick<ReconPlan["quality"]["warnings"], "itcUnavailable"> };
  };
  results: ReconResponse;
  savedAt: string;
};
const { importRun: runKey, importSource: sourceKey } = workspaceTabKeys;
const runChanged = "kosh-import-run-changed";
const maxStorageBytes = 2 * 1024 * 1024;
let memory: { owner: string; run: Run; memoryOnly: boolean } | undefined;

if (typeof window !== "undefined") window.addEventListener(tallySignOutEvent, () => { memory = undefined; });

function snapshot(plan: Run["plan"], results: ReconResponse, savedAt: string): Run {
  return { plan: { buyerGstin: plan.buyerGstin, body: { return_period: plan.body.return_period },
    quality: { warnings: { itcUnavailable: plan.quality.warnings.itcUnavailable } }, sources: plan.sources }, results, savedAt };
}

export function saveRun({ plan, response }: { plan: ReconPlan; response: ReconResponse }, token: string) {
  storeRun(snapshot(plan, response, new Date().toISOString()), token);
}

function storeRun(run: Run, token: string) {
  const owner = scope(token);
  const entry = { owner, run, memoryOnly: true };
  memory = entry;
  try {
    sessionStorage.removeItem(runKey);
    const value = JSON.stringify({ owner, run });
    if (value.length * 2 <= maxStorageBytes) {
      sessionStorage.setItem(runKey, value);
      entry.memoryOnly = false;
    }
  } catch { /* The tab can continue with the in-memory run. */ }
  window.dispatchEvent(new Event(runChanged));
}

function validRows(rows: unknown): rows is ImportInvoice[] {
  return Array.isArray(rows) && rows.length <= MAX_INVOICES && rows.every(row =>
    row && [row.gstin, row.invNo, row.row, row.pos].every(value => typeof value === "string") &&
    [row.taxablePaise, row.taxPaise].every(Number.isSafeInteger) &&
    [row.name, row.date].every(value => value === undefined || typeof value === "string") &&
    (row.heads === undefined || [row.heads?.igst, row.heads?.cgst, row.heads?.sgst].every(Number.isSafeInteger)));
}

function parseRun(data: WorkspaceData): Run | undefined {
  const { plan, results, savedAt } = data as Partial<Run>;
  if (!plan || !results || typeof savedAt !== "string" || !Number.isFinite(Date.parse(savedAt)) ||
      typeof plan.buyerGstin !== "string" || typeof plan.body?.return_period !== "string" ||
      !Number.isSafeInteger(plan.quality?.warnings?.itcUnavailable) ||
      !validRows(plan.sources?.purchases) || !validRows(plan.sources?.gstr2b) ||
      (plan.sources.carried !== undefined && !validRows(plan.sources.carried)) ||
      (results.carried !== undefined && (!Array.isArray(results.carried) || results.carried.some(row => row?.matched && typeof row.matched.pos !== "string"))) ||
      !Array.isArray(results.rows) || results.rows.some(row => row?.matched && typeof row.matched.pos !== "string") ||
      (Array.isArray(results.unmatched_2b) && results.unmatched_2b.some(row => row && typeof row.pos !== "string"))) return;
  try {
    mapReconResponse(results, plan);
    return snapshot(plan, results, savedAt);
  } catch { return undefined; }
}

export function useImportRun() {
  const [entry, setEntry] = useState<typeof memory>();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    function read() {
      const session = currentSession();
      if (session) {
        const owner = scope(session.token);
        if (memory?.owner === owner) setEntry(memory);
        else {
          memory = undefined;
          try {
            const saved = JSON.parse(sessionStorage.getItem(runKey) ?? "null");
            const run = saved?.owner === owner && saved.run
              ? parseRun(saved.run.results ? saved.run : { ...saved.run, results: saved.run.response, savedAt: "1970-01-01T00:00:00.000Z" })
              : undefined;
            if (run) {
              memory = { owner, run, memoryOnly: false };
              setEntry(memory);
            } else setEntry(undefined);
          } catch { setEntry(undefined); }
        }
      } else setEntry(undefined);
      setReady(true);
    }
    read();
    window.addEventListener("focus", read);
    window.addEventListener(runChanged, read);
    window.addEventListener(tallySignOutEvent, read);
    return () => {
      window.removeEventListener("focus", read);
      window.removeEventListener(runChanged, read);
      window.removeEventListener(tallySignOutEvent, read);
    };
  }, []);
  const result = useMemo(() => {
    try { return entry && mapReconResponse(entry.run.results, entry.run.plan); } catch { return undefined; }
  }, [entry]);
  const workspace = useWorkspace({ feature: "saveImports", kind: "import_run", id: "latest" }, entry?.run, run => {
    const session = currentSession();
    if (session) storeRun(run, session.token);
  }, parseRun, { ready });
  return { result, ready, memoryOnly: entry?.memoryOnly, plan: entry?.run?.plan, workspace };
}

export function readDataSource() {
  try { return sessionStorage.getItem(sourceKey) === "mine"; } catch { return false; }
}

export function saveDataSource(mine: boolean) {
  try { sessionStorage.setItem(sourceKey, mine ? "mine" : "demo"); } catch {}
}
