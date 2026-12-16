import type { Client } from "./mock.ts";
import { formatMoney } from "./money.ts";

/** The CA's month for the October 2026 return, read on the demo clock. Dates follow the GST calendar: GSTR-1 by the 11th, 2B on the 14th, GSTR-3B by the 20th. */
/** The sample data's fixed date, shared by the CA and owner screens so both tell the same story. */
export const DEMO_DAY = "2026-11-18";
export const MONTH = { today: 18, days: 30, label: "November 2026", period: "October 2026",
  marks: [{ day: 11, label: "GSTR-1" }, { day: 14, label: "2B out" }, { day: 20, label: "GSTR-3B" }] } as const;

export const STAGES = ["bills", "match", "ready", "client", "filed"] as const;
export type Stage = typeof STAGES[number];
export const STAGE_LABEL: Record<Stage, string> = {
  bills: "Waiting for bills", match: "Matching with 2B", ready: "Ready for client", client: "Waiting for client", filed: "Filed",
};

export function stageOf(c: Client): Stage {
  if (c.filed) return "filed";
  if (c.billsPending) return "bills";
  if (!c.readyToFile) return "match";
  return c.otpRequested ? "client" : "ready";
}

/** Same rule as the engine's deferred_itc: tax on bills missing from 2B or differing from it cannot be claimed yet. */
export const creditAtRisk = (c: Client) => c.invoices.reduce((sum, i) => i.status === "MISSING_2B" || i.status === "MISMATCH" ? sum + i.register.taxPaise : sum, 0);
const differing = (c: Client) => c.invoices.filter(i => i.status === "MISMATCH" || i.status === "FUZZY").length;
/** Big rupee figures the way a CA says them: ₹20.25 lakh. */
export const lakh = (paise: number) => `₹${(paise / 1e7).toLocaleString("en-IN", { maximumFractionDigits: 2 })} lakh`;
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

export type Action = "remind" | "chase" | "open" | "send" | "resend";
export const ACTION_LABEL: Record<Action, string> = { remind: "Remind", chase: "Chase suppliers", open: "Open", send: "Send for approval", resend: "Resend" };

/** What the CA does next for one client, in words, and the one button for it. */
export function nextStep(c: Client): { text: string; action: Action | null } {
  switch (stageOf(c)) {
    case "filed": return { text: "GSTR-3B filed", action: null };
    case "bills": return { text: `${plural(c.billsPending, "bill")} still to come from the client`, action: "remind" };
    case "ready": return { text: `Ready. Send ${formatMoney(c.netGstPayablePaise)} to the client to approve`, action: "send" };
    case "client": return { text: "Waiting for the client's OTP and payment", action: "resend" };
  }
  if (c.pendingVendor2b) return { text: `${plural(c.pendingVendor2b, "supplier bill")} not in 2B · ${formatMoney(creditAtRisk(c))} credit at risk`, action: "chase" };
  if (differing(c)) return { text: `${plural(differing(c), "bill")} ${differing(c) === 1 ? "differs" : "differ"} from 2B`, action: "open" };
  if (c.rule37Adjustments + c.rcmAdjustments) return { text: `Check ${plural(c.rule37Adjustments + c.rcmAdjustments, "Rule 37 or reverse charge entry", "Rule 37 or reverse charge entries")}`, action: "open" };
  return { text: `Cash covers only ${c.cashRatioPct}% of the tax`, action: "open" };
}

export type Todo = { id: Action; text: string; ids: string[] };

/** "Do today": one line per kind of work, each acting on every client it names. */
export function todos(clients: readonly Client[]): Todo[] {
  const by = (action: Action) => clients.filter(c => nextStep(c).action === action);
  const bills = by("remind"), chase = by("chase"), open = by("open"), send = by("send"), resend = by("resend");
  const risk = chase.reduce((sum, c) => sum + creditAtRisk(c), 0), suppliers = chase.reduce((n, c) => n + c.pendingVendor2b, 0);
  const tax = send.reduce((sum, c) => sum + c.netGstPayablePaise, 0);
  const many = (n: number, one: string, other: string) => n === 1 ? one : other;
  const list: Todo[] = [
    { id: "remind", text: many(bills.length, "client hasn't", "clients haven't") + ` sent all ${MONTH.period.split(" ")[0]} bills`, ids: bills.map(c => c.id) },
    { id: "chase", text: `${many(chase.length, "client has", "clients have")} supplier bills missing from 2B: ${plural(suppliers, "bill")}, ${lakh(risk)} of credit waiting`, ids: chase.map(c => c.id) },
    { id: "send", text: `${many(send.length, "return", "returns")} ready: ${lakh(tax)} of tax for clients to approve`, ids: send.map(c => c.id) },
    { id: "resend", text: `${many(resend.length, "client hasn't", "clients haven't")} given the OTP yet`, ids: resend.map(c => c.id) },
    { id: "open", text: `${many(open.length, "client has", "clients have")} bills to correct against 2B`, ids: open.map(c => c.id) },
  ];
  return list.filter(t => t.ids.length);
}
