import { useMemo } from "react";
import { explainSource, journalRows, money, plainLabel } from "../../../lib/booksFlow";
import type { BooksResultProps } from "../BooksResults";
import { useBooks } from "../BooksContext";

export default function Journal({ result }: BooksResultProps) {
  const { source: filter, setSource: setFilter } = useBooks();
  const rows = useMemo(() => journalRows(result.journal, filter), [result.journal, filter]);
  return <><p>Journal - each event written on two matching sides. Debit: money goes into a category; credit: money comes out of a category. These are bookkeeping directions, not always cash movements.</p><label>Filter by source<select value={filter} onChange={e => setFilter(e.target.value)}>{[["all", "All sources"], ["opening", "Opening - where you started"], ["cash_book", "Your notebook"], ["derived", "Worked out for you"], ["adjustment", "Year-end adjustments"], ["closing", "Closing - carry the result into your share"]].map(([v, l]) => <option value={v} key={v}>{l}</option>)}</select></label><div className="table-region" tabIndex={0} role="region" aria-label="Journal, scroll sideways"><table className="books-wide"><caption>Journal - matching records</caption><thead><tr><th>Date</th><th>Source and explanation</th><th>Narration - what happened</th><th>Ledger - category</th><th>Debit - money goes into</th><th>Credit - money comes out of</th></tr></thead><tbody>{rows.map((r, n) => <tr key={n}><td>{r.date}</td><td>{explainSource(r.source)}</td><td>{r.narration}</td><td>{plainLabel(r.ledger)}</td><td>{money(r.debit)}</td><td>{money(r.credit)}</td></tr>)}</tbody></table></div></>;
}
