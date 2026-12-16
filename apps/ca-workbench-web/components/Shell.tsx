"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { AuthGate } from "./AuthGate";
import { AppSidebar } from "./AppSidebar";
import { FirmClientHeader, FirmClientsProvider } from "./FirmClients";
import { BooksProvider } from "./books/BooksContext";
import { AssistantProvider } from "../lib/assistantContext";
import { AskKosh } from "./assistant/AskKosh";
import { ShieldIcon } from "./app/icons";
import { WORKBENCH } from "../lib/workbenchText";
import { useWorkbenchLanguage } from "../lib/assistantContext";
import { isPublic } from "../lib/access";

/** The honest-scope notice above every workbench page, in the language the user chose. */
function SandboxNotice({ path }: { path: string }) {
  const { lang } = useWorkbenchLanguage(), t = WORKBENCH[lang];
  const text = path.startsWith("/books") ? t.noticeBooks : path.startsWith("/tally") ? t.noticeTally : t.noticeSandbox;
  return <div className="sandbox"><ShieldIcon /><span>{text}</span></div>;
}

/** Public pages bring their own navigation; the workbench keeps its sidebar and sign-in gate. */
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  if (isPublic(path)) return <>{children}</>;
  return <AssistantProvider><FirmClientsProvider>
    <a className="skip-link" href="#main">Skip to content</a>
    <div className="app" data-collapsed={collapsed}>
      <AppSidebar collapsed={collapsed} onCollapsed={setCollapsed} />
      <div className="app-body">
        <SandboxNotice path={path} />
        <FirmClientHeader />
        <main id="main"><AuthGate><BooksProvider>{children}</BooksProvider><AskKosh /></AuthGate></main>
        <footer>Kosh AI · Client approval stays with the client. <span>Demo workspace / October 2026</span></footer>
      </div>
    </div>
  </FirmClientsProvider></AssistantProvider>;
}
