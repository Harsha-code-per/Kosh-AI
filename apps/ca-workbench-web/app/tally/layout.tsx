"use client";

import type { ReactNode } from "react";
import { TallyProvider } from "../../components/tally/TallyContext";
import { SharedPage } from "../../components/app/SharedPage";
import "./tally.css";

export default function TallyLayout({ children }: { children: ReactNode }) {
  return <SharedPage owner={() => <div className="tally-assistant">{children}</div>}
    staff={() => <TallyProvider>{children}</TallyProvider>} />;
}
