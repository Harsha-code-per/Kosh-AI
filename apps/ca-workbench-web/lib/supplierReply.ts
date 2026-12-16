import type { Lang } from "./ownerText.ts";

/** The supplier's side of a reminder: one signed link, one invoice, one answer. No login. The API refuses a changed or expired link. */
export type Answer = "FILED" | "WILL_FILE" | "NOT_OURS";
export type ReplyInvoice = { supplier_gstin: string; invoice_no: string; invoice_date: string; taxable: string; tax: string; period: string; buyer_name: string };
export type SupplierAnswer = { answer: Answer; by: string | null };
export type ReplyView = ReplyInvoice & { answer: SupplierAnswer | null };
export type ReplyError = "expired" | "invalid" | "tooMany" | "date" | "unavailable";

const errorOf = (status: number): ReplyError => status === 410 ? "expired" : status === 404 ? "invalid" : status === 429 ? "tooMany" : status === 422 ? "date" : "unavailable";
const path = (token: string) => `/api/v1/supplier-replies/${encodeURIComponent(token)}`;

export async function readReply(token: string, fetcher: typeof fetch = fetch): Promise<ReplyView | { error: ReplyError }> {
  try {
    const r = await fetcher(path(token), { signal: AbortSignal.timeout(10_000) });
    return r.ok ? await r.json() : { error: errorOf(r.status) };
  } catch { return { error: "unavailable" }; }
}

export async function sendReply(token: string, answer: Answer, by: string | undefined, fetcher: typeof fetch = fetch): Promise<{ ok: true } | { error: ReplyError }> {
  try {
    const r = await fetcher(path(token), { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(10_000),
      body: JSON.stringify(answer === "WILL_FILE" ? { answer, by } : { answer }) });
    return r.ok ? { ok: true } : { error: errorOf(r.status) };
  } catch { return { error: "unavailable" }; }
}

