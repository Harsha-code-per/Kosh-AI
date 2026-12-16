"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { SaveToAccount } from "../../components/app/SaveToAccount";
import { useWorkbenchLanguage } from "../../lib/assistantContext";
import { IMPORT_TEXT, type ImportText } from "../../lib/importText";
import { parseGstr2b, type Gstr2b } from "../../lib/importer/gstr2b";
import { buildReconPlan, carriedBills } from "../../lib/importer/plan";
import { mappingKeys, parsePurchaseCsv, type Mapping, type PurchaseCsv } from "../../lib/importer/purchaseCsv";
import { mapReconResponse, type ReconResponse } from "../../lib/importer/results";
import { loadSamples, samples } from "../../lib/importer/samples";
import { saveRun, useImportRun } from "../../lib/importer/sessionRun";
import { gstinOf, MAX_FILE_BYTES, validPeriod, type Issue, type Parsed } from "../../lib/importer/shared";
import { formatMoney } from "../../lib/money";
import { validGstin } from "../../lib/notices/extract";
import { clientScope, type ClientScope } from "../../lib/clientScope";
import { currentSession } from "../../lib/session";
import { ApiError, call } from "../../lib/tallyApi";
import { InvoiceTable } from "./InvoiceTable";
import styles from "./import.module.css";

type Kind = keyof typeof samples;
type FileResult<T> = { name: string; parsed: T };
const extensions = { gstr2b: ".json,.txt", purchases: ".csv,.txt" };

function readText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reader.onabort = reject;
    reader.onload = () => {
      try {
        const bytes = new Uint8Array(reader.result as ArrayBuffer);
        const encoding = bytes[0] === 0xff && bytes[1] === 0xfe ? "utf-16le"
          : bytes[0] === 0xfe && bytes[1] === 0xff ? "utf-16be" : "utf-8";
        resolve(new TextDecoder(encoding, { fatal: true }).decode(bytes));
      } catch (error) { reject(error); }
    };
    reader.readAsArrayBuffer(file);
  });
}

