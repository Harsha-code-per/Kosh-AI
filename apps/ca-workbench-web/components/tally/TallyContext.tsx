"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { usePathname } from "next/navigation";
import { tallyApi, type Batch, type Bill, type Draft, type Staged } from "../../lib/tallyApi";
import { emptyTallyDrafts, readTallyDrafts, tallyCachePrefix, tallyStatusText, writeTallyDrafts, type TallyDrafts, type TallyMode } from "../../lib/tallyDrafts";
import { clearToken, getToken, setToken, tallySignOutEvent } from "../../lib/tallyFlow";
import { useTallyResource } from "./useTallyResource";
import { roleOf } from "../../lib/access";
import { currentSession } from "../../lib/session";

function batchMetadata({ batch_id, sha256, status, company, kind, summary, ack, created_at }: Batch): Batch {
  return { batch_id, sha256, status, company, kind, summary, ack, created_at };
}

function useTallyWorkspace() {
  const path = usePathname();
  const [ready, setReady] = useState(false);
  const [token, updateToken] = useState("");
  const [drafts, setDrafts] = useState(emptyTallyDrafts);
  const [tenant, setTenant] = useState("");
  const [billFile, setBillFile] = useState<File>();
  const [pairing, setPairing] = useState<{ code: string; expiresAt: number }>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const notice = useRef<HTMLDivElement>(null);
  const generation = useRef(0);
  const session = generation.current;
  const { mode, setup, batch, statement } = drafts;
  const [owner, setOwner] = useState(false);
  // An owner cannot open Tally setup to switch modes, and the bills waiting for them live on the server: always use their token.
  const auth = mode === "connected" || owner ? token : "";
  const locked = !ready || busy || (mode === "connected" && !auth);

  useEffect(() => {
    const storedToken = getToken();
    updateToken(storedToken);
    setOwner(roleOf(currentSession()?.user?.role ?? undefined) === "OWNER");
    setDrafts(readTallyDrafts(storedToken));
    setReady(true);

    function signedOut() {
      generation.current++;
      updateToken("");
      setDrafts(emptyTallyDrafts());
      setTenant("");
      setBillFile(undefined);
      setPairing(undefined);
      setBusy(false);
      setMessage("");
      setError(false);
    }
    window.addEventListener(tallySignOutEvent, signedOut);
    return () => {
      generation.current++;
      window.removeEventListener(tallySignOutEvent, signedOut);
    };
  }, []);

  useEffect(() => {
    if (ready && session === generation.current) writeTallyDrafts(token, drafts);
  }, [ready, token, drafts, session]);

  useEffect(() => {
    if (!pairing) return;
    const timer = setTimeout(() => {
      setPairing(undefined);
      setMessage("Pairing code expired. Create a new code if needed.");
    }, Math.max(0, pairing.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [pairing]);

  const prefix = tallyCachePrefix(auth);
  const needsLedgers = path === "/tally/setup" || (path === "/tally/bank" && !!statement?.drafts.length);
  const loadPack = useCallback(() => tallyApi.starterPack(setup.business_type, setup.state_code), [setup.business_type, setup.state_code]);
  const loadLedgers = useCallback(async () => (await tallyApi.ledgers(auth)).ledgers, [auth]);
  const loadBatches = useCallback(async () => (await tallyApi.batches(auth)).batches, [auth]);
  const loadBridges = useCallback(async () => (await tallyApi.bridges(auth)).bridges, [auth]);
  const pack = useTallyResource(`tally:starter-pack:${setup.business_type}:${setup.state_code}`, loadPack, ready && needsLedgers);
  const ledgers = useTallyResource(prefix + "ledgers", loadLedgers, !!auth && needsLedgers);
  const batches = useTallyResource(prefix + "batches", loadBatches, !!auth);
  const bridges = useTallyResource(prefix + "bridges", loadBridges, !!auth && path === "/tally/connection");

  const patchDrafts = useCallback((patch: Partial<TallyDrafts>) => {
    if (session === generation.current) setDrafts(current => ({ ...current, ...patch }));
  }, [session]);

  const selectBatch = useCallback((selected: Batch) => {
    patchDrafts({ selected: batchMetadata(selected) });
  }, [patchDrafts]);

  const updateBillInput = useCallback(({ text, file, bill }: { text: string; file?: File; bill?: Bill }) => {
    if (session !== generation.current) return;
    setBillFile(file);
    patchDrafts({ billText: text, bill });
  }, [patchDrafts, session]);
  const updatePairing = useCallback((value: typeof pairing) => {
    if (session === generation.current) setPairing(value);
  }, [session]);

  async function run(action: () => Promise<string>, focus: RefObject<HTMLDivElement | null> = notice) {
    setBusy(true); setMessage(""); setError(false);
    try {
      const message = await action();
      if (session === generation.current) setMessage(message);
    } catch (error) {
      if (session === generation.current) {
        setError(true);
        setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
      }
      focus = notice;
    } finally {
      if (session === generation.current) {
        setBusy(false);
        requestAnimationFrame(() => (focus.current ?? notice.current)?.focus());
      }
    }
  }

  function changeMode(next: TallyMode) {
    if (next === mode) return;
    generation.current++;
    setDrafts({ ...emptyTallyDrafts(), setup, mode: next, modeChosen: true });
    setBillFile(undefined);
    setPairing(undefined);
    setMessage("");
    setError(false);
  }

  async function signIn(key: string) {
    const response = await tallyApi.devToken(tenant.trim(), key);
    if (session === generation.current) {
      setToken(response.token);
      updateToken(response.token);
    }
    return "Signed in for this tab. The temporary token lasts up to 12 hours.";
  }

  const { update: updateBatchList, refresh: refreshBatches } = batches;
  const updateBatch = useCallback((selected: Batch) => {
    if (session !== generation.current) {
      void refreshBatches(true);
      return;
    }
    selectBatch(selected);
    const item = batchMetadata(selected);
    updateBatchList(current => {
      if (!current) return [item];
      return current.some(batch => batch.batch_id === selected.batch_id)
        ? current.map(batch => batch.batch_id === selected.batch_id ? item : batch)
        : [item, ...current];
    });
    void refreshBatches(true);
  }, [session, selectBatch, updateBatchList, refreshBatches]);

  function staged(result: Staged, kind: "vouchers" | "masters") {
    updateBatch({ batch_id: result.batch_id, sha256: result.payload_sha256, status: result.status, summary: result.summary, company: setup.company.trim(), kind });
  }

  function addDrafts(drafts: Draft[]) {
    if (batch.length + drafts.length > 500) throw new Error("A batch can contain at most 500 entries. Send or remove some entries first.");
    patchDrafts({ batch: [...batch, ...drafts] });
  }

  return {
    drafts, patchDrafts, auth, owner, ready, locked, busy, notice, message, error, run,
    changeMode, tenant, setTenant, signIn, signOut: () => clearToken(token), pack, ledgers, batches, bridges,
    selectBatch, updateBatch, staged, addDrafts, billFile, setBillInput: updateBillInput, pairing, setPairing: updatePairing,
  };
}

const TallyContext = createContext<ReturnType<typeof useTallyWorkspace> | null>(null);

export function useTally() {
  const tally = useContext(TallyContext);
  if (!tally) throw new Error("Tally pages require the Tally provider");
  return tally;
}

export function TallyProvider({ children }: { children: ReactNode }) {
  const tally = useTallyWorkspace();
  const { auth, drafts: { mode, setup }, batches, busy, error, message, notice } = tally;
  const status = useMemo(() => tallyStatusText(mode, !!auth, setup.company, batches.data), [mode, auth, setup.company, batches.data]);
  return <TallyContext.Provider value={tally}>
    <div className="tally-assistant">
      <div className="tally-status" role="region" aria-label="Tally status">
        <span className="chip neutral">{status.connection}</span>
        {!tally.owner && <strong>{status.company}</strong>}
        <span role="status">{batches.loading ? "Checking approvals…" : status.approvals}</span>
        <span>{status.notice}</span>
      </div>
      <div className={`tally-notice ${error ? "tally-error" : ""}`} ref={notice} tabIndex={-1} aria-live="polite" role="status">{busy ? "Working…" : message}</div>
      {children}
    </div>
  </TallyContext.Provider>;
}
