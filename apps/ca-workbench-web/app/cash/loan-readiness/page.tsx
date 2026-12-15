import type { Metadata } from "next";
import { LOAN } from "../../../lib/loanText";
import { LoanReadiness } from "./LoanReadiness";

export const metadata: Metadata = { title: LOAN.en.title };

export default function LoanReadinessPage() {
  return <LoanReadiness />;
}
