import type { Client } from "./mock.ts";
import { formatMoney } from "./money.ts";
import { creditAtRisk, stageOf } from "./month.ts";

export type Lang = "en" | "hi" | "kn";
export const LANGS: { code: Lang; label: string; speech: string }[] = [
  { code: "en", label: "English", speech: "en-IN" }, { code: "hi", label: "हिंदी", speech: "hi-IN" }, { code: "kn", label: "ಕನ್ನಡ", speech: "kn-IN" },
];
// Hindi and Kannada are first drafts for a native speaker to review before real owners see them.
const T = {
  en: {
    bills: (n: number) => `Your CA is waiting for ${n} bills from you. Send a photo of each bill.`,
    sales: "Tax on your sales", credit: "Minus credit from your supplier bills", toPay: "Tax to pay", waiting: (a: string) => `You could pay ${a} less once your suppliers file or correct their bills.`,
    stepsTitle: "Where your return is", steps: ["Your bills", "CA checks", "You approve", "Filed"], suppliersTitle: "Suppliers who have not filed yet",
    remind: "Remind these suppliers", reminded: "Reminder noted. Demo: no message was sent.", supplierSees: "See what your supplier sees",
    title: "Your GST status", due: (n: number, d: string) => `Your GST return is due in ${n} days (${d}).`,
    late: (n: number, d: string) => `Your GST return was due on ${d}, ${n} days ago. Ask your CA to file it soon to limit the late fee.`, ok: "All good. There is nothing you need to do.",
    missing: (n: number) => `${n} supplier bills are not in the government record. Until those suppliers file, you may lose input credit.`,
    mismatch: (n: number) => `${n} bills have a different amount or number. Your CA will check them.`,
    cash: (p: number) => `Only ${p}% of the tax can be paid from your cash ledger. Add money before the last date.`,
    pay: (a: string) => `Tax to pay this month: ${a}`, safe: "Kosh AI never files a return. You or your CA file it with your own OTP.",
  },
  hi: {
    bills: (n: number) => `आपका CA आपसे ${n} बिल का इंतज़ार कर रहा है। हर बिल की फ़ोटो भेजें।`,
    sales: "आपकी बिक्री पर टैक्स", credit: "घटाएँ: सप्लायर बिलों से क्रेडिट", toPay: "भरने वाला टैक्स", waiting: (a: string) => `सप्लायर अपने बिल भर दें या सुधार दें तो आपको ${a} कम भरना पड़ सकता है।`,
    stepsTitle: "आपका रिटर्न कहाँ है", steps: ["आपके बिल", "CA जाँच", "आपकी मंज़ूरी", "भरा गया"], suppliersTitle: "जिन सप्लायरों ने अभी रिटर्न नहीं भरा",
    remind: "इन सप्लायरों को याद दिलाएँ", reminded: "याद दिलाना दर्ज हुआ। डेमो: कोई संदेश नहीं भेजा गया।", supplierSees: "देखें सप्लायर को क्या दिखता है",
    title: "आपका GST हाल", due: (n: number, d: string) => `आपका GST रिटर्न ${n} दिन में भरना है (${d})।`,
    late: (n: number, d: string) => `आपका GST रिटर्न ${d} को, यानी ${n} दिन पहले भरना था। लेट फ़ीस कम रखने के लिए अपने CA से जल्दी भरवाएँ।`, ok: "सब ठीक है। आपकी ओर से कुछ करना बाकी नहीं।",
    missing: (n: number) => `${n} सप्लायर के बिल सरकारी रिकॉर्ड में नहीं दिख रहे। जब तक वे रिटर्न नहीं भरते, आपका इनपुट क्रेडिट रुक सकता है।`,
    mismatch: (n: number) => `${n} बिलों में रकम या नंबर मेल नहीं खा रहा। आपका CA इन्हें जाँचेगा।`,
    cash: (p: number) => `टैक्स का सिर्फ़ ${p}% नकद खाते से चुकाया जा सकता है। आख़िरी तारीख़ से पहले खाते में पैसे जमा करें।`,
    pay: (a: string) => `इस महीने भरने वाला टैक्स: ${a}`, safe: "Kosh AI कभी रिटर्न नहीं भरता। रिटर्न आप या आपके CA अपने OTP से भरते हैं।",
  },
  kn: {
    bills: (n: number) => `ನಿಮ್ಮ CA ನಿಮ್ಮಿಂದ ${n} ಬಿಲ್‌ಗಳಿಗಾಗಿ ಕಾಯುತ್ತಿದ್ದಾರೆ. ಪ್ರತಿ ಬಿಲ್‌ನ ಫೋಟೋ ಕಳುಹಿಸಿ.`,
    sales: "ನಿಮ್ಮ ಮಾರಾಟದ ಮೇಲಿನ ತೆರಿಗೆ", credit: "ಕಳೆಯಿರಿ: ಪೂರೈಕೆದಾರರ ಬಿಲ್‌ಗಳ ಕ್ರೆಡಿಟ್", toPay: "ಪಾವತಿಸಬೇಕಾದ ತೆರಿಗೆ", waiting: (a: string) => `ನಿಮ್ಮ ಪೂರೈಕೆದಾರರು ಬಿಲ್‌ಗಳನ್ನು ಸಲ್ಲಿಸಿದರೆ ಅಥವಾ ಸರಿಪಡಿಸಿದರೆ ನೀವು ${a} ಕಡಿಮೆ ಪಾವತಿಸಬಹುದು.`,
    stepsTitle: "ನಿಮ್ಮ ರಿಟರ್ನ್ ಎಲ್ಲಿದೆ", steps: ["ನಿಮ್ಮ ಬಿಲ್‌ಗಳು", "CA ಪರಿಶೀಲನೆ", "ನಿಮ್ಮ ಅನುಮೋದನೆ", "ಸಲ್ಲಿಸಲಾಗಿದೆ"], suppliersTitle: "ಇನ್ನೂ ರಿಟರ್ನ್ ಸಲ್ಲಿಸದ ಪೂರೈಕೆದಾರರು",
    remind: "ಈ ಪೂರೈಕೆದಾರರಿಗೆ ನೆನಪಿಸಿ", reminded: "ನೆನಪಿನೋಲೆ ದಾಖಲಾಗಿದೆ. ಡೆಮೋ: ಯಾವುದೇ ಸಂದೇಶ ಕಳುಹಿಸಿಲ್ಲ.", supplierSees: "ಪೂರೈಕೆದಾರರಿಗೆ ಏನು ಕಾಣುತ್ತದೆ ನೋಡಿ",
    title: "ನಿಮ್ಮ GST ಸ್ಥಿತಿ", due: (n: number, d: string) => `ನಿಮ್ಮ GST ರಿಟರ್ನ್ ಅನ್ನು ${n} ದಿನಗಳಲ್ಲಿ ಸಲ್ಲಿಸಬೇಕು (${d}).`,
    late: (n: number, d: string) => `ನಿಮ್ಮ GST ರಿಟರ್ನ್ ಅನ್ನು ${d} ರಂದು, ಅಂದರೆ ${n} ದಿನಗಳ ಹಿಂದೆ ಸಲ್ಲಿಸಬೇಕಿತ್ತು. ವಿಳಂಬ ಶುಲ್ಕ ಕಡಿಮೆ ಮಾಡಲು ನಿಮ್ಮ CA ಅವರ ಮೂಲಕ ಬೇಗ ಸಲ್ಲಿಸಿ.`, ok: "ಎಲ್ಲವೂ ಸರಿಯಾಗಿದೆ. ನೀವು ಏನೂ ಮಾಡಬೇಕಿಲ್ಲ.",
    missing: (n: number) => `${n} ಪೂರೈಕೆದಾರರ ಬಿಲ್‌ಗಳು ಸರ್ಕಾರದ ದಾಖಲೆಯಲ್ಲಿ ಕಾಣಿಸುತ್ತಿಲ್ಲ. ಅವರು ರಿಟರ್ನ್ ಸಲ್ಲಿಸುವವರೆಗೆ ನಿಮ್ಮ ಇನ್‌ಪುಟ್ ಕ್ರೆಡಿಟ್ ತಡೆಯಾಗಬಹುದು.`,
    mismatch: (n: number) => `${n} ಬಿಲ್‌ಗಳಲ್ಲಿ ಮೊತ್ತ ಅಥವಾ ಸಂಖ್ಯೆ ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ. ನಿಮ್ಮ CA ಅವುಗಳನ್ನು ಪರಿಶೀಲಿಸುತ್ತಾರೆ.`,
    cash: (p: number) => `ತೆರಿಗೆಯ ${p}% ಮಾತ್ರ ನಗದು ಖಾತೆಯಿಂದ ಪಾವತಿಸಲು ಸಾಧ್ಯ. ಕೊನೆಯ ದಿನಾಂಕದ ಮೊದಲು ಖಾತೆಗೆ ಹಣ ಹಾಕಿ.`,
    pay: (a: string) => `ಈ ತಿಂಗಳು ಪಾವತಿಸಬೇಕಾದ ತೆರಿಗೆ: ${a}`, safe: "Kosh AI ಎಂದಿಗೂ ರಿಟರ್ನ್ ಸಲ್ಲಿಸುವುದಿಲ್ಲ. ನೀವು ಅಥವಾ ನಿಮ್ಮ CA ನಿಮ್ಮ OTP ಯಿಂದ ಸಲ್ಲಿಸುತ್ತೀರಿ.",
  },
} as const;
export { T as OWNER };