/** Buyer side: a link for one missing invoice, from a signed-in session. */
export async function makeReplyLink(session: string, invoice: ReplyInvoice, fetcher: typeof fetch = fetch): Promise<string | null> {
  try {
    const r = await fetcher("/api/v1/supplier-replies/links", { method: "POST", signal: AbortSignal.timeout(10_000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session}` }, body: JSON.stringify(invoice) });
    return r.ok ? (await r.json()).path : null;
  } catch { return null; }
}

type Text = {
  title: (buyer: string) => string; intro: string; invoice: string; date: string; taxable: string; tax: string;
  filed: string; willFile: string; by: string; notOurs: string; send: string; thanks: Record<Answer, string>; change: string;
  errors: Record<ReplyError, string>; loading: string; privacy: string;
};
export const REPLY_TEXT: Record<Lang, Text> = {
  en: {
    title: buyer => `${buyer} is asking about one invoice`, intro: "Their GST credit waits until this invoice shows in their GSTR-2B. Pick one answer. You do not need to sign in.",
    invoice: "Invoice", date: "Date", taxable: "Taxable value", tax: "GST",
    filed: "I have filed it in GSTR-1", willFile: "I will file or correct it by", by: "Date", notOurs: "This is not our invoice", send: "Send answer",
    thanks: { FILED: "Thank you. We have told them it is filed.", WILL_FILE: "Thank you. We have told them the date.", NOT_OURS: "Thank you. We have told them it is not your invoice." },
    change: "You can change your answer from this page.",
    errors: { expired: "This link has expired. Ask the buyer for a new one.", invalid: "This link is not valid.", tooMany: "This link has been answered too many times. Ask the buyer for a new one.",
      date: "Pick a date within the next 60 days.", unavailable: "Could not reach Kosh. Check your connection and try again." },
    loading: "Loading the invoice…", privacy: "This page shows only this one invoice. Your answer is kept in the buyer's audit record.",
  },
  hi: {
    title: buyer => `${buyer} एक बिल के बारे में पूछ रहे हैं`, intro: "जब तक यह बिल उनके GSTR-2B में नहीं दिखता, उनका GST क्रेडिट रुका रहता है। एक जवाब चुनें। साइन इन की ज़रूरत नहीं।",
    invoice: "बिल", date: "तारीख", taxable: "कर योग्य मूल्य", tax: "GST",
    filed: "मैंने इसे GSTR-1 में भर दिया है", willFile: "मैं इसे इस तारीख तक भरूँगा या सुधारूँगा", by: "तारीख", notOurs: "यह हमारा बिल नहीं है", send: "जवाब भेजें",
    thanks: { FILED: "धन्यवाद। हमने उन्हें बता दिया कि यह भर दिया गया है।", WILL_FILE: "धन्यवाद। हमने उन्हें तारीख बता दी है।", NOT_OURS: "धन्यवाद। हमने उन्हें बता दिया कि यह आपका बिल नहीं है।" },
    change: "आप इसी पेज से अपना जवाब बदल सकते हैं।",
    errors: { expired: "यह लिंक पुराना हो गया है। खरीदार से नया लिंक माँगें।", invalid: "यह लिंक सही नहीं है।", tooMany: "इस लिंक पर बहुत बार जवाब दिया जा चुका है। खरीदार से नया लिंक माँगें।",
      date: "अगले 60 दिनों में की कोई तारीख चुनें।", unavailable: "Kosh से जुड़ नहीं पाए। कनेक्शन जाँचकर फिर कोशिश करें।" },
    loading: "बिल खुल रहा है…", privacy: "इस पेज पर सिर्फ़ यही एक बिल दिखता है। आपका जवाब खरीदार के ऑडिट रिकॉर्ड में रहता है।",
  },
  kn: {
    title: buyer => `${buyer} ಒಂದು ಬಿಲ್ ಬಗ್ಗೆ ಕೇಳುತ್ತಿದ್ದಾರೆ`, intro: "ಈ ಬಿಲ್ ಅವರ GSTR-2B ಯಲ್ಲಿ ಕಾಣುವವರೆಗೆ ಅವರ GST ಕ್ರೆಡಿಟ್ ಕಾಯುತ್ತದೆ. ಒಂದು ಉತ್ತರ ಆರಿಸಿ. ಸೈನ್ ಇನ್ ಬೇಕಿಲ್ಲ.",
    invoice: "ಬಿಲ್", date: "ದಿನಾಂಕ", taxable: "ತೆರಿಗೆ ಮೌಲ್ಯ", tax: "GST",
    filed: "ನಾನು ಇದನ್ನು GSTR-1 ನಲ್ಲಿ ಸಲ್ಲಿಸಿದ್ದೇನೆ", willFile: "ಈ ದಿನಾಂಕದೊಳಗೆ ಸಲ್ಲಿಸುತ್ತೇನೆ ಅಥವಾ ಸರಿಪಡಿಸುತ್ತೇನೆ", by: "ದಿನಾಂಕ", notOurs: "ಇದು ನಮ್ಮ ಬಿಲ್ ಅಲ್ಲ", send: "ಉತ್ತರ ಕಳುಹಿಸಿ",
    thanks: { FILED: "ಧನ್ಯವಾದ. ಇದು ಸಲ್ಲಿಸಲಾಗಿದೆ ಎಂದು ಅವರಿಗೆ ತಿಳಿಸಿದ್ದೇವೆ.", WILL_FILE: "ಧನ್ಯವಾದ. ದಿನಾಂಕವನ್ನು ಅವರಿಗೆ ತಿಳಿಸಿದ್ದೇವೆ.", NOT_OURS: "ಧನ್ಯವಾದ. ಇದು ನಿಮ್ಮ ಬಿಲ್ ಅಲ್ಲ ಎಂದು ಅವರಿಗೆ ತಿಳಿಸಿದ್ದೇವೆ." },
    change: "ಇದೇ ಪುಟದಿಂದ ನಿಮ್ಮ ಉತ್ತರ ಬದಲಿಸಬಹುದು.",
    errors: { expired: "ಈ ಲಿಂಕ್ ಅವಧಿ ಮುಗಿದಿದೆ. ಖರೀದಿದಾರರಿಂದ ಹೊಸ ಲಿಂಕ್ ಕೇಳಿ.", invalid: "ಈ ಲಿಂಕ್ ಸರಿಯಿಲ್ಲ.", tooMany: "ಈ ಲಿಂಕ್‌ಗೆ ತುಂಬಾ ಬಾರಿ ಉತ್ತರಿಸಲಾಗಿದೆ. ಖರೀದಿದಾರರಿಂದ ಹೊಸ ಲಿಂಕ್ ಕೇಳಿ.",
      date: "ಮುಂದಿನ 60 ದಿನಗಳೊಳಗಿನ ದಿನಾಂಕ ಆರಿಸಿ.", unavailable: "Kosh ತಲುಪಲಾಗಲಿಲ್ಲ. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ." },
    loading: "ಬಿಲ್ ತೆರೆಯುತ್ತಿದೆ…", privacy: "ಈ ಪುಟ ಈ ಒಂದು ಬಿಲ್ ಮಾತ್ರ ತೋರಿಸುತ್ತದೆ. ನಿಮ್ಮ ಉತ್ತರ ಖರೀದಿದಾರರ ಆಡಿಟ್ ದಾಖಲೆಯಲ್ಲಿ ಉಳಿಯುತ್ತದೆ." },
};
