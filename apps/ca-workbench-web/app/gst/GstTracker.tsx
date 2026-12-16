"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useWorkbenchLanguage } from "../../lib/assistantContext";
import { fillCompliance } from "../../lib/complianceText";
import { emptyTax, regionalLabel, summarizePeriod, taxHeads, totalTax, validRate } from "../../lib/gst/ledger";
import type { TaxAmounts, TaxHead, Transaction } from "../../lib/gst/ledger";
import { GST } from "../../lib/gstText";
import { decimalPaise, formatMoney } from "../../lib/money";

const languageIndex = { en: 0, hi: 1, kn: 2 } as const;
const storageKey = "kosh.gst-tracker.v1";
const rateOptions = ["0", "0.25", "3", "5", "18", "40"];
const moneyPattern = "[0-9]+(\\.[0-9]{1,2})?";
const statePattern = "[0-9]{2}";
type Ledger = { transactions: Transaction[]; opening: TaxAmounts };

function parseMoney(value: unknown) {
  if (typeof value !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(value)) return null;
  const [rupees, paise = ""] = value.split(".");
  return BigInt(rupees) * 100n + BigInt(paise.padEnd(2, "0"));
}

function parseTransaction(value: unknown): Transaction | null {
  if (!value || typeof value !== "object") return null;
  const { id, date, kind, party, description, taxablePaise, rate, supplierState, placeOfSupply, reverseCharge, blockedCredit } =
    value as Record<string, unknown>;
  const amount = parseMoney(taxablePaise);
  if (typeof id !== "string" || !id || typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)
    || typeof party !== "string" || !party.trim() || typeof description !== "string" || !description.trim()
    || amount === null || typeof rate !== "string" || !validRate(rate)
    || typeof supplierState !== "string" || !/^\d{2}$/.test(supplierState)
    || typeof placeOfSupply !== "string" || !/^\d{2}$/.test(placeOfSupply)
    || (kind !== "sale" && kind !== "purchase")) return null;
  const day = new Date(date);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) return null;
  const detail = { id, date, party: party.trim(), description: description.trim(), taxablePaise: amount, rate, supplierState, placeOfSupply };
  return kind === "sale" ? { ...detail, kind } : {
    ...detail, kind, reverseCharge: reverseCharge === true, blockedCredit: blockedCredit === true,
  };
}

function readLedger(raw: string | null): Ledger {
  const ledger: Ledger = { transactions: [], opening: emptyTax() };
  let saved;
  try {
    saved = JSON.parse(raw ?? "null");
  } catch {
    return ledger;
  }
  if (!saved || typeof saved !== "object") return ledger;
  if (Array.isArray(saved.transactions)) {
    const ids = new Set<string>();
    for (const value of saved.transactions) {
      const transaction = parseTransaction(value);
      if (!transaction || ids.has(transaction.id)) continue;
      ids.add(transaction.id);
      ledger.transactions.push(transaction);
    }
  }
  for (const head of taxHeads) ledger.opening[head] = parseMoney(saved.opening?.[head]) ?? 0n;
  return ledger;
}

const exampleDetails = { date: "2026-01-01", rate: "5", supplierState: "29", placeOfSupply: "29" };
const exampleIds = { wood: "example-wood", chair: "example-chair" };

