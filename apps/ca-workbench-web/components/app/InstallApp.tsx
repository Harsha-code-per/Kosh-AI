"use client";
import { useEffect, useState } from "react";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
const OFFERED = "kosh-install-offered";
let pending: InstallPrompt | null = null;      // the browser fires its offer once per load, often on the landing or sign-in page

/** In the root layout, so it runs on every page: registers the service worker (production only) and keeps the browser's install offer for later. */
export function PwaSetup() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => { /* the app still works online */ });
    const offer = (event: Event) => { event.preventDefault(); pending = event as InstallPrompt; window.dispatchEvent(new Event(OFFERED)); };
    const done = () => { pending = null; window.dispatchEvent(new Event(OFFERED)); };
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", done);
    return () => { window.removeEventListener("beforeinstallprompt", offer); window.removeEventListener("appinstalled", done); };
  }, []);
  return null;
}

/** "Install app" in the sidebar, shown only while the browser offers installation (not on iOS, not once installed). */
export function InstallApp({ label, slim }: { label: string; slim: boolean }) {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);      // filled after mount, so the first render matches the server
  useEffect(() => {
    const sync = () => setPrompt(pending);
    sync(); window.addEventListener(OFFERED, sync);
    return () => window.removeEventListener(OFFERED, sync);
  }, []);
  if (!prompt) return null;
  return <button type="button" className="side-link side-action" data-tip={slim ? label : undefined}
    onClick={async () => { await prompt.prompt(); await prompt.userChoice; pending = null; setPrompt(null); }}>
    <svg className="icon" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M10 3v9M6 8l4 4 4-4M4 16h12" /></svg>
    <span className="side-label">{label}</span>
  </button>;
}
