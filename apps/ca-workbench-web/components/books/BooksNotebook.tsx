"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { booksApi, type Example } from "../../lib/booksApi";
import { bookToForm, type BooksForm } from "../../lib/booksFlow";
import { BooksConvert, BooksHeading, useBooks } from "./BooksContext";
import { FiguresEditor, NotebookEditor } from "./BooksForm";

const BooksCsvInput = dynamic(() => import("./BooksCsvInput").then(module => module.BooksCsvInput));
const glossary: Record<string, string> = {
  "Single entry": "A notebook of money in and money out, without writing both sides of every event.", "Double entry": "Writing every event in two matching sides so all your categories stay in balance.", Debit: "The side where money goes into a category: usually things owned or costs go up. It does not always mean cash received.", Credit: "The matching side where money comes out of a category: usually income or amounts owed go up. It does not always mean cash paid.", Ledger: "One named category, such as cash, rent or a customer, grouping its records together.", "Trial balance": "A list of category totals checking that the two sides match.", "Trading account": "Sales less the cost of goods sold, showing what the goods earned before running costs.", "Profit and loss": "Income less all costs belonging to the period, showing profit or loss.", "Balance sheet": "A picture of what you own, what you owe, and the share left for you at one date.", "Receipts and payments": "All money received and paid, including money that belongs to other periods.", "Income and expenditure": "A club’s income and costs belonging to this period, whether paid yet or not.", "Net worth": "What you own minus what you owe.", Drawings: "Business money or goods taken by the owner for personal use.", "Outstanding expense": "A cost you already owe but have not paid.", "Prepaid expense": "A cost already paid for a future period.", "Accrued income": "Income already earned but not received.", Depreciation: "The value of equipment used up through wear, age or use.", "Closing stock": "The purchase cost of unsold goods at the end of the period.",
};

export function BooksNotebook() {
  const { active, busy, form, replaceReport, reset, run, setForm, token } = useBooks();
  const [examples, setExamples] = useState<Example[]>([]);
  const [exampleError, setExampleError] = useState("");
  const [csvOpened, setCsvOpened] = useState(false);
  const disabled = busy || token === undefined;
  const closed = active?.status === "CLOSED";

  useEffect(() => {
    let live = true;
    booksApi.examples().then(result => { if (live) setExamples(result.examples); })
      .catch(error => { if (live) setExampleError(error.message); });
    return () => { live = false; };
  }, []);

  return <>
    <BooksHeading title="Notebook">
      <p>Books from your notebook</p>
      <p>Single entry means a notebook of money in and money out - just like the one you already keep.</p>
      <p>Turn it into proper accounts: where the money went, your profit, and what you own and owe. Nothing is filed or sent anywhere. Sending to Tally is a separate choice that needs your approval.</p>
    </BooksHeading>
    {token !== undefined && <p>{token ? <>Signed in - you can keep these books over time in <Link href="/books/saved">My books</Link>.</> : <Link href="/tally">Sign in on the Tally Assistant page to keep these books over time</Link>}</p>}
    <details className="panel tally-step"><summary>What do these words mean?</summary><dl>{Object.entries(glossary).map(([term, definition]) => <div key={term}><dt>{term}</dt><dd>{definition}</dd></div>)}</dl></details>
    <section className="panel tally-step"><h2><span className="tally-number">1</span>Try a real-time example</h2><p>These are worked examples, ready to change and convert.</p><p aria-live="polite">{exampleError}</p><div className="tally-actions">{examples.map(example => <button className="tally-example" disabled={disabled || !!active} key={example.id} onClick={() => void run(async () => {
      const result = await booksApi.example(example.id);
      setForm(bookToForm(result.book));
      replaceReport();
      return `${example.title} loaded into the form.`;
    })}><strong>{example.title}</strong><p>{example.description}</p><span className="chip neutral">{example.entity_type === "nonprofit" ? "Club or charity" : example.entity_type}</span><p>{example.entries} notebook lines</p></button>)}</div><button disabled={disabled} onClick={reset}>Start with my own figures</button></section>
    <section className="panel tally-step"><h2><span className="tally-number">2</span>Who keeps these books?</h2><div className="tally-fields"><label>Book name<input maxLength={120} value={form.name} disabled={disabled || !!active} onChange={e => setForm({ ...form, name: e.target.value })} /></label><label>Who keeps these books?<select disabled={disabled || !!active} value={form.entity_type} onChange={e => setForm({ ...form, entity_type: e.target.value as BooksForm["entity_type"] })}><option value="business">Business - buy, sell or provide services</option><option value="individual">Individual - personal income, spending and savings</option><option value="nonprofit">Club or charity - member money and shared activities</option></select></label><label>Period start<input type="date" required disabled={disabled || !!active} value={form.period_start} onChange={e => setForm({ ...form, period_start: e.target.value })} /></label><label>Period end<input type="date" required disabled={disabled || !!active} value={form.period_end} onChange={e => setForm({ ...form, period_end: e.target.value })} /></label></div></section>
    <section className="panel tally-step"><h2><span className="tally-number">3</span>Where you stood at the start</h2><FiguresEditor value={form.opening} entity={form.entity_type} disabled={disabled || closed} onChange={opening => setForm({ ...form, opening })} /></section>
    <section className="panel tally-step"><h2><span className="tally-number">4</span>Your notebook</h2>{active && <p>New lines for {active.name}. Saved lines are in <Link href="/books/saved">My books</Link>.</p>}<NotebookEditor date={form.period_start} entries={form.entries} disabled={disabled || closed} onChange={entries => setForm({ ...form, entries })} /><details onToggle={e => { if (e.currentTarget.open) setCsvOpened(true); }}><summary>Paste or upload notebook CSV</summary>{csvOpened && <BooksCsvInput />}</details></section>
    <section className="panel tally-step"><h2><span className="tally-number">5</span>At the end of the period</h2><FiguresEditor value={form.closing} entity={form.entity_type} closing disabled={disabled || closed} onChange={closing => setForm({ ...form, closing })} />{!active && <BooksConvert />}{active && <p>Use <Link href="/books/saved">My books</Link> to save new lines or figures and refresh the saved report.</p>}</section>
  </>;
}
