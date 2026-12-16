"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authApi, needsCode, type DemoAccount, type DemoInfo, type Session } from "../lib/authApi";
import { ApiError } from "../lib/tallyApi";
import { homeFor, roleOf } from "../lib/access";
import { currentSession, saveSession } from "../lib/session";
import { AUTH } from "../lib/authText";
import { AuthPage, useAuthLanguage } from "./auth/AuthPage";

type DemoState = { kind: "checking" } | { kind: "on"; info: DemoInfo } | { kind: "off" } | { kind: "unreachable" };
const clips = [{ src: "/media/signin-1.mp4", poster: "/media/signin-1.jpg" }, { src: "/media/signin-2.mp4", poster: "/media/signin-2.jpg" }];

export function SignIn() {
  const router = useRouter();
  const [lang, setLang] = useAuthLanguage(), t = AUTH[lang];
  const [username, setUsername] = useState(""), [password, setPassword] = useState("");
  const [reveal, setReveal] = useState(false), [demo, setDemo] = useState<DemoState>({ kind: "checking" });
  const [busy, setBusy] = useState(false), [message, setMessage] = useState<"" | "signingIn" | "demoStarting" | "mfaVerifying">(""), [error, setError] = useState("");
  const [challenge, setChallenge] = useState(""), [code, setCode] = useState(""), [recovery, setRecovery] = useState(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const loadDemo = useCallback(() => {
    setDemo({ kind: "checking" });
    authApi.demoInfo()
      .then(info => { if (mounted.current) setDemo(info.enabled ? { kind: "on", info } : { kind: "off" }); })
      .catch(() => { if (mounted.current) setDemo({ kind: "unreachable" }); });
  }, []);
  useEffect(() => { const role = roleOf(currentSession()?.user?.role); if (role) { router.replace(homeFor(role)); return; } loadDemo(); }, [router, loadDemo]);

  async function signIn(name: string, secret: string) {
    setBusy(true); setError(""); setMessage("signingIn");
    try {
      const result = await authApi.login(name, secret);
      if (needsCode(result)) {                       // two-step sign-in: the password was right, now the authenticator code
        if (!mounted.current) return;
        setChallenge(result.mfa_token); setPassword(""); setMessage(""); setBusy(false);
        return;
      }
      finish(result);
    } catch (e) {
      if (!mounted.current) return;
      setError(e instanceof Error ? e.message : t.signInFailed); setMessage(""); setBusy(false);
    }
  }
  function finish(result: Session) {
    saveSession(result.token, result.user);
    const next = result.user.mfa_setup ? "/account/security" : homeFor(roleOf(result.user.role) ?? "OWNER");      // an administrator requires two-step sign-in: set it up first
    router.replace(next);
    setTimeout(() => { if (mounted.current && location.pathname === "/signin") location.assign(next); }, 2500);      // belt and braces: if the in-app navigation does not happen, go there the plain way
  }
  async function verifyCode() {
    setBusy(true); setError(""); setMessage("mfaVerifying");
    try {
      finish(recovery ? await authApi.loginWithRecovery(challenge, code) : await authApi.loginWithCode(challenge, code));
    } catch (e) {
      if (!mounted.current) return;
      if (e instanceof ApiError && e.status === 401 && /too long/.test(e.message)) setChallenge("");      // the 5-minute challenge ran out: back to the password
      setError(e instanceof Error ? e.message : t.signInFailed); setMessage(""); setBusy(false); setCode("");
    }
  }
  function startAgain() { setChallenge(""); setCode(""); setRecovery(false); setError(""); }
  function startDemo({ username: u, password: p }: DemoAccount) {
    if (busy) return;
    setUsername(u); setPassword(p); setReveal(true); setError(""); setBusy(true);
    setMessage("demoStarting");
    setTimeout(() => { if (mounted.current) signIn(u, p); }, 800);      // a moment to see the fields fill in; this never depends on anything that can re-render away
  }

  if (challenge) return <AuthPage lang={lang} onLanguage={setLang} clips={clips}>
    <section className="auth-card" aria-labelledby="mfa-title">
      <p className="auth-eyebrow">{t.eyebrow}</p><h1 id="mfa-title">{t.mfaTitle}</h1><p className="auth-hint">{t.mfaBody}</p>
      <form aria-busy={busy} onSubmit={e => { e.preventDefault(); if (!busy && code.trim()) verifyCode(); }}>
        <label htmlFor="mfa-code">{recovery ? t.mfaRecovery : t.mfaCode}</label>
        {recovery
          ? <input id="mfa-code" autoComplete="off" value={code} onChange={e => setCode(e.target.value)} disabled={busy} required maxLength={20} autoFocus />
          : <input id="mfa-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" value={code} onChange={e => setCode(e.target.value)} disabled={busy} required maxLength={7} autoFocus />}
        <button className="auth-primary" type="submit" disabled={busy || !code.trim()}>{busy ? t.mfaVerifying : t.mfaVerify}</button>
      </form>
      <button type="button" className="auth-link" onClick={() => { setRecovery(!recovery); setCode(""); setError(""); }} disabled={busy}>{recovery ? t.mfaUseApp : t.mfaUseRecovery}</button>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <p className="auth-status" role="status" aria-live="polite">{message ? t[message] : ""}</p>
      <p className="auth-switch"><button type="button" className="auth-link" onClick={startAgain} disabled={busy}>{t.mfaBack}</button></p>
    </section>
  </AuthPage>;

  return <AuthPage lang={lang} onLanguage={setLang} clips={clips}>
    <section className="auth-card" aria-labelledby="signin-title">
      <p className="auth-eyebrow">{t.eyebrow}</p><h1 id="signin-title">{t.signInTitle}</h1><p className="auth-hint">{t.signInBody}</p>
      <div className="auth-demo">
        {demo.kind === "on" && <>
          {(demo.info.accounts ?? [{ role: "OWNER", username: demo.info.username ?? "", password: demo.info.password ?? "" }]).map(account => {      // older API: its one demo account is the owner
            const ca = account.role !== "OWNER";
            return <div className="auth-demo-role" key={account.role}>
              <button type="button" className="auth-demo-button" onClick={() => startDemo(account)} disabled={busy}>{ca ? t.demoCA : t.demoOwner}</button>
              <p className="auth-hint">{ca ? t.demoCAHint : t.demoOwnerHint}</p>
            </div>;
          })}
          <p className="auth-hint">{t.demoHint}</p>
        </>}
        {demo.kind === "checking" && <button type="button" className="auth-demo-button" disabled>{t.demoChecking}</button>}
        {demo.kind === "unreachable" && <><p className="auth-error" role="alert">{t.demoUnavailable}</p><button type="button" onClick={loadDemo} disabled={busy}>{t.retry}</button></>}
        {demo.kind === "off" && <p className="auth-hint">{t.demoOff}</p>}
      </div>
      <p className="auth-or">{t.or}</p>
      <form aria-busy={busy} onSubmit={e => { e.preventDefault(); if (!busy) signIn(username.trim(), password); }}>
        <label htmlFor="signin-user">{t.username}</label>
        <input id="signin-user" autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} disabled={busy} required maxLength={80} />
        <label htmlFor="signin-pass">{t.password}</label>
        <input id="signin-pass" type={reveal ? "text" : "password"} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} disabled={busy} required maxLength={128} />
        <label className="auth-checkbox"><input type="checkbox" checked={reveal} onChange={e => setReveal(e.target.checked)} />{t.showPassword}</label>
        <button className="auth-primary" type="submit" disabled={busy || !username.trim() || !password}>{busy ? t.signingIn : t.signIn}</button>
      </form>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <p className="auth-status" role="status" aria-live="polite">{message ? t[message] : ""}</p>
      <p className="auth-switch">{t.newHere} <Link href="/signup">{t.requestAccess}</Link></p>
    </section>
  </AuthPage>;
}
