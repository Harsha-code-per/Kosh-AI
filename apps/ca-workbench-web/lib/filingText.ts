import type { Lang } from "./ownerText.ts";
import type { Tri } from "./filing/types.ts";

const messages = {
  title: ["Filing guide", "रिटर्न भरने की गाइड", "ರಿಟರ್ನ್ ಸಲ್ಲಿಕೆ ಮಾರ್ಗದರ್ಶಿ"],
  portal: ["Portal", "पोर्टल", "ಪೋರ್ಟಲ್"],
  incometax: ["Income Tax", "आयकर", "ಆದಾಯ ತೆರಿಗೆ"],
  gst: ["GST", "जीएसटी", "ಜಿಎಸ್‌ಟಿ"],
  guide: ["Return or statement", "रिटर्न या विवरण", "ರಿಟರ್ನ್ ಅಥವಾ ವಿವರ"],
  pending: ["Being verified, check against the portal", "जाँच जारी है, पोर्टल से मिलाएँ", "ಪರಿಶೀಲನೆ ನಡೆಯುತ್ತಿದೆ, ಪೋರ್ಟಲ್ ಜೊತೆ ಹೋಲಿಸಿ"],
  official: ["Open official portal ↗", "सरकारी पोर्टल खोलें ↗", "ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ ↗"],
  ready: ["Before you start", "शुरू करने से पहले", "ಆರಂಭಿಸುವ ಮೊದಲು"],
  numbers: ["Your figures", "आपकी रकम", "ನಿಮ್ಮ ಲೆಕ್ಕ"],
  note: ["Enter rupees without commas. Leave unknowns blank. Enter 0 for a known zero.", "रुपये बिना कॉमा लिखें। पता न हो तो खाली छोड़ें। शून्य हो तो 0 लिखें।", "ಅಲ್ಪವಿರಾಮವಿಲ್ಲದೆ ರೂಪಾಯಿ ಬರೆಯಿರಿ. ತಿಳಿಯದಿದ್ದರೆ ಖಾಲಿ ಬಿಡಿ. ಶೂನ್ಯವಿದ್ದರೆ 0 ಬರೆಯಿರಿ."],
  scheme: ["Choose your income sources. For 44AD fill both sales boxes.", "आय के स्रोत चुनें। 44AD में बिक्री के दोनों खाने भरें।", "ಆದಾಯದ ಮೂಲ ಆರಿಸಿ. 44ADಗೆ ಎರಡೂ ಮಾರಾಟ ಮೊತ್ತ ತುಂಬಿ."],
  both: ["Both", "दोनों", "ಎರಡೂ"],
  invalid: ["Use a non-negative number with up to two decimals. Rates cannot exceed 100%.", "शून्य या उससे बड़ी रकम लिखें, दशमलव के बाद दो अंक तक। दर 100% तक रखें।", "ಶೂನ್ಯ ಅಥವಾ ಹೆಚ್ಚಿನ ಸಂಖ್ಯೆ ಬರೆಯಿರಿ, ದಶಮಾಂಶದ ನಂತರ ಎರಡು ಅಂಕಿವರೆಗೆ. ದರ 100% ಮೀರಬಾರದು."],
  turnoverDigitalPaise: ["44AD · Qualifying digital sales", "44AD · योग्य डिजिटल बिक्री", "44AD · ಅರ್ಹ ಡಿಜಿಟಲ್ ಮಾರಾಟ"],
  turnoverCashPaise: ["44AD · Cash sales", "44AD · नकद बिक्री", "44AD · ನಗದು ಮಾರಾಟ"],
  professionReceiptsPaise: ["44ADA · Gross fees", "44ADA · कुल फीस", "44ADA · ಒಟ್ಟು ಶುಲ್ಕ"],
  bankInterestPaise: ["Bank interest before TDS", "TDS से पहले बैंक ब्याज", "TDS ಮೊದಲು ಬ್ಯಾಂಕ್ ಬಡ್ಡಿ"],
  otherIncomePaise: ["Other income excluding bank interest", "बैंक ब्याज छोड़कर बाकी आय", "ಬ್ಯಾಂಕ್ ಬಡ್ಡಿ ಹೊರತಾದ ಇತರ ಆದಾಯ"],
  taxableOutwardPaise: ["3.1(a) · Sales excluding GST", "3.1(a) · GST के बिना बिक्री", "3.1(a) · GST ಇಲ್ಲದ ಮಾರಾಟ"],
  output: ["3.1(a) output", "3.1(a) बिक्री पर GST", "3.1(a) ಮಾರಾಟದ ಮೇಲಿನ GST"],
  itc: ["Net eligible ITC", "शुद्ध योग्य ITC", "ನಿವ್ವಳ ಅರ್ಹ ITC"],
  compositionTurnoverPaise: ["Applicable turnover", "लागू कारोबार", "ಅನ್ವಯಿಸುವ ವಹಿವಾಟು"],
  compositionRatePercent: ["Combined rate (%)", "कुल दर (%)", "ಒಟ್ಟು ದರ (%)"],
  quarter: ["Quarter", "तिमाही", "ತ್ರೈಮಾಸಿಕ"],
  year: ["Full year", "पूरा साल", "ಪೂರ್ಣ ವರ್ಷ"],
  steps: ["On the portal", "पोर्टल पर", "ಪೋರ್ಟಲ್‌ನಲ್ಲಿ"],
  avoid: ["Watch out", "ध्यान दें", "ಗಮನಿಸಿ"],
  copy: ["Copy", "कॉपी करें", "ನಕಲಿಸಿ"],
  copied: ["Copied", "कॉपी हो गया", "ನಕಲಾಗಿದೆ"],
  manual: ["Select the number and copy manually.", "रकम चुनकर खुद कॉपी करें।", "ಮೊತ್ತ ಆರಿಸಿ ನೀವೇ ನಕಲಿಸಿ."],
  videos: ["Videos", "वीडियो", "ವೀಡಿಯೊಗಳು"],
  disclaimer: ["Kosh AI never logs in or files on any portal. Check every value and submit the return yourself. Ask a CA about cases outside this guide, including capital gains, foreign assets and audits.",
    "Kosh AI किसी पोर्टल पर लॉगिन या रिटर्न जमा नहीं करता। हर रकम जाँचें और खुद जमा करें। पूँजीगत लाभ (कैपिटल गेन्स), विदेशी संपत्ति, ऑडिट या गाइड से बाहर के मामलों में CA से पूछें।",
    "Kosh AI ಯಾವುದೇ ಪೋರ್ಟಲ್‌ಗೆ ಲಾಗಿನ್ ಮಾಡುವುದಿಲ್ಲ, ರಿಟರ್ನ್ ಸಲ್ಲಿಸುವುದಿಲ್ಲ. ಪ್ರತಿ ಮೊತ್ತ ಪರಿಶೀಲಿಸಿ ನೀವೇ ಸಲ್ಲಿಸಿ. ಬಂಡವಾಳ ಲಾಭ, ವಿದೇಶಿ ಆಸ್ತಿ, ಆಡಿಟ್ ಅಥವಾ ಇಲ್ಲಿ ಇಲ್ಲದ ವಿಷಯಗಳಿಗೆ CA ಸಲಹೆ ಪಡೆಯಿರಿ."],
} satisfies Record<string, Tri>;

export type FilingText = Record<keyof typeof messages, string>;
function language(index: 0 | 1 | 2): FilingText {
  return Object.fromEntries(Object.entries(messages).map(([key, translations]) => [key, translations[index]])) as FilingText;
}
export const FILING: Record<Lang, FilingText> = { en: language(0), hi: language(1), kn: language(2) };
