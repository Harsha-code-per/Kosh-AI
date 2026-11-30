import { useMemo } from "react";
import { money, statementRows } from "../../../lib/booksFlow";
import type { BooksResultProps } from "../BooksResults";

export default function Statements({ result, entity }: BooksResultProps) {
  const tables = useMemo(() => statementRows(result.statements, entity), [result.statements, entity]);
  return <>{tables.map(t => <div key={t.key}><h3>{t.title}</h3><p>What this shows: {t.caption}</p><table><caption>{t.title}</caption><thead><tr><th scope="col">Item</th><th scope="col">Amount</th></tr></thead><tbody>{t.rows.map((r, n) => <tr key={n}><th scope="row">{r.label}</th><td>{money(r.amount)}</td></tr>)}</tbody></table></div>)}</>;
}
