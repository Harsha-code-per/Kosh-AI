"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { AuthGate } from "./AuthGate";
import { AppSidebar } from "./AppSidebar";
import { AssistantProvider } from "../lib/assistantContext";
import { AskKosh } from "./assistant/AskKosh";
import { ShieldIcon } from "./app/icons";

/** Public pages bring their own navigation; the workbench keeps its sidebar and sign-in gate. */
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  if (path === "/welcome" || path === "/signin" || path === "/signup") return <>{children}</>;
  const notice = path === "/books" ? "Nothing is filed or sent automatically. Choose when to save your books."
    : path === "/tally" ? "Nothing reaches your Tally until you approve it. Kosh AI cannot file returns."
    : "Sandbox data. This console cannot file returns.";
  return <AssistantProvider>
    <a className="skip-link" href="#main">Skip to content</a>
    <div className="app" data-collapsed={collapsed}>
      <AppSidebar collapsed={collapsed} onCollapsed={setCollapsed} />
      <div className="app-body">
        <div className="sandbox"><ShieldIcon /><span>{notice}</span></div>
        <main id="main"><AuthGate>{children}<AskKosh /></AuthGate></main>
        <footer>Kosh AI · Client approval stays with the client. <span>Demo workspace / October 2026</span></footer>
      </div>
    </div>
  </AssistantProvider>;
}
