import Link from "next/link";
import { memo } from "react";
import type { AiStatus, Draft } from "../../lib/tallyApi";
import { flagMessage, paise, rupees } from "../../lib/tallyFlow";

export const suspense = (draft: Draft) => draft.lines.some(line => line.ledger === "Suspense A/c");

export function AiChip({ ai }: { ai?: AiStatus }) { return ai ? <p><span className="chip neutral">{ai.enabled ? "AI assist is on" : ai.note}</span></p> : null; }
export function Flags({ flags }: { flags: string[] }) { return flags.length ? <ul className="tally-flags">{[...new Set(flags)].map(flag => <li key={flag}>{flagMessage(flag)}</li>)}</ul> : <p>No additional checks flagged. Review the details before adding.</p>; }
export const DraftTable = memo(function DraftTable({ draft }: { draft: Draft }) {
  return <><p>Debit and credit are the two sides of each record. Debit usually raises cash or costs; credit usually lowers cash or raises income or money owed. See the <Link href="/tally/setup#tally-glossary">Tally glossary</Link>.</p><div className="table-region" tabIndex={0} role="region" aria-label="What Tally will record"><table><caption>What Tally will record</caption><thead><tr><th scope="col">Ledger (category)</th><th scope="col">Goes up or down</th><th scope="col">Amount</th></tr></thead><tbody>{draft.lines.map((line, index) => <tr key={index}><td>{line.ledger}</td><td>{line.side === "Dr" ? "Debit — cash/costs up, money owed/income down" : "Credit — cash/costs down, money owed/income up"}</td><td>{rupees(paise(line.amount))}</td></tr>)}</tbody></table></div></>;
});
