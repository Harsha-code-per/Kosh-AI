import { canOpen, roleOf } from "./access.ts";
import type { Lang } from "./ownerText.ts";

export const TOUR_KEY = "kosh-tour-done";
/** A step points at a sidebar page (href) or, with no href, at the whole app. */
export type TourStep = { href?: string; title: string; body: string };
type Steps = Record<Lang, TourStep[]>;

const OWNER: Steps = {
  en: [
    { title: "Welcome to Kosh AI", body: "Send your purchase bills on WhatsApp. Your CA checks them, and nothing reaches Tally or the GST portal until you approve. During the pilot, only phones registered with Kosh can send bills to our Meta test number." },
    { href: "/owner", title: "Your month in plain words", body: "How much GST you paid, how much comes back as credit, and which suppliers are holding it up. Press Listen to hear it." },
    { href: "/tally/approvals", title: "Approve entries for Tally", body: "Your CA prepares book entries here. Approve each one before it is posted to your Tally." },
    { href: "/tally/connection", title: "Connect your Tally PC once", body: "Create a pairing code and run the small Kosh bridge on the computer that has Tally. Approved entries then post by themselves." },
    { href: "/compliance/calendar", title: "Never miss a due date", body: "GST, TDS and advance tax dates for your business, with the late fee if you miss one." },
    { href: "/audit", title: "Every step is recorded", body: "Who prepared, approved and posted each entry, in a record that cannot be changed quietly." },
    { title: "Ask Kosh anything", body: "Use the Ask Kosh button at the bottom right to ask a question in English, Hindi or Kannada. You can replay this tour from the menu." },
  ],
  hi: [
    { title: "Kosh AI में आपका स्वागत है", body: "अपने खरीद के बिल WhatsApp पर भेजें। आपके CA उन्हें जाँचते हैं, और आपकी मंज़ूरी के बिना कुछ भी Tally या GST पोर्टल पर नहीं जाता। पायलट में केवल Kosh में दर्ज फ़ोन ही हमारे Meta टेस्ट नंबर पर बिल भेज सकते हैं।" },
    { href: "/owner", title: "आपका महीना सरल शब्दों में", body: "आपने कितना GST दिया, कितना क्रेडिट वापस आता है, और कौन से सप्लायर उसे रोक रहे हैं। सुनने के लिए Listen दबाएँ।" },
    { href: "/tally/approvals", title: "Tally की एंट्री मंज़ूर करें", body: "आपके CA यहाँ एंट्री तैयार करते हैं। Tally में जाने से पहले हर एंट्री को मंज़ूर करें।" },
    { href: "/tally/connection", title: "Tally कंप्यूटर एक बार जोड़ें", body: "पेयरिंग कोड बनाएँ और Tally वाले कंप्यूटर पर Kosh ब्रिज चलाएँ। फिर मंज़ूर एंट्री अपने आप पोस्ट होती हैं।" },
    { href: "/compliance/calendar", title: "कोई तारीख़ न छूटे", body: "आपके व्यापार की GST, TDS और अग्रिम कर की तारीख़ें, और चूकने पर लेट फ़ीस।" },
    { href: "/audit", title: "हर कदम दर्ज होता है", body: "हर एंट्री किसने तैयार की, मंज़ूर की और पोस्ट की, ऐसे रिकॉर्ड में जिसे चुपचाप बदला नहीं जा सकता।" },
    { title: "Kosh से कुछ भी पूछें", body: "नीचे दाईं ओर Ask Kosh बटन से हिंदी, अंग्रेज़ी या कन्नड़ में सवाल पूछें। यह टूर मेन्यू से फिर देख सकते हैं।" },
  ],
  kn: [
    { title: "Kosh AI ಗೆ ಸ್ವಾಗತ", body: "ನಿಮ್ಮ ಖರೀದಿ ಬಿಲ್‌ಗಳನ್ನು WhatsApp ನಲ್ಲಿ ಕಳುಹಿಸಿ. ನಿಮ್ಮ CA ಅವುಗಳನ್ನು ಪರಿಶೀಲಿಸುತ್ತಾರೆ, ನಿಮ್ಮ ಅನುಮತಿ ಇಲ್ಲದೆ ಏನೂ Tally ಅಥವಾ GST ಪೋರ್ಟಲ್‌ಗೆ ಹೋಗುವುದಿಲ್ಲ. ಪೈಲಟ್‌ನಲ್ಲಿ Kosh ನಲ್ಲಿ ನೋಂದಾಯಿಸಿದ ಫೋನ್‌ಗಳು ಮಾತ್ರ ನಮ್ಮ Meta ಪರೀಕ್ಷಾ ಸಂಖ್ಯೆಗೆ ಬಿಲ್ ಕಳುಹಿಸಬಹುದು." },
    { href: "/owner", title: "ನಿಮ್ಮ ತಿಂಗಳು ಸರಳ ಮಾತಿನಲ್ಲಿ", body: "ನೀವು ಎಷ್ಟು GST ಕಟ್ಟಿದಿರಿ, ಎಷ್ಟು ಕ್ರೆಡಿಟ್ ವಾಪಸ್ ಬರುತ್ತದೆ, ಯಾವ ಪೂರೈಕೆದಾರರು ಅದನ್ನು ತಡೆಹಿಡಿದಿದ್ದಾರೆ. ಕೇಳಲು Listen ಒತ್ತಿ." },
    { href: "/tally/approvals", title: "Tally ಎಂಟ್ರಿಗಳನ್ನು ಅನುಮೋದಿಸಿ", body: "ನಿಮ್ಮ CA ಇಲ್ಲಿ ಎಂಟ್ರಿಗಳನ್ನು ಸಿದ್ಧಪಡಿಸುತ್ತಾರೆ. Tally ಗೆ ಹೋಗುವ ಮೊದಲು ಪ್ರತಿಯೊಂದನ್ನೂ ಅನುಮೋದಿಸಿ." },
    { href: "/tally/connection", title: "Tally ಕಂಪ್ಯೂಟರ್ ಒಮ್ಮೆ ಜೋಡಿಸಿ", body: "ಪೇರಿಂಗ್ ಕೋಡ್ ರಚಿಸಿ, Tally ಇರುವ ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲಿ Kosh ಬ್ರಿಡ್ಜ್ ಚಲಾಯಿಸಿ. ನಂತರ ಅನುಮೋದಿತ ಎಂಟ್ರಿಗಳು ತಾವಾಗಿಯೇ ಪೋಸ್ಟ್ ಆಗುತ್ತವೆ." },
    { href: "/compliance/calendar", title: "ಯಾವ ದಿನಾಂಕವೂ ತಪ್ಪದಿರಲಿ", body: "ನಿಮ್ಮ ವ್ಯಾಪಾರದ GST, TDS ಮತ್ತು ಮುಂಗಡ ತೆರಿಗೆ ದಿನಾಂಕಗಳು, ತಪ್ಪಿದರೆ ತಡ ಶುಲ್ಕ." },
    { href: "/audit", title: "ಪ್ರತಿ ಹೆಜ್ಜೆಯೂ ದಾಖಲಾಗುತ್ತದೆ", body: "ಪ್ರತಿ ಎಂಟ್ರಿಯನ್ನು ಯಾರು ಸಿದ್ಧಪಡಿಸಿದರು, ಅನುಮೋದಿಸಿದರು, ಪೋಸ್ಟ್ ಮಾಡಿದರು ಎಂಬುದು ಗುಟ್ಟಾಗಿ ಬದಲಾಯಿಸಲಾಗದ ದಾಖಲೆಯಲ್ಲಿ." },
    { title: "Kosh ಅನ್ನು ಏನಾದರೂ ಕೇಳಿ", body: "ಕೆಳಗಿನ ಬಲಭಾಗದ Ask Kosh ಬಟನ್ ಬಳಸಿ ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಪ್ರಶ್ನೆ ಕೇಳಿ. ಈ ಪ್ರವಾಸವನ್ನು ಮೆನುವಿನಿಂದ ಮತ್ತೆ ನೋಡಬಹುದು." },
  ],
};

