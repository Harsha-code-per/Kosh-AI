"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef } from "react";
import { tallyApi } from "../../lib/tallyApi";
import { useTally } from "./TallyContext";
import { AiChip, DraftTable, Flags, suspense } from "./TallyDraftView";
import { TallySkeleton } from "./TallySkeleton";

const BillReader = dynamic(() => import("./BillReader").then(module => module.BillReader), {
  loading: () => <TallySkeleton label="Loading bill reader…" />,
});

const examples = ["Paid 25000 rent to Sharma by cheque yesterday", "Received 40k from Rao Traders by UPI", "Bought goods 50000 plus 18% GST from Gupta Traders", "Paid 18000 salary by bank", "Withdrew 5000 from bank for cash"];
const glossary = {
  Ledger: "A named place in your books for one kind of money or activity, such as rent, cash or a customer. A Tally group collects similar ledgers together.",
  Voucher: "One recorded transaction in Tally, such as a payment or a sale.",
  Debit: "One side of a book entry. It usually increases cash, things you own or costs, and reduces money you owe or income.",
  Credit: "The other side of a book entry. It usually reduces cash, things you own or costs, and increases money you owe or income. Every entry has equal debit and credit totals.",
  GSTIN: "The 15-character identification number of a business registered for Goods and Services Tax (GST). Check a supplier's number on their bill.",
  ITC: "Input tax credit: GST you paid on eligible business purchases that may reduce the GST you owe. Some purchases cannot qualify.",
  TDS: "Tax deducted at source: tax you may need to hold back from certain payments and pay to the government.",
  Bridge: "The small program on your Tally computer that collects approved entries from Kosh AI and sends them to Tally.",
};

export function TallyEntry() {
  const { drafts: { text, entry, setup, batch }, patchDrafts, auth, locked, run, addDrafts } = useTally();
  const entryResult = useRef<HTMLDivElement>(null);

  return <>
    <section className="page-heading"><div><p className="eyebrow">YOUR EVERYDAY BOOKS</p><h1>Tally Assistant<span className="title-dot">.</span></h1><p className="muted">Tell us what happened. Check the draft. Decide what reaches your books.</p></div></section>
    <section className="panel tally-step" aria-labelledby="entry-title"><h2 id="entry-title">Tell us what happened</h2><AiChip ai={entry?.ai} /><p>Use ordinary words: who, how much, when, and how you paid. GST means Goods and Services Tax.</p><div className="tally-actions">{examples.map(example => <button className="tally-example" disabled={locked} key={example} onClick={() => { patchDrafts({ text: example, entry: null }); }}>{example}</button>)}</div><label>What happened?<textarea value={text} maxLength={1000} rows={4} disabled={locked} onChange={e => { patchDrafts({ text: e.target.value, entry: null }); }} placeholder="For example: Paid 25000 rent to Sharma by cheque yesterday" /></label><button className="primary" disabled={locked || !text.trim()} onClick={() => run(async () => { patchDrafts({ entry: null }); const response = await tallyApi.entry(text.trim(), setup.state_code, auth); patchDrafts({ entry: response }); return response.draft ? "Your draft is ready below. Check it before adding." : "We need a little more detail. Answer the questions in your description and try again."; }, entryResult)}>Understand this</button>
      <div ref={entryResult} tabIndex={-1} aria-live="polite">{entry ? <div className="tally-subpanel">{entry.draft ? <><p><strong>{entry.plain || entry.interpretation || "Review this draft entry."}</strong></p><DraftTable draft={entry.draft} /><Flags flags={[...entry.flags, ...entry.draft.flags]} /><button disabled={locked || suspense(entry.draft)} onClick={() => run(async () => { addDrafts([entry.draft!]); patchDrafts({ entry: null }); return "Entry added to your batch in Review and send."; })}>Add to my batch</button>{suspense(entry.draft) && <p>Suspense A/c means we could not choose a category. Add more detail and try again.</p>}</> : <><h3>A little more detail, please</h3>{entry.questions.length ? <ul>{entry.questions.map(q => <li key={q}>{q}</li>)}</ul> : <p>No draft could be made. Include the amount, person and payment method.</p>}<Flags flags={entry.flags} /></>}</div> : <p className="muted">Your explanation and draft will appear here.</p>}</div>
      {auth && <BillReader />}
  </section>
    <p><Link href="/tally/approvals">Review and send{batch.length ? ` (${batch.length})` : ""}</Link></p>
  </>;
}