export function GstTracker() {
  const { lang } = useWorkbenchLanguage();
  const t = (key: keyof typeof GST) => GST[key][languageIndex[lang]];
  const [ledger, setLedger] = useState<Ledger>({ transactions: [], opening: emptyTax() });
  const [storageError, setStorageError] = useState(false);
  const [ready, setReady] = useState(false);
  const [kind, setKind] = useState<Transaction["kind"]>("sale");
  const [rate, setRate] = useState("18");
  const [transactionError, setTransactionError] = useState(false);
  const [openingError, setOpeningError] = useState(false);
  const [openingDraft, setOpeningDraft] = useState<Partial<Record<TaxHead, string>>>({});

  useEffect(() => {
    try {
      setLedger(readLedger(localStorage.getItem(storageKey)));
    } catch {
      setStorageError(true);
    }
    setReady(true);
  }, []);

  function save(next: Ledger) {
    setLedger(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next, (_, value) =>
        typeof value === "bigint" ? decimalPaise(value) : value));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const transaction = parseTransaction({
      ...Object.fromEntries(fields),
      id: crypto.randomUUID(),
      kind,
      rate: rate === "custom" ? fields.get("customRate") : rate,
      reverseCharge: fields.has("reverseCharge"),
      blockedCredit: fields.has("blockedCredit"),
    });
    setTransactionError(!transaction);
    if (!transaction) return;
    save({ ...ledger, transactions: [...ledger.transactions, transaction] });
    form.reset();
    setKind("sale");
    setRate("18");
  }

  function applyOpening(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const opening = emptyTax();
    for (const head of taxHeads) {
      const amount = parseMoney(fields.get(head) || "0");
      if (amount === null) {
        setOpeningError(true);
        return;
      }
      opening[head] = amount;
    }
    setOpeningError(false);
    setOpeningDraft({});
    save({ ...ledger, opening });
  }

  const summary = summarizePeriod(ledger.transactions, ledger.opening);
  const stateLabels = new Set(ledger.transactions.filter(transaction =>
    transaction.supplierState === transaction.placeOfSupply).map(transaction => regionalLabel(transaction.supplierState)));
  const headLabel = (head: TaxHead) => head === "SGST" && stateLabels.has("TGST")
    ? t(stateLabels.has("SGST") ? "stateTaxes" : "TGST")
    : t(head);
  const summaryItems = [
    [t("collected"), summary.outputTax], [t("suppliers"), summary.supplierTax],
    [t("cash"), summary.cashPayable], [t("carried"), summary.carriedCredit],
  ] as const;
  const columns = [
    [t("output"), summary.outputTax], [t("opening"), summary.openingCredit], [t("input"), summary.inputCredit],
    [t("blocked"), summary.blockedCredit], [t("reverseCharge"), summary.reverseChargeTax],
    [t("cashPayable"), summary.cashPayable], [t("carried"), summary.carriedCredit],
  ] as const;
  const woodLoaded = ledger.transactions.some(transaction => transaction.id === exampleIds.wood);
  const chairLoaded = ledger.transactions.some(transaction => transaction.id === exampleIds.chair);

  function loadExample() {
    const transactions = [...ledger.transactions];
    if (!woodLoaded) transactions.push({
      ...exampleDetails, id: exampleIds.wood, kind: "purchase", taxablePaise: 40000n,
      party: t("woodSupplier"), description: t("wood"),
    });
    if (!chairLoaded) transactions.push({
      ...exampleDetails, id: exampleIds.chair, kind: "sale", taxablePaise: 80000n,
      party: t("chairCustomer"), description: t("chair"),
    });
    save({ ...ledger, transactions });
  }

  return <div className="compliance gst-tracker" lang={lang}>
    <header className="page-heading"><h1>{t("heading")}</h1></header>
    <p className="muted">{t("period")}</p>
    <div className="gst-actions">
      <button type="button" onClick={loadExample} disabled={!ready || (woodLoaded && chairLoaded)}>{t("example")}</button>
      <button type="button" disabled={!ready} onClick={() => {
        setOpeningError(false);
        setOpeningDraft({});
        save({ transactions: [], opening: emptyTax() });
      }}>{t("clear")}</button>
    </div>
    {storageError && <p className="error-text" role="alert">{t("storageError")}</p>}

    <section className="panel" aria-labelledby="gst-summary">
      <div className="panel-heading"><h2 id="gst-summary">{t("summary")}</h2></div>
      <div className="panel-body">
        <dl className="compliance-results" aria-live="polite">
          {summaryItems.map(([label, amounts]) => <div key={label}><dt>{label}</dt><dd>{formatMoney(totalTax(amounts))}</dd></div>)}
        </dl>
        <div className="table-region" tabIndex={0} role="region" aria-labelledby="gst-summary">
          <table>
            <thead><tr><th scope="col">{t("head")}</th>{columns.map(([label]) => <th scope="col" key={label}>{label}</th>)}</tr></thead>
            <tbody>{taxHeads.map(head => <tr key={head}>
              <th scope="row">{headLabel(head)}</th>
              {columns.map(([label, amounts]) => <td key={label}>{formatMoney(amounts[head])}</td>)}
            </tr>)}</tbody>
          </table>
        </div>
        {totalTax(summary.reverseChargeTax) > 0n && <p className="footnote">{t("reverseChargeNote")}</p>}
        <div className="gst-steps">
          <h3>{t("steps")}</h3>
          {summary.steps.length ? <ol className="compliance-formulas">{summary.steps.map(({ from, to, amount }, index) =>
            <li key={index}>{fillCompliance(t("step"), { from: headLabel(from), to: headLabel(to), amount: formatMoney(amount) })}</li>
          )}</ol> : <p className="muted">{t("noSteps")}</p>}
        </div>
      </div>
    </section>

    {ready && <form className="panel" aria-labelledby="gst-opening" onSubmit={applyOpening}>
      <div className="panel-heading"><h2 id="gst-opening">{t("opening")}</h2></div>
      <div className="panel-body">
        <div className="compliance-fields">
          {taxHeads.map(head => <label key={head}>{headLabel(head)} (₹)
            <input name={head} inputMode="decimal" pattern={moneyPattern}
              value={openingDraft[head] ?? decimalPaise(ledger.opening[head])}
              onChange={event => setOpeningDraft({ ...openingDraft, [head]: event.target.value })} />
          </label>)}
        </div>
        {openingError && <p className="error-text" role="alert">{t("invalidOpening")}</p>}
        <div className="gst-actions"><button type="submit">{t("applyOpening")}</button></div>
      </div>
    </form>}

    <form className="panel" aria-labelledby="gst-add" onSubmit={add}>
      <div className="panel-heading"><h2 id="gst-add">{t("add")}</h2></div>
      <div className="panel-body">
        <div className="compliance-fields">
          <label>{t("date")}<input name="date" type="date" required /></label>
          <label>{t("kind")}
            <select value={kind} onChange={event => setKind(event.target.value === "purchase" ? "purchase" : "sale")}>
              <option value="sale">{t("sale")}</option><option value="purchase">{t("purchase")}</option>
            </select>
          </label>
          <label>{t("party")}<input name="party" required /></label>
          <label>{t("description")}<input name="description" required /></label>
          <label>{t("taxable")}<input name="taxablePaise" inputMode="decimal" pattern={moneyPattern} required /></label>
          <label>{t("rate")}
            <select value={rate} onChange={event => setRate(event.target.value)}>
              {rateOptions.map(option => <option key={option} value={option}>{option}%</option>)}
              <option value="custom">{t("custom")}</option>
            </select>
          </label>
          {rate === "custom" && <label>{t("customRate")}<input name="customRate" inputMode="decimal" required /></label>}
          <label>{t("supplierState")}<input name="supplierState" inputMode="numeric" pattern={statePattern} maxLength={2} required /></label>
          <label>{t("placeOfSupply")}<input name="placeOfSupply" inputMode="numeric" pattern={statePattern} maxLength={2} required /></label>
          {kind === "purchase" && <>
            <label className="check-field"><input name="reverseCharge" type="checkbox" />{t("reverseCharge")}</label>
            <label className="check-field"><input name="blockedCredit" type="checkbox" />{t("blocked")}</label>
          </>}
        </div>
        {transactionError && <p className="error-text" role="alert">{t("invalidTransaction")}</p>}
        <div className="gst-actions"><button className="primary" type="submit" disabled={!ready}>{t("add")}</button></div>
      </div>
    </form>

    <section className="panel" aria-labelledby="gst-transactions">
      <div className="panel-heading"><h2 id="gst-transactions">{t("transactions")}</h2></div>
      <div className="panel-body">
        {summary.rows.length ? <div className="table-region" tabIndex={0} role="region" aria-labelledby="gst-transactions">
          <table>
            <thead><tr>{(["date", "kind", "party", "description", "stateCodes", "taxable", "rate", "CGST", "regionalTax", "IGST", "actions"] as const)
              .map(key => <th scope="col" key={key}>{t(key)}</th>)}</tr></thead>
            <tbody>{summary.rows.map(({ transaction, tax }) => {
              const { id, date, kind, supplierState, placeOfSupply } = transaction;
              const label = regionalLabel(supplierState);
              const party = id === exampleIds.wood ? t("woodSupplier") : id === exampleIds.chair ? t("chairCustomer") : transaction.party;
              const description = id === exampleIds.wood ? t("wood") : id === exampleIds.chair ? t("chair") : transaction.description;
              return <tr key={id}>
                <td><time dateTime={date}>{date}</time></td>
                <td>{t(kind)}
                  {transaction.reverseCharge && <span className="footnote">{t("reverseCharge")}</span>}
                  {transaction.blockedCredit && <span className="footnote">{t("blocked")}</span>}
                </td>
                <td>{party}</td><th scope="row">{description}</th>
                <td>{supplierState} → {placeOfSupply}</td>
                <td>{formatMoney(transaction.taxablePaise)}</td><td>{transaction.rate}%</td>
                <td>{formatMoney(tax.CGST)}</td>
                <td>{supplierState === placeOfSupply && `${t(label)} `}{formatMoney(tax.SGST + tax.UTGST)}</td>
                <td>{formatMoney(tax.IGST)}</td>
                <td><button type="button" aria-label={`${t("remove")} · ${description}`} onClick={() =>
                  save({ ...ledger, transactions: ledger.transactions.filter(row => row.id !== id) })}>{t("remove")}</button></td>
              </tr>;
            })}</tbody>
          </table>
        </div> : <p className="muted">{t("noTransactions")}</p>}
      </div>
    </section>
    <p className="footnote">{t("disclaimer")}</p>
  </div>;
}
