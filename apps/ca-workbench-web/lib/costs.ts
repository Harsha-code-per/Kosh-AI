import { planFor } from "./pricing.ts";

/**
 * What one client business costs Kosh to run for a month, from published rates (sources in docs/BUSINESS.md).
 * Usage is set high on purpose: a busy micro-business, with the hosted AI used for every bill.
 * All amounts in rupees, GST on our inputs included where we cannot claim it back.
 */
export const USD = 90;                       // assumption: rupees per US dollar, rounded up
export const USAGE = { whatsapp: 30, bills: 60, questions: 30, mbPerBill: 0.5, keepMonths: 72 };
export const RATE = {
  whatsappUtility: 0.115 * 1.18,             // Meta India utility message ₹0.115 + 18% GST; owners' own messages and our replies within 24 h are free
  aiInPerM: 0.10 * USD, aiOutPerM: 0.50 * USD, // Claude Haiku 5.5, per million tokens
  billTokens: [1600, 400], questionTokens: [6000, 600],
  storagePerGbMonth: 0.025 * USD,            // object storage; bill photos kept 72 months (CGST Act s.36)
  paymentFee: 0.02 * 1.18,                   // payment gateway 2% + GST on the fee
  supportPerCa: 150,                         // assumption: one support person (₹30,000 a month) per 200 CA accounts
  gspPerGstin: 60 * 1.18,                    // GSP calls for one GSTIN's month (2B fetch, GSTR-1, 3B), vendor estimate
};
export const FIXED = { hosting: (20 + 25 + 24 + 10) * USD, team: 2_00_000 }; // web, database, API server, backups; assumption: 3 people

const ai = (n: number, [i, o]: number[]) => n * (i * RATE.aiInPerM + o * RATE.aiOutPerM) / 1e6;

/** Running cost of one client for a month, by line. Storage is at steady state, with 72 months of photos kept. */
export function clientCost() {
  const lines = {
    whatsapp: USAGE.whatsapp * RATE.whatsappUtility,
    ai: ai(USAGE.bills, RATE.billTokens) + ai(USAGE.questions, RATE.questionTokens),
    storage: USAGE.bills * USAGE.mbPerBill * USAGE.keepMonths / 1024 * RATE.storagePerGbMonth,
  };
  return { ...lines, total: lines.whatsapp + lines.ai + lines.storage };
}

/** What a CA with this many clients costs us, pays us, and what is left to build and run Kosh. */
export function economics(clients: number) {
  const n = Math.max(1, Math.floor(clients)), price = planFor(n).monthly;
  const cost = n * clientCost().total + (price ? RATE.supportPerCa : 0) + price * RATE.paymentFee;
  return { price, cost, left: price - cost, margin: price ? (price - cost) / price : 0 };
}

/** Paying CAs needed (each this size) to cover hosting and the team. */
export const breakEven = (clients: number) => Math.ceil((FIXED.hosting + FIXED.team) / economics(clients).left);
