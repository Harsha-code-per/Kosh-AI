"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useAssistantFacts } from "../../lib/assistantContext";
import { booksFacts } from "../../lib/assistantFacts";
import type { Conversion, EntityType } from "../../lib/booksApi";
import { booksEmptyState } from "../../lib/booksWorkspace";
import { PrintButton, PrintFooter, PrintMetadata } from "../app/PrintButton";
import { BooksHeading, useBooks } from "./BooksContext";

const sections = {
  summary: dynamic(() => import("./results/Summary")),
  statements: dynamic(() => import("./results/Statements")),
  journal: dynamic(() => import("./results/Journal")),
  ledgers: dynamic(() => import("./results/Ledgers")),
  checks: dynamic(() => import("./results/Checks")),
};

export type BooksResultProps = { result: Conversion; entity: EntityType };

export function BooksResults({ title, section }: { title: string; section: keyof typeof sections }) {
  const { report, token } = useBooks();
  const publishFacts = section === "summary" || section === "statements" || section === "ledgers";
  useAssistantFacts(useMemo(() => publishFacts && report ? booksFacts(report.result, report.entity) : null, [publishFacts, report]));
  const Section = sections[section];
  const empty = booksEmptyState(report);

  async function download(result: Conversion) {
    const { journalCsv } = await import("../../lib/booksFlow");
    const url = URL.createObjectURL(new Blob([journalCsv(result.journal)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "my-books-journal.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <>
    <BooksHeading title={title} actions={section !== "checks" && <PrintButton />}>
      {section !== "checks" && <PrintMetadata />}
    </BooksHeading>
    {report ? <section className="panel tally-step" aria-labelledby="books-report-heading">
      <h2 id="books-report-heading">Your proper books</h2>
      <button onClick={() => void download(report.result)}>Download as spreadsheet</button>
      <Section result={report.result} entity={report.entity} />
    </section> : token !== undefined && empty && <section className="panel tally-step">
      <p>{empty.message}</p>
      <Link className="button-link" href={empty.href}>{empty.action}</Link>
    </section>}
    {section !== "checks" && <PrintFooter />}
  </>;
}
