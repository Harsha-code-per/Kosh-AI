import type { LandLang } from "./landingText.ts";

/** Kosh AI plans. Owners never pay; a CA pays by the number of client businesses, and every plan has every feature. */
export const PLANS = [
  { id: "owner", monthly: 0, upTo: 1 },
  { id: "starter", monthly: 0, upTo: 5 },
  { id: "practice", monthly: 999, yearly: 9990, upTo: 30 },
  { id: "firm", monthly: 2499, upTo: 100, extra: 25 },
] as const;

/** The cheapest CA plan for this many clients and its monthly price in rupees. */
export function planFor(clients: number) {
  const n = Math.max(1, Math.floor(clients));
  if (n <= 5) return { id: "starter" as const, monthly: 0 };
  if (n <= 30) return { id: "practice" as const, monthly: 999 };
  return { id: "firm" as const, monthly: 2499 + Math.max(0, n - 100) * 25 };
}

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export const PRICING_TEXT: Record<LandLang, {
  nav: string; title: string; sub: string; perMonth: string; free: string; allFeatures: string;
  plans: Record<(typeof PLANS)[number]["id"], { name: string; who: string; note: string }>;
  calcLabel: string; calcResult: (plan: string, price: string, perClient: string) => string; calcFree: string; small: string;
}> = {
  en: {
    nav: "Pricing", title: "Free for owners. Priced per practice for CAs.", sub: "The business owner never pays. A CA pays by how many client businesses they serve.",
    perMonth: "a month", free: "Free", allFeatures: "Every plan has every feature: 2B matching, supplier reminders, owner approval by OTP, Tally drafts, deadlines and notices.",
    plans: {
      owner: { name: "Business owner", who: "One business", note: "Your GST status in your language, bill photos, supplier reminders, approval with your own OTP." },
      starter: { name: "CA Starter", who: "Up to 5 clients", note: "Try it on a few clients for as long as you like." },
      practice: { name: "Practice", who: "Up to 30 clients", note: `Or ${rupees(9990)} a year, two months free.` },
      firm: { name: "Firm", who: "Up to 100 clients", note: `Then ${rupees(25)} a month for each extra client.` },
    },
    calcLabel: "How many client businesses do you file for?",
    calcResult: (plan, price, perClient) => `${plan}: ${price} a month, about ${perClient} per client.`, calcFree: "Free on CA Starter.",
    small: "Prices exclude GST at 18%. Nothing is filed without the taxpayer's own OTP.",
  },
  hi: {
    nav: "कीमत", title: "मालिक के लिए मुफ़्त। CA के लिए प्रैक्टिस के हिसाब से।", sub: "व्यापार मालिक कभी पैसे नहीं देते। CA उतना देते हैं जितने ग्राहक व्यापारों का काम वे करते हैं।",
    perMonth: "हर महीने", free: "मुफ़्त", allFeatures: "हर प्लान में हर सुविधा: 2B मिलान, सप्लायर को याद दिलाना, OTP से मालिक की मंज़ूरी, Tally ड्राफ़्ट, तारीखें और नोटिस।",
    plans: {
      owner: { name: "व्यापार मालिक", who: "एक व्यापार", note: "आपकी भाषा में GST हाल, बिल की फ़ोटो, सप्लायर को याद दिलाना, अपने OTP से मंज़ूरी।" },
      starter: { name: "CA स्टार्टर", who: "5 ग्राहक तक", note: "कुछ ग्राहकों पर जितना चाहें आज़माएँ।" },
      practice: { name: "प्रैक्टिस", who: "30 ग्राहक तक", note: `या ${rupees(9990)} सालाना, दो महीने मुफ़्त।` },
      firm: { name: "फ़र्म", who: "100 ग्राहक तक", note: `उसके बाद हर अतिरिक्त ग्राहक के ${rupees(25)} महीना।` },
    },
    calcLabel: "आप कितने ग्राहक व्यापारों का रिटर्न भरते हैं?",
    calcResult: (plan, price, perClient) => `${plan}: ${price} महीना, लगभग ${perClient} प्रति ग्राहक।`, calcFree: "CA स्टार्टर पर मुफ़्त।",
    small: "कीमतों में 18% GST शामिल नहीं। करदाता के अपने OTP के बिना कुछ नहीं भरा जाता।",
  },
  kn: {
    nav: "ಬೆಲೆ", title: "ಮಾಲೀಕರಿಗೆ ಉಚಿತ. CA ಗಳಿಗೆ ಪ್ರಾಕ್ಟೀಸ್ ಪ್ರಕಾರ ಬೆಲೆ.", sub: "ವ್ಯಾಪಾರ ಮಾಲೀಕರು ಎಂದಿಗೂ ಪಾವತಿಸುವುದಿಲ್ಲ. CA ಅವರು ಎಷ್ಟು ಗ್ರಾಹಕ ವ್ಯಾಪಾರಗಳ ಕೆಲಸ ಮಾಡುತ್ತಾರೋ ಅದರಂತೆ ಪಾವತಿಸುತ್ತಾರೆ.",
    perMonth: "ತಿಂಗಳಿಗೆ", free: "ಉಚಿತ", allFeatures: "ಪ್ರತಿ ಯೋಜನೆಯಲ್ಲೂ ಎಲ್ಲ ಸೌಲಭ್ಯ: 2B ಹೊಂದಾಣಿಕೆ, ಪೂರೈಕೆದಾರರಿಗೆ ನೆನಪು, OTP ಮೂಲಕ ಮಾಲೀಕರ ಅನುಮೋದನೆ, Tally ಕರಡು, ದಿನಾಂಕಗಳು ಮತ್ತು ನೋಟಿಸ್.",
    plans: {
      owner: { name: "ವ್ಯಾಪಾರ ಮಾಲೀಕರು", who: "ಒಂದು ವ್ಯಾಪಾರ", note: "ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ GST ಸ್ಥಿತಿ, ಬಿಲ್ ಫೋಟೋ, ಪೂರೈಕೆದಾರರಿಗೆ ನೆನಪು, ನಿಮ್ಮ OTP ಯಿಂದ ಅನುಮೋದನೆ." },
      starter: { name: "CA ಸ್ಟಾರ್ಟರ್", who: "5 ಗ್ರಾಹಕರವರೆಗೆ", note: "ಕೆಲವು ಗ್ರಾಹಕರ ಮೇಲೆ ಬೇಕಾದಷ್ಟು ಕಾಲ ಪ್ರಯತ್ನಿಸಿ." },
      practice: { name: "ಪ್ರಾಕ್ಟೀಸ್", who: "30 ಗ್ರಾಹಕರವರೆಗೆ", note: `ಅಥವಾ ವರ್ಷಕ್ಕೆ ${rupees(9990)}, ಎರಡು ತಿಂಗಳು ಉಚಿತ.` },
      firm: { name: "ಫರ್ಮ್", who: "100 ಗ್ರಾಹಕರವರೆಗೆ", note: `ನಂತರ ಪ್ರತಿ ಹೆಚ್ಚುವರಿ ಗ್ರಾಹಕರಿಗೆ ತಿಂಗಳಿಗೆ ${rupees(25)}.` },
    },
    calcLabel: "ನೀವು ಎಷ್ಟು ಗ್ರಾಹಕ ವ್ಯಾಪಾರಗಳ ರಿಟರ್ನ್ ಸಲ್ಲಿಸುತ್ತೀರಿ?",
    calcResult: (plan, price, perClient) => `${plan}: ತಿಂಗಳಿಗೆ ${price}, ಪ್ರತಿ ಗ್ರಾಹಕರಿಗೆ ಸುಮಾರು ${perClient}.`, calcFree: "CA ಸ್ಟಾರ್ಟರ್‌ನಲ್ಲಿ ಉಚಿತ.",
    small: "ಬೆಲೆಗಳಲ್ಲಿ 18% GST ಸೇರಿಲ್ಲ. ತೆರಿಗೆದಾರರ ಸ್ವಂತ OTP ಇಲ್ಲದೆ ಏನನ್ನೂ ಸಲ್ಲಿಸಲಾಗುವುದಿಲ್ಲ.",
  },
};
export { rupees };
