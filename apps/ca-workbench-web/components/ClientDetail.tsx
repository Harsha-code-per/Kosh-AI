"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useAssistantFacts, useWorkbenchLanguage } from "../lib/assistantContext";
import { clientFacts } from "../lib/assistantFacts";
import type { Client } from "../lib/mock";
import { formatMoney } from "../lib/money";
import { beforeYouFile, clientFigures, type Level } from "../lib/gst/prefile";
import { clientRegisters, prepareReturns } from "../lib/gst/returns";
import { verifyReconciliation } from "../lib/reconApi";
import { currentSession } from "../lib/session";
import { buildTallyXml } from "../lib/tally";
import { WORKBENCH } from "../lib/workbenchText";
import { DiffViewer } from "./DiffViewer";
import { ReturnsView } from "./ReturnsView";
import { statusLabels } from "./StatusChip";

const LEVEL: Record<Level, string> = { ok: "✓ Clear", warn: "! Fix before filing", notice: "✕ Would bring a notice" };

export function ClientDetail({ client }: { client: Client }) {
  const { lang } = useWorkbenchLanguage();
  const t = WORKBENCH[lang];
  if (currentSession()?.user?.demo !== true) return <section className="panel empty" lang={lang}>
    <h1>{t.emptyClients}</h1>
    <Link className="button-link primary" href="/clients">{t.clients}</Link>
  </section>;
  return <DemoClientDetail client={client} />;
}

function DemoClientDetail({ client }: { client: Client }) {
  const { lang } = useWorkbenchLanguage();
  const t = WORKBENCH.en;
  const [message, setMessage] = useState("");
  const [verification, setVerification] = useState<Awaited<ReturnType<typeof verifyReconciliation>>>();
  const [verifying, setVerifying] = useState(false);
  const result = verification && "result" in verification ? verification.result : undefined;
  useAssistantFacts(useMemo(() => clientFacts(client, result), [client, result]));
  async function verify() {
    setVerifying(true);
    setVerification(undefined);
    setVerification(await verifyReconciliation(client, currentSession()?.token));
    setVerifying(false);
  }
  function exportXml() {
    try {
      const url = URL.createObjectURL(new Blob([buildTallyXml(client)], { type: "application/xml;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url; link.download = `${client.id}-purchases.xml`;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Tally XML download prepared. Validate ledger mapping in a test company before import.");
    } catch { setMessage("XML export failed. No file was downloaded. Please try again."); }
  }
  const issues = client.invoices.flatMap(invoice => [
    ...(invoice.status !== "EXACT" ? [`${statusLabels[invoice.status]}: compare register and 2B values.`] : []),
    ...(invoice.rule37 ? ["Rule 37 adjustment: review unpaid vendor balance."] : []),
    ...(invoice.rcm ? ["RCM adjustment: review reverse-charge treatment."] : []),
    ...(invoice.cashShortfall ? [`Cash shortfall alert: available cash covers ${client.cashRatioPct}% of the demo liability.`] : []),
  ].map(text => ({ id: `${invoice.id}-${text}`, invoiceNumber: invoice.register.invoiceNumber, text })));
  const checks = beforeYouFile(clientFigures(client));
  const returns = useMemo(() => { const r = clientRegisters(client); return prepareReturns(r.sales, r.purchases); }, [client]);
  return <><Link className="back" href="/clients">← Clients</Link><section className="page-heading"><div><p className="eyebrow">CLIENT RECORD / {client.id}</p><h1>{client.businessName}</h1><p className="muted mono">{client.gstin} · {client.constitution}</p></div><button className="primary" onClick={exportXml}>Export Tally XML ↓</button></section>
    <p className="live-status" role="status" aria-live="polite">{message}</p>
    <section className="summary" aria-label="Client summary"><div className="tile"><span>Net GST payable</span><strong className="amount">{formatMoney(client.netGstPayablePaise)}</strong><small>Illustrative liability</small></div><div className="tile"><span>Reporting period</span><strong className="amount">{client.period}</strong><small>{client.filing} · Due {client.deadline}</small></div><div className="tile"><span>Open exceptions</span><strong>{client.exceptions}</strong><small>{client.pendingVendor2b} missing vendor 2B records</small></div><div className="tile"><span>Readiness</span><strong className="amount">{client.readyToFile ? "✓ Ready" : "! Review needed"}</strong><small>Clients approve and file themselves</small></div></section>
    <div className="toolbar">
      <Link className="client-link" href={`/clients/${client.id}/ewb`}>{WORKBENCH[lang].ewb}</Link>
      <button type="button" className="primary" disabled={verifying} onClick={verify}>{t.verifyWithServer}</button>
      <p role="status">{verifying ? t.verifying : verification && "error" in verification ? t[verification.error] : result ? t.checkedDemoData : t.generatedDemoData}</p>
    </div>
    {result && <p className="muted">{t.eligibleItc} <strong>₹{result.eligible_itc}</strong> · {t.deferredItc} <strong>₹{result.deferred_itc}</strong></p>}
    <section className="panel" aria-labelledby="returns-title"><h2 id="returns-title">Returns for {client.period}</h2>
      <p className="muted">Prepared from the sales register and the 2B match. Sample sales data.</p>
      <ReturnsView returns={returns} />
    </section>
    <section className="panel prefile" aria-labelledby="prefile-title"><h2 id="prefile-title">Before you file</h2>
      <p className="muted">The checks the GST system runs after filing, run now, so a notice never comes.</p>
      <ul>{checks.map(c => <li key={c.id} className={`prefile-${c.level}`}><p className="prefile-level">{LEVEL[c.level]}</p><div><p className="prefile-title">{c.title}</p>{c.why && <p>{c.why}</p>}{c.fix && <p><strong>Fix:</strong> {c.fix}</p>}</div></li>)}</ul>
    </section>
    <DiffViewer invoices={client.invoices} serverRows={result?.rows} />
    <section className="panel exceptions" aria-labelledby="exceptions-title"><p className="eyebrow">FOLLOW-UP</p><h2 id="exceptions-title">Exceptions ({issues.length})</h2>{issues.length ? <ul>{issues.map(issue => <li key={issue.id}><span className="mono">{issue.invoiceNumber}</span><p>{issue.text}</p></li>)}</ul> : <p>✓ No open exceptions. Client approval is still required.</p>}</section>
    <p className="footnote">Tally XML is generated locally from the purchase register. Its voucher shape has not been verified against live TallyPrime. Review ledger names and import into a test company first.</p>
  </>;
}