function Upload({ kind, t, name, busy, onFile }: {
  kind: Kind; t: ImportText; name?: string; busy: boolean; onFile: (file: File) => void;
}) {
  const [over, setOver] = useState(false);
  return <>
    <h2>{t[kind]}</h2>
    <label className={styles.drop} data-over={over}
      onDragOver={event => { event.preventDefault(); if (!busy) setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={event => {
        event.preventDefault(); setOver(false);
        if (!busy && event.dataTransfer.files[0]) onFile(event.dataTransfer.files[0]);
      }}>
      <span>{t[kind]} · {t.drop}</span>
      <input type="file" disabled={busy} accept={extensions[kind]} onChange={event => {
        const file = event.target.files?.[0];
        if (file) onFile(file);
        event.target.value = "";
      }} />
      {name && <strong>{name}</strong>}
    </label>
    <div className={styles.actions}><a className="button-link" href={samples[kind]} download>{t.downloadSample} · {t[kind]}</a></div>
  </>;
}

function Preview({ data, t, kind, issues = data.issues }: { data: Parsed; t: ImportText; kind: Kind; issues?: Issue[] }) {
  return <>
    {data.error && <p className={styles.notice} role="alert">{t[data.error]}</p>}
    <p>{t.readyRows} <strong>{data.invoices.length}</strong> · {t.skipped} <strong>{data.skipped}</strong></p>
    {data.invoices.length > 0 && <InvoiceTable title={`${t.preview} · ${t[kind]}`} headings={[t.supplierGstin, t.invoice, t.date, t.taxable, t.totalTax]}>
      {data.invoices.slice(0, 5).map(invoice => <tr key={invoice.row}>
        <th scope="row">{invoice.name || invoice.gstin}{invoice.name && <small>{invoice.gstin}</small>}</th>
        <td>{invoice.invNo}</td><td>{invoice.date ?? "—"}</td><td>{formatMoney(invoice.taxablePaise)}</td><td>{formatMoney(invoice.taxPaise)}</td>
      </tr>)}
    </InvoiceTable>}
    {issues.length > 0 && <details>
      <summary>{t.issues} ({issues.length})</summary>
      <ul className={styles.issues} tabIndex={0} aria-label={t.issues}>{issues.map(issue =>
        <li key={`${issue.row}-${issue.code}`}>{t.row} {issue.row} · {t[`issue_${issue.code}`]}</li>)}</ul>
    </details>}
  </>;
}

export function ImportWorkspace() {
  const router = useRouter();
  const { lang } = useWorkbenchLanguage();
  const t = IMPORT_TEXT[lang];
  const { plan: lastPlan, result, workspace } = useImportRun();
  const [showResults, setShowResults] = useState(false);
  const [month, setMonth] = useState("");
  const [buyer, setBuyer] = useState("");
  const [gstr, setGstr] = useState<FileResult<Gstr2b>>();
  const [purchase, setPurchase] = useState<FileResult<PurchaseCsv>>();
  const [mapping, setMapping] = useState<Mapping>({});
  const [mapped, setMapped] = useState<Parsed>();
  const [busy, setBusy] = useState<"reading" | "running">();
  const [error, setError] = useState<keyof ImportText>();
  const [signedIn, setSignedIn] = useState(false);
  const [scope, setScope] = useState<ClientScope | null>(null);
  useEffect(() => setScope(clientScope()), []);
  const lock = useRef(false);
  const sampleRequested = useRef(false);

  const [year, mm] = month.split("-");
  const period = year && mm ? mm + year : "";
  const gstin = gstinOf(buyer);
  const csv = purchase?.parsed.needsMapping ? mapped : purchase?.parsed;
  const carried = useMemo(() => carriedBills({ plan: lastPlan, result }, gstin, period), [lastPlan, result, gstin, period]);
  const plan = useMemo(() => gstr && csv ? buildReconPlan(gstr.parsed, csv, period, { buyerGstin: gstin, carried }) : undefined,
    [gstr, csv, period, gstin, carried]);
  const quality = plan?.quality;

  useEffect(() => {
    if (showResults) router.push("/reconcile");
  }, [router, showResults]);

  function updateGstr(text: string, name: string, sample = false) {
    const parsed = parseGstr2b(text);
    setGstr({ name, parsed });
    if (parsed.buyerGstin && validGstin(parsed.buyerGstin)) setBuyer(previous => sample || !previous ? parsed.buyerGstin! : previous);
    if (parsed.period && validPeriod(parsed.period)) {
      const value = parsed.period.slice(2) + "-" + parsed.period.slice(0, 2);
      setMonth(previous => sample || !previous ? value : previous);
    }
  }
  function updatePurchase(text: string, name: string) {
    const parsed = parsePurchaseCsv(text);
    setPurchase({ name, parsed }); setMapped(undefined); setMapping(parsed.needsMapping?.suggested ?? {});
  }
  async function useReceived() {
    const token = currentSession()?.token;
    if (lock.current || !token) return;
    lock.current = true; setBusy("reading"); setError(undefined);
    try {
      const register = await call<{ csv: string; count: number }>("bills/received/purchase-register.csv", { token });
      updatePurchase(register.csv, `${register.count} bills received${scope ? ` from ${scope.name}` : ""}`);
    } catch { setError("sampleError"); }
    finally { lock.current = false; setBusy(undefined); }
  }
  async function useSamples() {
    if (lock.current) return;
    lock.current = true; setBusy("reading"); setError(undefined);
    try {
      const demo = await loadSamples();
      updateGstr(demo.gstr2b, samples.gstr2b.split("/").at(-1)!, true);
      updatePurchase(demo.purchases, samples.purchases.split("/").at(-1)!);
    } catch { setError("sampleError"); }
    finally { lock.current = false; setBusy(undefined); }
  }
  useEffect(() => {
    const check = () => setSignedIn(!!currentSession());
    check();
    window.addEventListener("focus", check);
    if (!sampleRequested.current && new URLSearchParams(location.search).get("sample") === "1") {
      sampleRequested.current = true;
      void useSamples();
    }
    return () => window.removeEventListener("focus", check);
  }, []);

  async function pickFile(kind: Kind, file: File) {
    if (lock.current) return;
    setError(undefined);
    if (kind === "gstr2b") setGstr(undefined);
    else { setPurchase(undefined); setMapped(undefined); }
    if (!extensions[kind].split(",").some(extension => file.name.toLowerCase().endsWith(extension))) { setError("fileType"); return; }
    if (file.size > MAX_FILE_BYTES) { setError("fileSize"); return; }
    lock.current = true; setBusy("reading");
    try {
      const text = await readText(file);
      if (kind === "gstr2b") updateGstr(text, file.name);
      else updatePurchase(text, file.name);
    } catch { setError("fileRead"); }
    finally { lock.current = false; setBusy(undefined); }
  }

  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!plan || lock.current) return;
    if (plan.error) { setError(plan.error); return; }
    const session = currentSession();
    if (!session) { setSignedIn(false); setError("signIn"); return; }
    lock.current = true; setBusy("running"); setError(undefined);
    try {
      const response = await call<ReconResponse>(`gst/${encodeURIComponent(plan.buyerGstin)}/reconcile-2b`, {
        method: "POST", body: plan.body, token: session.token, signal: AbortSignal.timeout(60_000),
      });
      mapReconResponse(response, plan);
      if (currentSession()?.token !== session.token) { setError("signIn"); return; }
      saveRun({ plan, response }, session.token);
      setShowResults(true);
    } catch (cause) {
      const status = cause instanceof ApiError ? cause.status : 0;
      setError(status === 401 ? "signIn" : status === 403 ? "forbidden" : status === 422 ? "unprocessable" : "network");
    } finally { lock.current = false; setBusy(undefined); }
  }

  const needsMapping = purchase?.parsed.needsMapping;
  return <div className={styles.workspace} lang={lang}>
    <header className="page-heading"><div><h1>{t.importTitle}</h1><p className="muted">{t.intro}</p></div></header>
    <form onSubmit={event => void run(event)}>
      <section className={`panel ${styles.body}`}>
        <div className={styles.fields}>
          <label>{t.period}<input type="month" value={month} disabled={!!busy} onChange={event => { setMonth(event.target.value); setError(undefined); }} required /></label>
          <label>{t.buyer}<input autoComplete="off" spellCheck={false} autoCapitalize="characters" value={buyer} maxLength={17} disabled={!!busy}
            aria-invalid={!!gstin && !validGstin(gstin)} onChange={event => { setBuyer(event.target.value); setError(undefined); }} required /></label>
        </div>
        <p className="muted">{t.privacy}</p>
        <SaveToAccount {...{ lang, workspace }} />
        {result && <p><Link className="button-link" href="/reconcile">{t.reconcileTitle}</Link></p>}
        {carried.length > 0 && <p className={styles.notice} role="status">{t.carriedNote.replace("{n}", String(carried.length))}</p>}
        <button type="button" disabled={!!busy} onClick={() => void useSamples()}>{t.sample}</button>
      </section>
      <section className={`panel ${styles.body}`}>
        <Upload kind="gstr2b" t={t} name={gstr?.name} busy={!!busy} onFile={file => void pickFile("gstr2b", file)} />
        {gstr && <><Preview data={gstr.parsed} t={t} kind="gstr2b" />
          {!!Object.keys(gstr.parsed.ignored).length && <p>{t.ignored} · {Object.entries(gstr.parsed.ignored).map(([section, count]) => `${section} (${count})`).join(", ")}</p>}
          {!!gstr.parsed.invoices.some(invoice => invoice.itcAvailable === false) && <p>{t.unavailableItc} <strong>{gstr.parsed.invoices.filter(invoice => invoice.itcAvailable === false).length}</strong></p>}
        </>}
      </section>
      <section className={`panel ${styles.body}`}>
        <Upload kind="purchases" t={t} name={purchase?.name} busy={!!busy} onFile={file => void pickFile("purchases", file)} />
        {signedIn && <div className={styles.actions}><button type="button" disabled={!!busy} onClick={() => void useReceived()}>
          {scope ? `Use the bills ${scope.name} sent on WhatsApp` : "Use the bills you sent on WhatsApp"}</button></div>}
        {needsMapping && <>
          <h3>{t.map}</h3><p className="muted">{t.mapHelp}</p>
          <div className={styles.fields}>{mappingKeys.map(key => <label key={key}>{t[key]}
            <select disabled={!!busy} value={mapping[key] ?? ""} onChange={event => {
              const next = { ...mapping };
              if (event.target.value === "") delete next[key];
              else next[key] = Number(event.target.value);
              setMapping(next); setMapped(undefined);
            }}>
              <option value="">{t.omit}</option>
              {needsMapping.headers.map((header, index) => <option key={index} value={index}>{index + 1} · {header || "—"}</option>)}
            </select>
          </label>)}</div>
          <div className={styles.actions}><button type="button" disabled={!!busy} onClick={() => setMapped(needsMapping.applyMapping(mapping))}>{t.apply}</button></div>
        </>}
        {csv && <Preview data={csv} t={t} kind="purchases" issues={quality?.issues.purchases} />}
      </section>
      <div role="status" aria-live="polite">{busy && t[busy]}</div>
      {(error || (plan?.error && !gstr?.parsed.error && !csv?.error)) &&
        <p className={styles.notice} role="alert">{t[(error ?? plan?.error)!]}</p>}
      {(!signedIn || error === "signIn") && <p>{!error && t.signIn} <Link className="button-link" href="/signin">{t.signInLink}</Link></p>}
      <button className="primary" type="submit" disabled={!!busy || !signedIn || !plan || !!plan.error}>{t.run}</button>
    </form>
  </div>;
}
