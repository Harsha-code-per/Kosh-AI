import type { Metadata } from "next";
import { TRADE } from "../../../lib/tradeText";
import { TradeCalculator } from "./TradeCalculator";
import "../../compliance/compliance.css";
import "./trade.css";

export const metadata: Metadata = { title: TRADE.en.heading };

export default function TradePage() {
  return <TradeCalculator />;
}
