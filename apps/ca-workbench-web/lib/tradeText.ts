import type { Lang } from "./ownerText.ts";
import type { Tri } from "./schemes/types.ts";

const messages = {
  heading: ["Import and export GST calculator", "आयात और निर्यात GST कैलकुलेटर", "ಆಮದು ಮತ್ತು ರಫ್ತು GST ಲೆಕ್ಕ"],
  disclaimer: ["Indicative only. Check with your CA or customs broker. Kosh AI never files on your behalf.", "यह अनुमान है। अपने CA या कस्टम्स ब्रोकर से जाँच कराएँ। Kosh AI आपकी ओर से कुछ भी फ़ाइल नहीं करता।", "ಇದು ಅಂದಾಜು ಮಾತ್ರ. ನಿಮ್ಮ CA ಅಥವಾ ಕಸ್ಟಮ್ಸ್ ಬ್ರೋಕರ್ ಜೊತೆ ಪರಿಶೀಲಿಸಿ. Kosh AI ನಿಮ್ಮ ಪರವಾಗಿ ಯಾವುದೇ ಅರ್ಜಿ ಸಲ್ಲಿಸುವುದಿಲ್ಲ."],
  imports: ["Import", "आयात", "ಆಮದು"],
  exports: ["Export · Zero-rated under IGST Act s.16", "निर्यात · IGST अधिनियम धारा 16 के तहत शून्य दर", "ರಫ್ತು · IGST ಕಾಯ್ದೆ ಸೆಕ್ಷನ್ 16ರಡಿ ಶೂನ್ಯ ದರ"],
  av: ["Assessable value (₹) · CIF at customs exchange rate", "निर्धारण मूल्य (₹) · सीमा शुल्क विनिमय दर पर CIF", "ಮೌಲ್ಯಮಾಪನ ಮೊತ್ತ (₹) · ಕಸ್ಟಮ್ಸ್ ವಿನಿಮಯ ದರದಲ್ಲಿ CIF"],
  bcdRate: ["Basic customs duty (%)", "मूल सीमा शुल्क (%)", "ಮೂಲ ಸೀಮಾ ಸುಂಕ (%)"],
  swsRate: ["Social Welfare Surcharge (%)", "समाज कल्याण अधिभार (%)", "ಸಮಾಜ ಕಲ್ಯಾಣ ಮೇಲ್ತೆರಿಗೆ (%)"],
  other: ["Anti-dumping or safeguard duty (₹)", "एंटी-डंपिंग या सेफ़गार्ड शुल्क (₹)", "ಆಂಟಿ ಡಂಪಿಂಗ್ ಅಥವಾ ಸೇಫ್‌ಗಾರ್ಡ್ ಸುಂಕ (₹)"],
  otherHint: ["Do not enter compensation cess or other levies here: they change the SWS and IGST bases.", "क्षतिपूर्ति उपकर या अन्य शुल्क यहाँ न लिखें: इनसे SWS और IGST का आधार बदलता है।", "ಪರಿಹಾರ ಸೆಸ್ ಅಥವಾ ಇತರ ಸುಂಕಗಳನ್ನು ಇಲ್ಲಿ ನಮೂದಿಸಬೇಡಿ: ಅವು SWS ಮತ್ತು IGST ಆಧಾರವನ್ನು ಬದಲಿಸುತ್ತವೆ."],
  rate: ["IGST (%)", "IGST (%)", "IGST (%)"],
  blocked: ["Credit not allowed", "क्रेडिट की अनुमति नहीं है", "ಕ್ರೆಡಿಟ್‌ಗೆ ಅನುಮತಿ ಇಲ್ಲ"],
  bcd: ["BCD on assessable value", "निर्धारण मूल्य पर BCD", "ಮೌಲ್ಯಮಾಪನ ಮೊತ್ತದ ಮೇಲೆ BCD"],
  sws: ["SWS on BCD alone", "केवल BCD पर SWS", "BCD ಮೇಲೆ ಮಾತ್ರ SWS"],
  igst: ["IGST on value plus all duties", "मूल्य और सभी शुल्कों पर IGST", "ಮೌಲ್ಯ ಮತ್ತು ಎಲ್ಲ ಸುಂಕಗಳ ಮೇಲೆ IGST"],
  customsTotal: ["Pay at customs · duties plus IGST", "कस्टम्स में देय सभी शुल्क और IGST", "ಕಸ್ಟಮ್ಸ್‌ನಲ್ಲಿ ಪಾವತಿಸಬೇಕಾದ ಸುಂಕ ಮತ್ತು IGST"],
  credit: ["Claim only IGST with the Bill of Entry", "बिल ऑफ एंट्री से केवल IGST क्रेडिट लें", "ಬಿಲ್ ಆಫ್ ಎಂಟ್ರಿ ಮೂಲಕ IGST ಕ್ರೆಡಿಟ್ ಮಾತ್ರ ಪಡೆಯಿರಿ"],
  noCredit: ["No input credit allowed", "इनपुट क्रेडिट नहीं मिलेगा", "ಇನ್‌ಪುಟ್ ಕ್ರೆಡಿಟ್ ಸಿಗುವುದಿಲ್ಲ"],
  landedCost: ["Landed cost · value plus customs payment less credit", "कुल लागत · मूल्य और कस्टम्स भुगतान से क्रेडिट घटाकर", "ಒಟ್ಟು ವೆಚ್ಚ · ಮೌಲ್ಯ ಮತ್ತು ಕಸ್ಟಮ್ಸ್ ಪಾವತಿಯಿಂದ ಕ್ರೆಡಿಟ್ ಕಳೆದು"],
  route: ["Refund route", "रिफ़ंड का तरीका", "ಮರುಪಾವತಿ ವಿಧಾನ"],
  lut: ["LUT or bond · No IGST payment", "LUT या बॉन्ड · बिना IGST चुकाए", "LUT ಅಥವಾ ಬಾಂಡ್ · IGST ಪಾವತಿಸದೆ"],
  paid: ["Pay IGST and claim it back", "IGST चुकाकर रिफ़ंड लें", "IGST ಪಾವತಿಸಿ ಮರುಪಾವತಿ ಪಡೆಯಿರಿ"],
  zero: ["Zero-rated turnover (₹)", "शून्य दर वाला कारोबार (₹)", "ಶೂನ್ಯ ದರದ ವಹಿವಾಟು (₹)"],
  adjusted: ["Adjusted total turnover (₹)", "समायोजित कुल कारोबार (₹)", "ಹೊಂದಿಸಿದ ಒಟ್ಟು ವಹಿವಾಟು (₹)"],
  net: ["Net ITC excluding capital goods (₹)", "पूंजीगत वस्तुओं को छोड़कर शुद्ध ITC (₹)", "ಬಂಡವಾಳ ಸರಕುಗಳನ್ನು ಹೊರತುಪಡಿಸಿ ನಿವ್ವಳ ITC (₹)"],
  exportDuty: ["These goods attract export duty", "इस सामान पर निर्यात शुल्क लगता है", "ಈ ಸರಕುಗಳಿಗೆ ರಫ್ತು ಸುಂಕ ಅನ್ವಯಿಸುತ್ತದೆ"],
  noRefund: ["No GST refund is allowed on goods that attract export duty, by either route (CGST Act s.54, IGST Act s.16).", "निर्यात शुल्क वाले सामान पर किसी भी तरीके से GST रिफ़ंड नहीं मिलता (CGST अधिनियम धारा 54, IGST अधिनियम धारा 16)।", "ರಫ್ತು ಸುಂಕವಿರುವ ಸರಕುಗಳಿಗೆ ಯಾವ ವಿಧಾನದಲ್ಲೂ GST ಮರುಪಾವತಿ ಇಲ್ಲ (CGST ಕಾಯ್ದೆ ಸೆಕ್ಷನ್ 54, IGST ಕಾಯ್ದೆ ಸೆಕ್ಷನ್ 16)."],
  balance: ["Credit ledger balance, lower of period end and filing date (₹, optional)", "क्रेडिट लेजर शेष, अवधि के अंत और फ़ाइलिंग तारीख में से कम (₹, वैकल्पिक)", "ಕ್ರೆಡಿಟ್ ಲೆಡ್ಜರ್ ಬಾಕಿ, ಅವಧಿಯ ಅಂತ್ಯ ಮತ್ತು ಸಲ್ಲಿಕೆ ದಿನಾಂಕದಲ್ಲಿ ಕಡಿಮೆಯದು (₹, ಐಚ್ಛಿಕ)"],
  refund: ["Rule 89(4) · Refund of unused ITC in proportion to zero-rated turnover, up to Net ITC", "नियम 89(4) · शून्य दर वाले कारोबार के अनुपात में बचे ITC का रिफ़ंड, अधिकतम शुद्ध ITC तक", "ನಿಯಮ 89(4) · ಶೂನ್ಯ ದರದ ವಹಿವಾಟಿನ ಅನುಪಾತದಲ್ಲಿ ಉಳಿದ ITC ಮರುಪಾವತಿ, ಗರಿಷ್ಠ ನಿವ್ವಳ ITC ವರೆಗೆ"],
  value: ["Export value (₹)", "निर्यात मूल्य (₹)", "ರಫ್ತು ಮೌಲ್ಯ (₹)"],
  notified: ["Notified goods, e.g. pan masala or tobacco", "अधिसूचित सामान, जैसे पान मसाला या तंबाकू", "ಅಧಿಸೂಚಿತ ಸರಕುಗಳು, ಉದಾ. ಪಾನ್ ಮಸಾಲಾ ಅಥವಾ ತಂಬಾಕು"],
  unavailable: ["This route is unavailable for notified goods.", "अधिसूचित सामान के लिए यह तरीका उपलब्ध नहीं है।", "ಅಧಿಸೂಚಿತ ಸರಕುಗಳಿಗೆ ಈ ವಿಧಾನ ಲಭ್ಯವಿಲ್ಲ."],
  paidRefund: ["Estimated refund equals IGST paid on export value", "अनुमानित रिफ़ंड निर्यात मूल्य पर चुकाए IGST के बराबर है", "ಅಂದಾಜು ಮರುಪಾವತಿ ರಫ್ತು ಮೌಲ್ಯದ ಮೇಲೆ ಪಾವತಿಸಿದ IGSTಗೆ ಸಮ"],
  invalid: ["Use non-negative numbers without commas. Allow up to 2 decimals for ₹ and 3 for rates.", "बिना कॉमा के शून्य या अधिक लिखें। ₹ में दशमलव के बाद 2 और दर में 3 अंक तक रखें।", "ಅಲ್ಪವಿರಾಮವಿಲ್ಲದೆ ಶೂನ್ಯ ಅಥವಾ ಹೆಚ್ಚಿನ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ. ದಶಮಾಂಶದ ಬಳಿಕ ₹ಗೆ 2 ಮತ್ತು ದರಕ್ಕೆ 3 ಅಂಕಗಳವರೆಗೆ ಬಳಸಿ."],
  turnoverError: ["Adjusted turnover must be positive and at least the zero-rated turnover.", "समायोजित कारोबार शून्य से अधिक और शून्य दर वाले कारोबार से कम नहीं होना चाहिए।", "ಹೊಂದಿಸಿದ ವಹಿವಾಟು ಶೂನ್ಯಕ್ಕಿಂತ ಹೆಚ್ಚಿರಬೇಕು ಮತ್ತು ಶೂನ್ಯ ದರದ ವಹಿವಾಟಿಗಿಂತ ಕಡಿಮೆ ಇರಬಾರದು."],
  notes: ["Refunds and customs schemes", "रिफ़ंड और सीमा शुल्क योजनाएँ", "ಮರುಪಾವತಿ ಮತ್ತು ಕಸ್ಟಮ್ಸ್ ಯೋಜನೆಗಳು"],
  deadline: ["Generally, file within 2 years of the relevant date (CGST Act s.54).", "आम तौर पर संबंधित तारीख से 2 साल के भीतर रिफ़ंड का दावा करें (CGST अधिनियम धारा 54)।", "ಸಾಮಾನ್ಯವಾಗಿ ಸಂಬಂಧಿತ ದಿನಾಂಕದಿಂದ 2 ವರ್ಷಗಳೊಳಗೆ ಮರುಪಾವತಿಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ (CGST ಕಾಯ್ದೆ ಸೆಕ್ಷನ್ 54)."],
  schemes: ["Duty drawback and RoDTEP are separate customs schemes outside GST.", "ड्यूटी ड्रॉबैक और RoDTEP, GST से अलग सीमा शुल्क योजनाएँ हैं।", "ಡ್ಯೂಟಿ ಡ್ರಾಬ್ಯಾಕ್ ಮತ್ತು RoDTEP, GST ವ್ಯಾಪ್ತಿಯಿಂದ ಹೊರಗಿನ ಪ್ರತ್ಯೇಕ ಕಸ್ಟಮ್ಸ್ ಯೋಜನೆಗಳು."],
  gst: ["GST", "GST", "GST"],
  icegate: ["ICEGATE", "ICEGATE", "ICEGATE"],
  cbic: ["CBIC", "CBIC", "CBIC"],
} satisfies Record<string, Tri>;

type TradeText = Record<keyof typeof messages, string>;
function language(index: 0 | 1 | 2): TradeText {
  return Object.fromEntries(Object.entries(messages).map(([key, translations]) => [key, translations[index]])) as TradeText;
}
export const TRADE: Record<Lang, TradeText> = { en: language(0), hi: language(1), kn: language(2) };
