"use client";

import type { ReactNode } from "react";
import { TallyProvider } from "../../components/tally/TallyContext";
import { SharedPage } from "../../components/app/SharedPage";
import "./tally.css";

export default function TallyLayout({ children }: { children: ReactNode }) {
  // The owner approves entries and pairs their own Tally PC (setup, connection), so they need the provider too.
  return <SharedPage owner={() => <TallyProvider><div className="tally-assistant">{children}</div></TallyProvider>}
    staff={() => <TallyProvider>{children}</TallyProvider>} />;
}
