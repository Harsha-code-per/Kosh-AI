import type { ReactNode } from "react";
import styles from "./import.module.css";

export function InvoiceTable({ title, headings, children }: { title: string; headings: string[]; children: ReactNode }) {
  return <div className={`table-region ${styles.table}`} tabIndex={0} role="region" aria-label={title}>
    <table><caption className="sr-only">{title}</caption>
      <thead><tr>{headings.map(heading => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  </div>;
}
