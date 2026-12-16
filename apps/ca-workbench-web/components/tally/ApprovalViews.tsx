"use client";

import Link from "next/link";
import { useState } from "react";
import { useWorkbenchLanguage } from "../../lib/assistantContext";
import { SHARED_PAGE_TEXT } from "../../lib/sharedPageText";
import { tallyApi, type Batch } from "../../lib/tallyApi";
import { paise, rupees } from "../../lib/tallyFlow";
import { useSharedResource } from "../../lib/useSharedResource";
import { SharedPage } from "../app/SharedPage";
import { TallyApprovals } from "./TallyApprovals";

export function ApprovalViews() {
  return <SharedPage owner={(token, role) => <OwnerApprovals key={token} token={token} canDecide={role === "OWNER"} />}
    staff={token => <TallyApprovals key={token} token={token} />} />;
}

function OwnerApprovals({ token, canDecide }: { token: string; canDecide: boolean }) {
  const { lang } = useWorkbenchLanguage();
  const t = SHARED_PAGE_TEXT[lang];
  const { data, state, refresh } = useSharedResource<{ batches: Batch[] }>("tally/batches", token);
  const [busy, setBusy] = useState(false);
  const [decisionFailed, setDecisionFailed] = useState(false);
  async function decide(batch: Batch, action: "approve" | "reject") {
    setBusy(true);
    setDecisionFailed(false);
    try {
      if (action === "approve") await tallyApi.approve(batch.batch_id, batch.sha256, token);
      else await tallyApi.reject(batch.batch_id, token);
      refresh();
    } catch {
      setDecisionFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return <div lang={lang}>
    <header className="page-heading"><h1>{canDecide ? t.ownerBills : t.tally}</h1><button onClick={refresh} disabled={busy || state === "loading"}>{t.retry}</button></header>
    {canDecide && <section className="panel tally-step" aria-labelledby="owner-approvals-lead">
      <p id="owner-approvals-lead">{t.ownerBillsLead}</p>
      <p><Link href="/owner/approve">{t.ownerBillsPhoto}</Link></p>
    </section>}
    {state === "loading" && <p role="status">{t.loading}</p>}
    {state === "failed" && <p role="status">{t.failed}</p>}
    {decisionFailed && <p role="alert">{t.decisionFailed}</p>}
    {data?.batches.length === 0 && <p>{t.noBatches}</p>}
    {data?.batches.map(batch => <section key={batch.batch_id} className="panel tally-step">
      <h2>{batch.company} · {batch.kind === "masters" ? t.setup : t.entries}</h2>
      <p className="chip neutral">{t.batch[batch.status]}</p>
      <p>{t.hash} · <code className="tally-code">{batch.sha256}</code></p>
      <ul>{batch.summary.items.map((item, index) => <li key={index}>
        {item.name || [item.date, item.party || item.vtype, item.amount && rupees(paise(item.amount))].filter(Boolean).join(" · ")}
      </li>)}</ul>
      {canDecide && batch.status === "PENDING_APPROVAL" && <div className="tally-actions">
        <button type="button" className="primary" disabled={busy || state !== "ready"} onClick={() => void decide(batch, "approve")}>{t.approve}</button>
        <button type="button" disabled={busy || state !== "ready"} onClick={() => void decide(batch, "reject")}>{t.reject}</button>
      </div>}
    </section>)}
  </div>;
}