const CA_EN: TourStep[] = [
  { title: "Welcome to the CA workbench", body: "Your clients' bills arrive from WhatsApp already read. You check them, Kosh does the arithmetic, and nothing is posted or filed without the client's approval and their own OTP." },
  { href: "/clients", title: "Who needs you today", body: "Clients ranked by what needs attention: bills to check, bills not settled with GSTR-2B. Open a client to work inside their books." },
  { href: "/import", title: "Bring in data", body: "Import sales and purchase registers, or let bills come in from the client's WhatsApp." },
  { href: "/reconcile", title: "Match with GSTR-2B", body: "Upload the client's 2B file. Every bill is matched, and each difference is named: amount, date, or missing from 2B." },
  { href: "/tally", title: "Prepare Tally entries", body: "Draft vouchers here. The owner approves them, then their paired Tally PC posts them." },
  { href: "/compliance/calendar", title: "Deadlines across clients", body: "GST, TDS and advance tax dates, with late fees worked out." },
  { href: "/filing", title: "Filing, with the client in control", body: "A step-by-step filing guide. Filing needs the taxpayer's own OTP; Kosh never files by itself." },
  { href: "/audit", title: "A verifiable audit trail", body: "Every action is chained, so any change or gap shows up when you verify the chain." },
  { title: "Find anything fast", body: "Press Ctrl K to jump to any page, or use Ask Kosh at the bottom right. You can replay this tour from the menu." },
];

/** The steps for this role, in this language; a step whose page the role cannot open is left out. */
export function tourFor(role: string | undefined, lang: Lang): TourStep[] {
  const r = roleOf(role);
  const steps = r === "OWNER" ? OWNER[lang] : CA_EN;  // shortcut: CA steps are English only; translate when CAs ask for it
  return steps.filter(step => !step.href || canOpen(r, step.href));
}

export const TOUR_UI: Record<Lang, { start: string; next: string; back: string; done: string; skip: string; open: string; of: string }> = {
  en: { start: "Take the tour", next: "Next", back: "Back", done: "Finish", skip: "Skip tour", open: "Open this page", of: "of" },
  hi: { start: "टूर देखें", next: "आगे", back: "पीछे", done: "पूरा", skip: "टूर छोड़ें", open: "यह पेज खोलें", of: "में से" },
  kn: { start: "ಪ್ರವಾಸ ನೋಡಿ", next: "ಮುಂದೆ", back: "ಹಿಂದೆ", done: "ಮುಗಿಸಿ", skip: "ಪ್ರವಾಸ ಬಿಡಿ", open: "ಈ ಪುಟ ತೆರೆಯಿರಿ", of: "ರಲ್ಲಿ" },
};
