"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo } from "react";
import { tallyApi } from "../../lib/tallyApi";
import { tallyEmptyAction } from "../../lib/tallyDrafts";
import { batchTotals, rupees } from "../../lib/tallyFlow";
import { useTally } from "./TallyContext";
import { DraftTable, Flags } from "./TallyDraftView";
import { TallySkeleton } from "./TallySkeleton";
import { download } from "./downloadTallyXml";

const ApprovalPanel = dynamic(() => import("./ApprovalPanel").then(module => module.ApprovalPanel), {
  loading: () => <TallySkeleton label="Loading approval and delivery…" />,
});

export function TallyApprovals() {
  const { drafts: { batch, mode, setup }, patchDrafts, auth, busy, locked, ready, run, staged } = useTally();
  const companyValid = !!setup.company.trim();
  const { total, rows } = useMemo(() => ({
    total: batchTotals(batch),
    rows: batch.map(draft => ({ draft, amount: rupees(batchTotals([draft]).total) })),
  }), [batch]);
  const emptyAction = tallyEmptyAction("approvals", mode, !!auth, setup.company);

  return <>
    <div className="page-heading"><h1>Tally approvals</h1></div>
    <section className="panel tally-step" aria-labelledby="review-title"><h2 id="review-title">Review and send</h2><p>{batch.length} entries · Total {rupees(total.total)} · Debit {rupees(total.debit)} / Credit {rupees(total.credit)} (the two sides must match).</p>{batch.length ? <ul className="tally-list">{rows.map(({ draft, amount }, index) => <li key={index}><strong>{draft.date} · {draft.party || draft.vtype} · {amount}</strong><p>{draft.plain || draft.narration}</p><details><summary>Review entry {index + 1}</summary><DraftTable draft={draft} /><Flags flags={draft.flags} /></details><button disabled={busy} onClick={() => run(async () => { patchDrafts({ batch: batch.filter((_, i) => i !== index) }); return `Entry ${index + 1} removed from your unsent batch.`; })}>Remove<span className="sr-only"> entry {index + 1}</span></button></li>)}</ul> : <p>Your batch is empty. Add a text entry or ready bank rows. {emptyAction && <Link href={emptyAction.href}>{emptyAction.label}</Link>}</p>}
      {mode === "demo" ? <><button className="primary" disabled={locked || !batch.length || !companyValid} onClick={() => run(async () => { const response = await tallyApi.voucherXml({ company: setup.company.trim(), drafts: batch }); download(response.xml, "tally-vouchers.xml"); return `Tally file downloaded with ${response.count} entries.`; })}>Download Tally file</button><p>Import this file in Tally via Import Data &gt; Vouchers. Check it in a test company first.</p></> : <><button className="primary" disabled={locked || !batch.length || !companyValid || total.debit !== total.credit} onClick={() => run(async () => { staged(await tallyApi.stage({ company: setup.company.trim(), drafts: batch }, auth), "vouchers"); patchDrafts({ batch: [] }); return "Batch staged below. Review the content, then approve or reject it."; })}>Stage for approval</button>{auth && <ApprovalPanel token={auth} />}</>}{!companyValid && <p>Enter your company name in <Link href="/tally/setup#setup-title">Tally setup</Link> to download or send.</p>}
    </section>
    {ready && mode === "demo" && <p>To stage and approve batches for your bridge, <Link href="/tally/setup#mode-title">choose Connected</Link>.</p>}
  </>;
}
