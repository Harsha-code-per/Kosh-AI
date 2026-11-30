"use client";

import Link from "next/link";
import { useMemo, useRef } from "react";
import { invalidate } from "../../lib/cache";
import { tallyCachePrefix } from "../../lib/tallyDrafts";
import { tallyApi, type Draft, type Statement } from "../../lib/tallyApi";
import { bankNeedsCheck as needsCheck, batchTotals, paise, rupees, sampleBankCsv, setLedger } from "../../lib/tallyFlow";
import { useTally } from "./TallyContext";
import { AiChip, Flags, suspense } from "./TallyDraftView";
import { TallySkeleton } from "./TallySkeleton";

const rowLedger = (draft: Draft) => draft.lines.find(line => line.ledger !== "Bank Account")?.ledger ?? draft.lines[0]?.ledger ?? "";

export function TallyBank() {
  const { drafts: { batch, mode, remember, setup, statement }, patchDrafts, auth, locked, run, addDrafts, pack, ledgers } = useTally();
  const bankResult = useRef<HTMLDivElement>(null);
  const { data: starterPack } = pack;
  const { data: knownLedgers } = ledgers;

  const { bankTotals, ready } = useMemo(() => {
    const drafts = statement?.drafts ?? [];
    return { bankTotals: batchTotals(drafts), ready: drafts.filter(draft => !needsCheck(draft)) };
  }, [statement]);
  const rows = useMemo(() => {
    const options = [...new Set([...(starterPack?.ledgers ?? []), ...(knownLedgers ?? [])].map(ledger => ledger.name))];
    return (statement?.drafts ?? []).map(draft => {
      const current = rowLedger(draft);
      const categories = options.includes(current) ? options : [...options, current];
      return { draft, current, categories, amount: rupees(batchTotals([draft]).total) };
    });
  }, [statement, starterPack, knownLedgers]);

  function setStatement(statement: Statement) { patchDrafts({ statement }); }

  async function readStatement(csv: string) {
    if (!csv.trim()) throw new Error("The statement is empty. Choose a CSV with transaction rows.");
    if (new Blob([csv]).size > 500 * 1024) throw new Error("Choose a CSV no larger than 500 KB.");
    const response = await tallyApi.statement(csv, setup.state_code, auth);
    patchDrafts({ statement: response, remember: {} });
    return `${response.drafts.length} statement rows prepared. Check the categories below.`;
  }

  async function addReadyRows(statement: Statement) {
    if (batch.length + ready.length > 500) throw new Error("A batch can contain at most 500 entries.");
    if (auth) {
      for (const [index, draft] of statement.drafts.entries()) {
        if (remember[index] && !needsCheck(draft)) {
          await tallyApi.alias(draft.party, rowLedger(draft), auth);
          invalidate(tallyCachePrefix(auth) + "ledgers");
        }
      }
    }
    addDrafts(ready);
    patchDrafts({ statement: { ...statement, drafts: statement.drafts.filter(needsCheck) }, remember: {} });
    return `${ready.length} ready rows added to your batch. Any rows needing a category remain above.`;
  }

  return <>
    <div className="page-heading"><h1>Bank statement</h1></div>
    <section className="panel tally-step" aria-labelledby="bank-title"><h2 id="bank-title">Upload your bank statement</h2><AiChip ai={statement?.ai} /><p>CSV only, up to 500 KB. The file is read in this browser, then its text is sent to Kosh AI for review. Include Date, Narration, Debit (money out), and Credit (money in) columns.</p><label>Bank statement CSV<input type="file" accept=".csv,text/csv" disabled={locked} onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (!file) return; void run(async () => { if (!/\.csv$/i.test(file.name)) throw new Error("Choose a CSV file, not a PDF or spreadsheet."); if (file.size > 500 * 1024) throw new Error("Choose a CSV no larger than 500 KB."); return readStatement(await file.text()); }, bankResult); }} /></label><div className="tally-actions"><button disabled={locked} onClick={() => run(() => readStatement(sampleBankCsv), bankResult)}>Use a sample statement</button></div>
      <div ref={bankResult} tabIndex={-1} aria-live="polite">{statement ? <><p>{statement.errors.length ? "Some rows could not be read:" : "Statement read."} Skipped rows: {statement.skipped}.</p>{statement.errors.length > 0 && <ul>{statement.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>}<div className="summary">{[["Ready", String(ready.length)], ["Needs your check", String(statement.drafts.length - ready.length)], ["Money in", rupees(bankTotals.moneyIn)], ["Money out", rupees(bankTotals.moneyOut)]].map(([label, value]) => <div className="tile" key={label}><span>{label}</span><strong className="amount">{value}</strong></div>)}</div>{(pack.loading || ledgers.loading) && <TallySkeleton label="Loading suggested ledgers…" />}
      {pack.error && <p>{pack.error} <button onClick={() => void pack.refresh(true)}>Retry suggested ledgers</button></p>}
      {ledgers.error && <p role="status">Could not load your Tally ledgers: {ledgers.error}. Starter categories remain available; sign in again if your token expired.</p>}
      <p>Suspense A/c is a temporary holding category for a row we could not identify. Choose a real category to make the row ready. You can change any row.</p>
      {statement.drafts.length ? <div className="table-region" tabIndex={0} role="region" aria-label="Bank statement review"><table className="tally-bank"><caption>Review each bank row</caption><thead><tr><th scope="col">Transaction</th><th scope="col">Amount</th><th scope="col">Ledger (category)</th><th scope="col">Check</th></tr></thead><tbody>{rows.map(({ draft, current, amount, categories }, index) => <tr key={index}><td><strong>{draft.date} · {draft.party || "Bank transaction"}</strong><p>{draft.narration}</p><p>{draft.plain}</p><details><summary>Checks and recorded lines</summary><Flags flags={draft.flags} /><ul>{draft.lines.map((l, i) => <li key={i}>{l.ledger} · {l.side === "Dr" ? "Debit" : "Credit"} · {rupees(paise(l.amount))}</li>)}</ul></details></td><td>{amount}</td><td><label>Category for row {index + 1}<select disabled={locked} value={current} onChange={e => { const changed = setLedger(draft, current, e.target.value); setStatement({ ...statement, drafts: statement.drafts.map((d, i) => i === index ? { ...changed, plain: undefined, flags: changed.flags.filter(f => f !== "NEEDS_REVIEW" && !f.startsWith("AI_SUGGESTED")) } : d) }); }} >{categories.map(name => <option key={name}>{name}</option>)}</select></label>{needsCheck(draft) && !suspense(draft) && <button disabled={locked} onClick={() => setStatement({ ...statement, drafts: statement.drafts.map((d, i) => i === index ? { ...d, flags: d.flags.filter(f => f !== "NEEDS_REVIEW" && !f.startsWith("AI_SUGGESTED")) } : d) })}>I checked this category</button>}{mode === "connected" && <label className="tally-checkbox"><input type="checkbox" disabled={locked || !draft.party || draft.party.length > 60 || suspense(draft)} checked={!!remember[index]} onChange={e => patchDrafts({ remember: { ...remember, [index]: e.target.checked } })} />Remember this payee</label>}</td><td>{draft.flags.some(f => f.startsWith("AI_SUGGESTED")) && <span className="chip warning">Suggested by AI</span>}{needsCheck(draft) ? "Needs your check" : "Ready — review before adding"}</td></tr>)}</tbody></table></div> : <p>No transaction rows were found. Check the column headings or try the sample statement.</p>}
      <button className="primary" disabled={locked || !ready.length} onClick={() => run(() => addReadyRows(statement))}>Add ready rows to my batch</button></> : <p className="muted">Choose a CSV or try 10 fictional transactions with the sample button.</p>}</div>
  </section>
    {batch.length > 0 && <p><Link href="/tally/approvals">Review and send ({batch.length})</Link></p>}
  </>;
}
