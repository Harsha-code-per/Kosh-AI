import { useMemo } from "react";
import { glance, money } from "../../../lib/booksFlow";
import type { BooksResultProps } from "../BooksResults";

export default function Summary({ result, entity }: BooksResultProps) {
  const cards = useMemo(() => glance(result, entity), [result, entity]);
  return <><div className="summary">{cards.map(c => <div className="tile" key={c.label}><span>{c.label}</span><strong className="amount">{money(c.amount)}</strong></div>)}</div><p>{entity === "business" ? `Your business made a ${cards[1].label.toLowerCase()} of ${money(cards[1].amount)} this period.` : entity === "nonprofit" ? `Your club’s ${cards[2].label.toLowerCase()} is ${money(cards[2].amount)} this period.` : `Your ${cards[2].label.toLowerCase()} are ${money(cards[2].amount)} this period.`}{(result.questions.length > 0 || result.warnings.length > 0 || result.counts.needs_review > 0) && " Check the questions before relying on these figures."}</p></>;
}
