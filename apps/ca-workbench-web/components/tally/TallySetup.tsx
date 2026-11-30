"use client";

import Link from "next/link";
import { useMemo, useRef } from "react";
import { tallyApi, type Ledger, type Setup } from "../../lib/tallyApi";
import { escapeXml } from "../../lib/tally";
import { useTally } from "./TallyContext";
import { download } from "./downloadTallyXml";
import { TallySkeleton } from "./TallySkeleton";

const states = [
  ["01", "Jammu and Kashmir"], ["02", "Himachal Pradesh"], ["03", "Punjab"], ["04", "Chandigarh"], ["05", "Uttarakhand"], ["06", "Haryana"], ["07", "Delhi"], ["08", "Rajasthan"], ["09", "Uttar Pradesh"], ["10", "Bihar"], ["11", "Sikkim"], ["12", "Arunachal Pradesh"], ["13", "Nagaland"], ["14", "Manipur"], ["15", "Mizoram"], ["16", "Tripura"], ["17", "Meghalaya"], ["18", "Assam"], ["19", "West Bengal"], ["20", "Jharkhand"], ["21", "Odisha"], ["22", "Chhattisgarh"], ["23", "Madhya Pradesh"], ["24", "Gujarat"], ["26", "Dadra and Nagar Haveli and Daman and Diu"], ["27", "Maharashtra"], ["29", "Karnataka"], ["30", "Goa"], ["31", "Lakshadweep"], ["32", "Kerala"], ["33", "Tamil Nadu"], ["34", "Puducherry"], ["35", "Andaman and Nicobar Islands"], ["36", "Telangana"], ["37", "Andhra Pradesh"], ["38", "Ladakh"],
];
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

