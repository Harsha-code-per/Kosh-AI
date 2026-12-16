import type { ReactNode } from "react";
import { BooksStatus } from "../../components/books/BooksContext";
import "./books.css";

export default function BooksLayout({ children }: { children: ReactNode }) {
  return <div className="tally-assistant books-assistant">
    <BooksStatus />
    {children}
  </div>;
}
