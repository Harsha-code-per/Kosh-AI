import { useMemo } from "react";
import { journalLedgerTotals, money, plainLabel } from "../../../lib/booksFlow";
import type { BooksResultProps } from "../BooksResults";
import { rupees } from "../../../lib/tallyFlow";

export default function Ledgers({ result }: BooksResultProps) {
  const ledgerTotals = useMemo(() => journalLedgerTotals(result.journal), [result.journal]);
  const ledgers = useMemo(() => Object.entries(result.ledgers), [result.ledgers]);
  return <><p>Ledgers group records by category. The trial balance adds both sides before the year’s result is carried forward.</p><div className="table-region" tabIndex={0} role="region" aria-label="Ledger totals, scroll sideways"><table><caption>Ledgers - totals for each category</caption><thead><tr><th>Ledger (category)</th><th>Debit - money goes into</th><th>Credit - money comes out of</th><th>Balance - amount left</th></tr></thead><tbody>{ledgers.map(([name, l]) => <tr key={name}><th scope="row">{plainLabel(name)}</th><td>{rupees(ledgerTotals.get(name)?.debit || 0n)}</td><td>{rupees(ledgerTotals.get(name)?.credit || 0n)}</td><td>{money(l.balance)} ({l.side === "Dr" ? "Debit - goes into" : "Credit - comes out of"})</td></tr>)}</tbody></table></div><table><caption>Trial balance - totals on both sides</caption><thead><tr><th>Category</th><th>Debit - goes into</th><th>Credit - comes out of</th></tr></thead><tbody>{result.trial_balance.rows.map((r, n) => <tr key={n}><th scope="row">{plainLabel(r.ledger)}</th><td>{money(r.debit)}</td><td>{money(r.credit)}</td></tr>)}</tbody></table><p>Debits equal credits: {result.trial_balance.balanced ? "yes" : "no"}.</p></>;
}
