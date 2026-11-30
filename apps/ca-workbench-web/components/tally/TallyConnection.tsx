"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { tallyEmptyAction } from "../../lib/tallyDrafts";
import { useTally } from "./TallyContext";
import { TallySkeleton } from "./TallySkeleton";

const BridgePanel = dynamic(() => import("./BridgePanel").then(module => module.BridgePanel), {
  loading: () => <TallySkeleton label="Loading the Tally bridge…" />,
});

export function TallyConnection() {
  const { auth, ready, drafts: { mode, setup } } = useTally();
  const action = tallyEmptyAction("connection", mode, !!auth, setup.company);
  return <>
    <div className="page-heading"><h1>Tally connection</h1></div>
    <BridgePanel token={auth} company={setup.company}>
      {ready && action && <p><Link href={action.href}>{action.label}</Link> to pair your bridge.</p>}
    </BridgePanel>
  </>;
}
