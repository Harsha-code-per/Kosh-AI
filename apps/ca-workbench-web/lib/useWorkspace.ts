"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { currentSession } from "./session";
import { tallySignOutEvent } from "./tallyFlow";
import { debouncedWriter, scopeKey, workspaceApi, WorkspaceError, workspaceHydration, workspaceJson,
  type WorkspaceData, type WorkspaceErrorKey, type WorkspaceKind } from "./workspace";
import { readWorkspacePref, writeWorkspacePref, type WorkspacePref } from "./workspacePrefs";

type Target = { feature: WorkspacePref; kind: WorkspaceKind; id: string };
type Status = { saving?: boolean; savedAt?: string; error?: WorkspaceErrorKey; action?: "load" | "save" | "delete" };
type Phase = "idle" | "loading" | "ready" | "conflict" | "loadError";
const writes = new Map<string, Promise<void>>();

function trackWrite(key: string, write: Promise<void>) {
  writes.set(key, write);
  const clear = () => { if (writes.get(key) === write) writes.delete(key); };
  void write.then(clear, clear);
}

export function useWorkspace<T extends WorkspaceData>(
  { feature, kind, id }: Target,
  local: T | undefined,
  restore: (data: T) => void,
  parse: (data: WorkspaceData) => T | undefined,
  { ready = true, writable = true, initial }: { ready?: boolean; writable?: boolean; initial?: T } = {},
) {
  const [token, setToken] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState<Status>({});
  const [phase, setPhase] = useState<Phase>("idle");
  const [restored, setRestored] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [attempt, retryLoad] = useState(0);
  const [saved, setSaved] = useState<{ data: T; updatedAt: string }>();
  const wanted = useRef(false);
  const permission = useRef(0);
  const revision = useRef(0);
  const scheduled = useRef<string | undefined | null>(null);
  const candidate = local ?? initial;
  const latest = useRef({ local, candidate, restore, parse });
  const localJson = useMemo(() => workspaceJson(candidate), [candidate]);
  const key = scopeKey(token) + kind + "/" + id;

  useEffect(() => { latest.current = { local, candidate, restore, parse }; }, [local, candidate, restore, parse]);

  const writer = useMemo(() => debouncedWriter(async ({ data, version, consent }: { data: T; version: number; consent: number }) => {
    if (!wanted.current || consent !== permission.current) return;
    try {
      if (currentSession()?.token !== token) throw new WorkspaceError("signIn");
      const info = await workspaceApi(token).put(kind, id, data);
      if (revision.current === version) setStatus({ savedAt: info.updated_at });
    } catch (error) {
      if (revision.current === version) setStatus({ error: errorKey(error), action: "save" });
    }
  }), [token, kind, id]);

  useEffect(() => {
    const sessionToken = currentSession()?.token ?? "";
    wanted.current = readWorkspacePref(sessionToken, feature);
    setToken(sessionToken);
    setEnabled(wanted.current);
    function signedOut() {
      wanted.current = false;
      permission.current++;
      revision.current++;
      setToken("");
      setEnabled(false);
      setStatus({});
      setRestored(false);
      setSaved(undefined);
      setPhase("idle");
    }
    window.addEventListener(tallySignOutEvent, signedOut);
    return () => window.removeEventListener(tallySignOutEvent, signedOut);
  }, [feature]);

  useEffect(() => {
    if (!token) return;
    function flush() {
      if (!wanted.current || currentSession()?.token !== token) { writer.cancel(); return; }
      trackWrite(key, writer.flush());
    }
    function visibility() { if (document.visibilityState === "hidden") flush(); }
    function preferenceChanged(event: StorageEvent) {
      if (event.key !== null && event.key !== scopeKey(token) + feature) return;
      const next = readWorkspacePref(token, feature);
      if (next !== wanted.current) toggle(next);
    }
    window.addEventListener("pagehide", flush);
    window.addEventListener("storage", preferenceChanged);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      flush();
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("storage", preferenceChanged);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [feature, key, token, writer]);

  useEffect(() => {
    if (!ready || !enabled || !token) return;
    let active = true;
    const consent = permission.current;
    setPhase("loading");
    setStatus({});
    void (async () => {
      try {
        await writes.get(key);
        if (!active || consent !== permission.current) return;
        if (currentSession()?.token !== token) throw new WorkspaceError("signIn");
        const doc = await workspaceApi(token).get(kind, id);
        if (!active || consent !== permission.current) return;
        if (currentSession()?.token !== token) throw new WorkspaceError("signIn");
        const data = doc ? latest.current.parse(doc.data) : undefined;
        if (doc && !data) throw new WorkspaceError("invalid");
        const choice = workspaceHydration(latest.current.local, data);
        scheduled.current = workspaceJson(data);
        if (doc && data) {
          setStatus({ savedAt: doc.updated_at });
          if (choice === "conflict") {
            setSaved({ data, updatedAt: doc.updated_at });
            setPhase("conflict");
            return;
          }
          if (choice === "restore") {
            latest.current.restore(data);
            setRestored(true);
          }
        }
        setPhase("ready");
      } catch (error) {
        if (!active || consent !== permission.current) return;
        setStatus({ error: errorKey(error), action: "load" });
        setPhase("loadError");
      }
    })();
    return () => { active = false; };
  }, [attempt, enabled, id, key, kind, ready, token]);

  function schedule(data: T) {
    setStatus({ saving: true });
    writer.schedule({ data, version: ++revision.current, consent: permission.current });
  }

  useEffect(() => {
    if (!enabled || !wanted.current || phase !== "ready" || deleting) return;
    if (!writable) {
      writer.cancel();
      scheduled.current = null;
      revision.current++;
      setStatus({});
    } else if (latest.current.candidate && localJson !== scheduled.current) {
      scheduled.current = localJson;
      schedule(latest.current.candidate);
    }
  }, [deleting, enabled, localJson, phase, writable, writer]);

  function toggle(next: boolean) {
    wanted.current = next;
    permission.current++;
    revision.current++;
    writeWorkspacePref(token, feature, next);
    writer.cancel();
    setEnabled(next);
    setSaved(undefined);
    setStatus(previous => ({ savedAt: previous.savedAt }));
    setRestored(false);
    setPhase("idle");
  }

  async function remove() {
    toggle(false);
    setDeleting(true);
    const consent = permission.current;
    const beforeDelete = writes.get(key);
    const deletion = (async () => {
      try {
        await beforeDelete;
        await writer.flush();
        if (currentSession()?.token !== token) throw new WorkspaceError("signIn");
        await workspaceApi(token).remove(kind, id);
        if (consent === permission.current) setStatus({});
      } catch (error) {
        if (consent === permission.current) setStatus({ error: errorKey(error), action: "delete" });
      } finally {
        setDeleting(false);
      }
    })();
    trackWrite(key, deletion);
  }

  return {
    enabled, toggle, signedIn: !!token, status, restored, deleting,
    loading: phase === "loading",
    conflict: phase === "conflict",
    useSaved() {
      if (!saved) return;
      latest.current.restore(saved.data);
      setStatus({ savedAt: saved.updatedAt });
      setRestored(true);
      setSaved(undefined);
      setPhase("ready");
    },
    keepTab() { setSaved(undefined); setPhase("ready"); },
    remove,
    retry() {
      if (status.action === "delete") return void remove();
      if (status.action === "load") return retryLoad(count => count + 1);
      if (writable && candidate) schedule(candidate);
    },
  };
}

function errorKey(error: unknown): WorkspaceErrorKey {
  return error instanceof WorkspaceError ? error.key : "offline";
}
