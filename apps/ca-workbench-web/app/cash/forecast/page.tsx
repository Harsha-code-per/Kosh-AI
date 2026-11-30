import type { Metadata } from "next";
import { CASH } from "../../../lib/cashText";
import { CashForecast } from "./CashForecast";

export const metadata: Metadata = { title: CASH.en.forecast };

export default function ForecastPage() {
  return <CashForecast />;
}
