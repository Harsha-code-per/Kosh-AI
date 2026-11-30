import { useEffect, useMemo, useState } from "react";
import { scope } from "../cache.ts";
import { currentSession } from "../session.ts";
import type { ReconPlan } from "./plan.ts";
import { mapReconResponse, type ReconResponse } from "./results.ts";

type Run = { plan: ReconPlan; response: ReconResponse };
const runKey = "kw-import-run";
const sourceKey = "kw-import-source";
const maxStorageBytes = 2 * 1024 * 1024;
let memory: { owner: string; run: Run; memoryOnly: boolean } | undefined;

export function saveRun(run: Run, token: string) {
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
          try {
            const saved = JSON.parse(sessionStorage.getItem(runKey) ?? "null");
            if (saved?.owner === owner) {
              memory = { ...saved, memoryOnly: false };
              setEntry(memory);
            } else setEntry(undefined);
          } catch { setEntry(undefined); }
        }
      } else setEntry(undefined);
      setReady(true);
    }
    read();
    window.addEventListener("focus", read);
    return () => window.removeEventListener("focus", read);
  }, []);
  const result = useMemo(() => {
    try { return entry && mapReconResponse(entry.run.response, entry.run.plan); } catch { return undefined; }
  }, [entry]);
  return { result, ready, memoryOnly: entry?.memoryOnly, plan: entry?.run?.plan };
}

export function readDataSource() {
  try { return sessionStorage.getItem(sourceKey) === "mine"; } catch { return false; }
}

export function saveDataSource(mine: boolean) {
  try { sessionStorage.setItem(sourceKey, mine ? "mine" : "demo"); } catch {}
}
