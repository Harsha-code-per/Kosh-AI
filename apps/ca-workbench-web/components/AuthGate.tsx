"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { currentSession, endSession } from "../lib/session";
import { canOpen, homeFor, isPublic, roleOf } from "../lib/access";
import { useWorkbenchLanguage } from "../lib/assistantContext";
import { WORKBENCH } from "../lib/workbenchText";

const DENIED_KEY = "kosh-denied";

/** The API enforces roles and tenants; this gate only decides what to show: signed out goes to sign-in, a page outside your role goes to your home. */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const path = usePathname(), router = useRouter(), { lang } = useWorkbenchLanguage();
  const publicPage = isPublic(path);
  const [allowed, setAllowed] = useState(false), [denied, setDenied] = useState(false);
  useEffect(() => {
    const check = () => {
      const session = currentSession(), role = roleOf(session?.user?.role);
      if (session && !role) endSession();                 // an old or unknown role: sign in again rather than guess what to show
      const ok = !!role && canOpen(role, path);
      setAllowed(ok);
      if (ok) { try { setDenied(!!sessionStorage.getItem(DENIED_KEY)); sessionStorage.removeItem(DENIED_KEY); } catch { /* storage blocked */ } return; }
      if (publicPage) return;
      if (!role) { router.replace("/signin"); return; }
      try { sessionStorage.setItem(DENIED_KEY, path); } catch { /* storage blocked: still redirect */ }
      router.replace(homeFor(role));
    };
    check();
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, [path, publicPage, router]);
  if (publicPage) return <>{children}</>;
  if (allowed) return <>{denied && <p className="role-denied" role="status">{WORKBENCH[lang].deniedPage}</p>}{children}</>;
  return <section className="empty" role="status"><h1>Checking your sign-in...</h1><p>You will be taken to the sign-in page if you are not signed in.</p></section>;
}
