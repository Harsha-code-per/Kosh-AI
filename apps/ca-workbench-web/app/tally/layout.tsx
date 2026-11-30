import type { ReactNode } from "react";
import { TallyProvider } from "../../components/tally/TallyContext";
import "./tally.css";

export default function TallyLayout({ children }: { children: ReactNode }) {
  return <TallyProvider>{children}</TallyProvider>;
}