export type Card = { id: string; act: boolean; text: string };

export function ownerFigures(c: Client, today: Date) {
  const due = new Date(c.deadline + "T00:00:00");
  const left = Math.ceil((due.getTime() - today.getTime()) / 86400000);
  const days = Math.max(0, left), late = Math.max(0, -left);
  const mismatched = c.invoices.filter(i => i.status === "MISMATCH" || i.status === "FUZZY").length;
  return { due, days, late, mismatched };
}

/** What a shop owner needs to hear, in their language: when, what to do, how much, and that a human files. Facts come from the same client record the CA sees. */
export function ownerCards(c: Client, lang: Lang, today: Date): Card[] {
  const t = T[lang], speech = LANGS.find(l => l.code === lang)!.speech;
  const { due, days, late, mismatched } = ownerFigures(c, today);
  const date = due.toLocaleDateString(speech, { day: "numeric", month: "long", year: "numeric" });
  const cards: Card[] = [{ id: "due", act: days <= 7, text: late ? t.late(late, date) : t.due(days, date) }];
  if (c.billsPending) cards.push({ id: "bills", act: true, text: t.bills(c.billsPending) });
  if (c.pendingVendor2b) cards.push({ id: "missing", act: true, text: t.missing(c.pendingVendor2b) });
  if (mismatched) cards.push({ id: "mismatch", act: false, text: t.mismatch(mismatched) });
  if (c.cashShortfall) cards.push({ id: "cash", act: true, text: t.cash(c.cashRatioPct) });
  if (cards.length === 1) cards.push({ id: "ok", act: false, text: t.ok });
  cards.push({ id: "pay", act: false, text: t.pay(formatMoney(c.netGstPayablePaise)) }, { id: "safe", act: false, text: t.safe });
  return cards;
}
/** The owner's tax this month as a sum they can follow: tax on sales minus usable credit is what they pay. Credit still waiting on suppliers would lower it. */
export function ownerTax(c: Client) {
  const credit = c.invoices.reduce((n, i) => i.status === "EXACT" || i.status === "FUZZY" ? n + i.register.taxPaise : n, 0);
  return { sales: c.netGstPayablePaise + credit, credit, toPay: c.netGstPayablePaise, waiting: Math.min(creditAtRisk(c), c.netGstPayablePaise) };
}
/** Owner-facing step: 0 their bills, 1 CA checking, 2 their approval, 3 filed. */
export const ownerStep = (c: Client) => ({ bills: 0, match: 1, ready: 1, client: 2, filed: 3 })[stageOf(c)];
export const ownerTitle = (lang: Lang) => T[lang].title;
export const LISTEN = { en: ["▶ Listen", "■ Stop"], hi: ["▶ सुनें", "■ रोकें"], kn: ["▶ ಕೇಳಿ", "■ ನಿಲ್ಲಿಸಿ"] } as const;