export function TallySetup() {
  const {
    drafts: { mode, setup, selected }, patchDrafts, auth, ready, busy, locked, changeMode, tenant, setTenant,
    signIn, signOut, run, staged, pack: starterPack, ledgers,
  } = useTally();
  const adminKey = useRef<HTMLInputElement>(null);
  const { data: pack, loading: packBusy, error: packError } = starterPack;
  const companyValid = !!setup.company.trim();
  const groups = useMemo(() => {
    const groups = new Map<string, Ledger[]>();
    for (const ledger of pack?.ledgers ?? []) {
      const group = groups.get(ledger.parent);
      if (group) group.push(ledger);
      else groups.set(ledger.parent, [ledger]);
    }
    return [...groups];
  }, [pack]);

  return <>
    <div className="page-heading"><h1>Tally setup</h1></div>
    <section className="panel tally-step" aria-labelledby="mode-title"><h2 id="mode-title">Choose how to work</h2><div className="tally-actions" aria-label="Assistant mode"><button disabled={!ready || busy} aria-pressed={mode === "demo"} onClick={() => changeMode("demo")}>Demo (no sign-in)</button><button disabled={!ready || busy} aria-pressed={mode === "connected"} onClick={() => changeMode("connected")}>Connected</button></div><p>{mode === "demo" ? "Try sample or your own transactions. Nothing is saved to an account. Finish by downloading a Tally file." : "Use your business account to stage and approve entries for your Tally bridge."} Switching mode clears unsent entries on this page.</p>
      {mode === "connected" && (!auth ? <form onSubmit={e => { e.preventDefault(); const key = adminKey.current?.value ?? ""; if (adminKey.current) adminKey.current.value = ""; void run(() => signIn(key)); }}><h3>Temporary admin sign-in</h3><p>Use your tenant id and the server's admin key. We keep only the minted token in this tab's session storage.</p><div className="tally-fields"><label>Tenant id<input required pattern="[0-9a-fA-F\-]{36}" value={tenant} onChange={e => setTenant(e.target.value)} autoComplete="off" disabled={!ready || busy} /></label><label>Admin key<input ref={adminKey} type="password" required minLength={24} autoComplete="off" disabled={!ready || busy} /></label></div><button className="primary" disabled={!ready || busy}>Sign in</button></form> : <div><p>Signed in for this tab as the business owner. Admin key is not retained.</p><button disabled={!ready || busy} onClick={signOut}>Sign out</button></div>)}
  </section>
    <section className="panel tally-step" aria-labelledby="setup-title"><h2 id="setup-title">Set up your Tally</h2><p>Choose your business details. We suggest ledgers — named categories for your money and activity — grouped the way Tally organises them.</p>
      <div className="tally-fields"><label>Business type<select value={setup.business_type} disabled={!ready || busy} onChange={e => patchDrafts({ setup: { ...setup, business_type: e.target.value as Setup["business_type"] } })}><option value="trader">Trader — buy and sell goods</option><option value="service">Service — work for customers</option><option value="manufacturer">Manufacturer — make goods</option></select></label><label>Business state<select value={setup.state_code} disabled={!ready || busy} onChange={e => patchDrafts({ setup: { ...setup, state_code: e.target.value } })}>{states.map(([code, state]) => <option key={code} value={code}>{state} ({code})</option>)}</select></label><label>Company name in Tally<input maxLength={120} value={setup.company} disabled={!ready || busy} onChange={e => patchDrafts({ setup: { ...setup, company: e.target.value } })} placeholder="Exactly as shown in Tally" /></label></div>
      <div aria-live="polite">{packBusy && <TallySkeleton label="Loading suggested ledgers…" />}{packError && <p>{packError} <button disabled={packBusy} onClick={() => void starterPack.refresh(true)}>Retry suggested ledgers</button></p>}{pack && (!pack.ledgers.length ? <p>No suggested ledgers returned. Try another business type.</p> : <details><summary>See {pack.ledgers.length} suggested ledgers and what they mean</summary>{groups.map(([group, ledgers]) => <div key={group}><h3>{group} <small>Tally group — a collection of related categories</small></h3><dl>{ledgers.map(ledger => <div key={ledger.name}><dt>{ledger.name}</dt><dd>{ledger.meaning || "A category for this business activity. Ask your accountant if you are unsure where it belongs."}</dd></div>)}</dl></div>)}</details>)}</div>
      <div className="tally-actions"><button disabled={busy || !pack || !companyValid} onClick={() => run(async () => { download(pack!.xml.replace(/<SVCURRENTCOMPANY>[^<]*<\/SVCURRENTCOMPANY>/g, () => `<SVCURRENTCOMPANY>${escapeXml(setup.company.trim())}</SVCURRENTCOMPANY>`), "tally-setup.xml"); return "Setup XML downloaded for your company. In Tally, use Import Data > Masters to load these categories."; })}>Download setup file (XML)</button>{mode === "connected" && <button disabled={locked || !companyValid || !pack} onClick={() => run(async () => { const response = await tallyApi.setup({ ...setup, company: setup.company.trim() }, auth); if ("nothing_to_do" in response) return "Your Tally already has these ledgers. Nothing to send."; staged(response, "masters"); return "Setup staged. Review its categories and approve them on the Tally approvals page."; })}>Send to my Tally</button>}</div><p className="footnote">Use the exact company name before downloading or sending setup. Changing these details does not change entries already drafted.</p>
  </section>
    {selected?.kind === "masters" && <p><Link href="/tally/approvals">Review staged setup</Link></p>}
    {auth && <section className="panel tally-step">
      <h2>Your Tally ledgers</h2>
      {ledgers.loading && <TallySkeleton label="Loading your Tally ledgers…" />}
      {ledgers.error && <p role="status">Could not load your Tally ledgers: {ledgers.error}. Starter categories remain available; sign in again if your token expired.</p>}
      {ledgers.data && (ledgers.data.length
        ? <details><summary>See {ledgers.data.length} connected ledgers</summary><dl>{ledgers.data.map(ledger => <div key={ledger.name}><dt>{ledger.name}</dt><dd>{ledger.parent}</dd></div>)}</dl></details>
        : <p>No ledgers have synced yet. <Link href="/tally/connection">Connect your Tally bridge</Link>.</p>)}
      <h3>Payee aliases</h3>
      <p>Use "Remember this payee" on a checked bank row to use its category again. <Link href="/tally/bank">Review a bank statement</Link>.</p>
    </section>}
    <details id="tally-glossary" className="panel tally-step"><summary>What do these words mean?</summary><dl>{Object.entries(glossary).map(([word, meaning]) => <div key={word}><dt>{word}</dt><dd>{meaning}</dd></div>)}</dl></details>
  </>;
}
