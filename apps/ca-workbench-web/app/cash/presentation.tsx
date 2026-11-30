"use client";

import type { ReactNode } from "react";
import type { Bid } from "../../lib/cash/discount";
import type { forecast } from "../../lib/cash/forecast";
import type { CashText } from "../../lib/cashText";
import type { Lang } from "../../lib/ownerText";
import { rupees } from "../../lib/tallyFlow";
import { displayDate } from "../compliance/presentation";

export function AmountField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label>{label}<input inputMode="decimal" maxLength={30} value={value} onChange={e => onChange(e.target.value)} /></label>;
}

const bidFields = ["annualRate", "feeRate", "flatFee", "gstRate"] as const;
export function BidFields({ t, bid, onChange }: { t: CashText; bid: Bid; onChange: (bid: Bid) => void }) {
  return <div className="compliance-fields">
    {bidFields.map(key => <AmountField key={key} label={t[key]} value={bid[key]} onChange={value => onChange({ ...bid, [key]: value })} />)}
  </div>;
}

export function CashTable({ title, headings, children }: { title: string; headings: string[]; children: ReactNode }) {
  return <div className="table-region chart-table" role="region" aria-label={title} tabIndex={0}>
    <table><caption className="sr-only">{title}</caption><thead><tr>{headings.map((heading, i) =>
      <th scope="col" key={i}>{heading}</th>)}</tr></thead><tbody>{children}</tbody></table>
  </div>;
}

export function ForecastChart({ data, comparison, title, t, lang }: {
  data: ReturnType<typeof forecast>; comparison?: ReturnType<typeof forecast>; title: string; t: CashText; lang: Lang;
}) {
  const { weeks } = data;
  let low = 0n, high = 1n;
  for (const row of [...weeks, ...(comparison?.weeks ?? [])]) {
    for (const value of [row.inflows, -row.outflows, row.closing]) {
      if (value < low) low = value;
      if (value > high) high = value;
    }
  }
  // Scale in paise before converting to bounded SVG coordinates.
  const y = (value: bigint) => 12 + Number((high - value) * 135_000n / (high - low)) / 1000;
  const x = (week: number) => 16 + (week - 1) * 27;
  const zero = y(0n);
  return <figure className="chart-card">
    <figcaption>{title}</figcaption>
    <div className="cash-key">
      <span style={{ "--cash-key": "var(--accent)" } as React.CSSProperties}>{t.inflows}</span>
      <span style={{ "--cash-key": "var(--warning)" } as React.CSSProperties}>{t.outflows}</span>
      <span style={{ "--cash-key": "var(--text)" } as React.CSSProperties}>{t.closing}</span>
    </div>
    <svg viewBox="0 0 356 178" role="img" aria-label={title + " · " + t.week + " 1–13"}>
      <line className="chart-grid" x1="0" y1={zero} x2="356" y2={zero} />
      {weeks.map(row => <g key={row.week}>
        <rect x={x(row.week) - 9} y={y(row.inflows)} width="8" height={zero - y(row.inflows)} fill="var(--accent)" />
        <rect x={x(row.week) + 1} y={zero} width="8" height={y(-row.outflows) - zero} fill="var(--warning)" />
        <text x={x(row.week)} y="169" textAnchor="middle">{row.week}</text>
      </g>)}
      <polyline points={weeks.map(row => x(row.week) + "," + y(row.closing)).join(" ")} fill="none" stroke="var(--text)" strokeWidth="2" />
    </svg>
    <details className="chart-data">
      <summary>{t.dataTable}</summary>
      <CashTable title={title} headings={[t.week, t.dates, t.opening, t.inflows, t.outflows, t.closing, t.minimum]}>
        {weeks.map(row => <tr key={row.week}>
          <th scope="row">{row.week}</th><td>{displayDate(row.start, lang)} – {displayDate(row.end, lang)}</td>
          {[row.opening, row.inflows, row.outflows, row.closing, row.minimum].map((value, i) =>
            <td className="money" key={i}>{rupees(value)}</td>)}
        </tr>)}
      </CashTable>
    </details>
  </figure>;
}

export function PaymentRisks({ risks, t, lang }: {
  risks: readonly { id: string; label: string; due: string; paid: string | null }[]; t: CashText; lang: Lang;
}) {
  return risks.length ? <ul className="cash-list">
    {risks.map(row => <li key={row.id}><strong>{row.label}</strong> · {t.due} {displayDate(row.due, lang)} · {row.paid
      ? <>{t.paid} {displayDate(row.paid, lang)}</> : t.unpaid}</li>)}
  </ul> : <p className="muted">{t.noLate}</p>;
}
