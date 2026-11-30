import type { ReactNode } from "react";
import { BooksProvider, BooksStatus } from "../../components/books/BooksContext";
import "./books.css";

export default function BooksLayout({ children }: { children: ReactNode }) {
  return <BooksProvider>
    <div className="tally-assistant books-assistant">
      <BooksStatus />
      {children}
    </div>
  </BooksProvider>;
}
