import type { Metadata } from "next";
import { CASH } from "../../../lib/cashText";
import { CashDiscounting } from "./CashDiscounting";

export const metadata: Metadata = { title: CASH.en.discounting };

export default function DiscountingPage() {
  return <CashDiscounting />;
}
