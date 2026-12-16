"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authApi, type MfaStatus } from "../../../lib/authApi";
import { useWorkbenchLanguage } from "../../../lib/assistantContext";
import { AUTH } from "../../../lib/authText";
import { currentSession, saveSession } from "../../../lib/session";

type View = { kind: "loading" } | { kind: "error"; message: string } | { kind: "status"; status: MfaStatus }
  | { kind: "enrolling"; secret: string; uri: string } | { kind: "codes"; codes: string[] };

/** Two-step sign-in for the signed-in person: set up with an authenticator app, save recovery codes once, or turn off. */
export function SecuritySettings() {
  const router = useRouter(), { lang } = useWorkbenchLanguage(), t = AUTH[lang];
  const [view, setView] = useState<View>({ kind: "loading" });
  const [code, setCode] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState(""), [copied, setCopied] = useState(false);
  // Read the session once in the browser: confirming replaces it, but "set-up required" must hold until the codes are saved.
  const [who, setWho] = useState<{ token: string; demo: boolean; setup: boolean } | null>(null);
  useEffect(() => { const s = currentSession(); setWho({ token: s?.token ?? "", demo: !!s?.user?.demo, setup: !!s?.user?.mfa_setup }); }, []);
  const token = who?.token ?? "", demo = !!who?.demo, setup = !!who?.setup;

  const load = useCallback(() => {
    if (!who) return;
    if (!token) { router.replace("/signin"); return; }
    if (demo) { setView({ kind: "error", message: t.secDemo }); return; }
    authApi.mfaStatus(token).then(status => setView({ kind: "status", status }))
      .catch(e => setView({ kind: "error", message: e instanceof Error ? e.message : t.secUnavailable }));
  }, [who, token, demo, router, t]);
  useEffect(load, [load]);

  async function run(action: () => Promise<void>) {
    setBusy(true); setError("");
    try { await action(); } catch (e) { setError(e instanceof Error ? e.message : t.secUnavailable); } finally { setBusy(false); setCode(""); }
  }
  const start = () => run(async () => { const r = await authApi.mfaEnroll(token); setView({ kind: "enrolling", secret: r.secret, uri: r.otpauth_uri }); });
  const confirm = () => run(async () => {
    const r = await authApi.mfaConfirm(token, code);
    saveSession(r.token, r.user);                    // a fresh session without the set-up-only restriction
    setWho(w => w && { ...w, token: r.token });
    setView({ kind: "codes", codes: r.recovery_codes });
  });
  const disable = () => run(async () => { await authApi.mfaDisable(token, code); load(); });
  async function copy(codes: string[]) {
    try { await navigator.clipboard.writeText(codes.join("\n")); setCopied(true); } catch { setCopied(false); }
  }
  const codeField = (id: string) => <>
    <input id={id} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} value={code}
      onChange={e => setCode(e.target.value)} disabled={busy} required />
  </>;

  return <div className="compliance security-settings" lang={lang}>
    <header className="page-heading"><h1>{t.secTitle}</h1></header>
    <section className="panel"><div className="panel-body">
      <p>{t.secBody}</p>
      {setup && view.kind !== "codes" && <p className="chip warning" role="status">{t.secRequired}</p>}
      {view.kind === "loading" && <p role="status">…</p>}
      {view.kind === "error" && <p role="alert">{view.message}</p>}
      {view.kind === "status" && (view.status.enabled
        ? <>
          <p><strong>{t.secOn}</strong> {t.secLeft.replace("{n}", String(view.status.recovery_left))}</p>
          {!view.status.required && <form onSubmit={e => { e.preventDefault(); if (!busy) disable(); }}>
            <label htmlFor="sec-disable">{t.secDisableHelp}</label>{codeField("sec-disable")}
            <button type="submit" disabled={busy || !code.trim()}>{t.secDisable}</button>
          </form>}
        </>
        : <><p><strong>{t.secOff}</strong></p><button type="button" className="button-link primary" onClick={start} disabled={busy}>{t.secStart}</button></>)}
      {view.kind === "enrolling" && <form onSubmit={e => { e.preventDefault(); if (!busy) confirm(); }}>
        <p>{t.secKeyHelp}</p>
        <p><code className="security-key" aria-label="setup key">{view.secret.match(/.{1,4}/g)?.join(" ")}</code></p>
        <p><a href={view.uri}>{t.secOpenApp}</a></p>
        <label htmlFor="sec-confirm">{t.secConfirmHelp}</label>{codeField("sec-confirm")}
        <button type="submit" className="button-link primary" disabled={busy || !code.trim()}>{t.secConfirm}</button>
      </form>}
      {view.kind === "codes" && <>
        <h2>{t.secCodesTitle}</h2><p>{t.secCodesBody}</p>
        <ul className="security-codes">{view.codes.map(c => <li key={c}><code>{c}</code></li>)}</ul>
        <button type="button" onClick={() => copy(view.codes)}>{copied ? t.secCopied : t.secCopy}</button>{" "}
        <button type="button" className="button-link primary" onClick={() => { setup ? router.replace("/clients") : load(); }}>{t.secDone}</button>
      </>}
      {error && <p role="alert">{error}</p>}
    </div></section>
  </div>;
}
