import type { Lang } from "./ownerText.ts";

const messages = {
  title: ["Loan readiness", "ऋण की तैयारी", "ಸಾಲಕ್ಕೆ ಸಿದ್ಧತೆ"],
  inputs: ["Business details", "कारोबार का विवरण", "ವ್ಯವಹಾರದ ವಿವರಗಳು"],
  score: ["Readiness score", "तैयारी का स्कोर", "ಸಿದ್ಧತೆಯ ಅಂಕ"],
  ready: ["Ready", "तैयार", "ಸಿದ್ಧವಾಗಿದೆ"],
  almost: ["Almost ready", "लगभग तैयार", "ಬಹುತೇಕ ಸಿದ್ಧವಾಗಿದೆ"],
  notYet: ["Needs work", "सुधार की ज़रूरत", "ಸುಧಾರಣೆ ಬೇಕಿದೆ"],
  fixes: ["What to improve", "क्या सुधारें", "ಏನನ್ನು ಸುಧಾರಿಸಬೇಕು"],
  noFixes: ["All factors have full points.", "सभी मानकों पर पूरे अंक मिले हैं।", "ಎಲ್ಲ ಅಂಶಗಳಿಗೂ ಪೂರ್ಣ ಅಂಕಗಳು ಸಿಕ್ಕಿವೆ."],
  points: ["points", "अंक", "ಅಂಕಗಳು"],
  caveat: ["This score is indicative. Kosh AI does not arrange loans.", "यह स्कोर सांकेतिक है। Kosh AI ऋण की व्यवस्था नहीं करता।", "ಈ ಅಂಕ ಸೂಚಕ ಮಾತ್ರ. Kosh AI ಸಾಲದ ವ್ಯವಸ್ಥೆ ಮಾಡುವುದಿಲ್ಲ."],
  yearsInBusiness: ["Years in business", "कारोबार के वर्ष", "ವ್ಯವಹಾರ ನಡೆಸಿದ ವರ್ಷಗಳು"],
  annualTurnoverPaise: ["Annual turnover (₹, context only)", "सालाना कारोबार (₹, केवल जानकारी के लिए)", "ವಾರ್ಷಿಕ ವಹಿವಾಟು (₹, ಮಾಹಿತಿಗಾಗಿ ಮಾತ್ರ)"],
  invalidTurnover: ["Enter a non-negative amount with up to two decimal places.", "शून्य या उससे अधिक की राशि दर्ज करें, अधिकतम दो दशमलव अंकों के साथ।", "ಸೊನ್ನೆ ಅಥವಾ ಅದಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಮೊತ್ತವನ್ನು ಗರಿಷ್ಠ ಎರಡು ದಶಮಾಂಶ ಸ್ಥಾನಗಳೊಂದಿಗೆ ನಮೂದಿಸಿ."],
  gstRegistered: ["Registered for GST", "GST पंजीकरण है", "GST ನೋಂದಣಿ ಇದೆ"],
  udyamRegistered: ["Registered with Udyam", "उद्यम पंजीकरण है", "ಉದ್ಯಮ್ ನೋಂದಣಿ ಇದೆ"],
  gstOnTimeMonths: ["Months with on-time GST filing (last 12)", "समय पर GST रिटर्न वाले महीने (पिछले 12 में)", "ಸಮಯಕ್ಕೆ GST ರಿಟರ್ನ್ ಸಲ್ಲಿಸಿದ ತಿಂಗಳುಗಳು (ಕಳೆದ 12ರಲ್ಲಿ)"],
  booksUpToDateMonths: ["Months with up-to-date books (last 12)", "अद्यतन खातों वाले महीने (पिछले 12 में)", "ಲೆಕ್ಕಪುಸ್ತಕಗಳು ನವೀಕೃತವಾಗಿರುವ ತಿಂಗಳುಗಳು (ಕಳೆದ 12ರಲ್ಲಿ)"],
  bankStatementMonths: ["Months of bank statements available", "बैंक स्टेटमेंट कितने महीनों के उपलब्ध हैं", "ಬ್ಯಾಂಕ್ ಖಾತೆ ವಿವರಗಳು ಲಭ್ಯವಿರುವ ತಿಂಗಳುಗಳು"],
  digitalReceiptPct: ["Sales received via UPI or bank (%)", "UPI या बैंक के ज़रिए मिली बिक्री राशि (%)", "UPI ಅಥವಾ ಬ್ಯಾಂಕ್ ಮೂಲಕ ಸ್ವೀಕರಿಸಿದ ಮಾರಾಟದ ಪಾಲು (%)"],
  shortfallWeeks: ["Weeks with negative cash (13-week forecast)", "नकदी ऋणात्मक रहने वाले सप्ताह (13 सप्ताह के पूर्वानुमान में)", "ನಗದು ಶಿಲ್ಕು ಸೊನ್ನೆಗಿಂತ ಕಡಿಮೆ ಇರುವ ವಾರಗಳು (13 ವಾರಗಳ ಮುನ್ಸೂಚನೆಯಲ್ಲಿ)"],
  overdueMsmeBills: ["MSME supplier bills past the 45-day limit (Income Tax Act, s. 43B(h))", "45 दिन की सीमा पार कर चुके MSME आपूर्तिकर्ता बिल (आयकर अधिनियम, धारा 43B(h))", "45 ದಿನಗಳ ಮಿತಿ ಮೀರಿದ MSME ಪೂರೈಕೆದಾರರ ಬಿಲ್‌ಗಳು (ಆದಾಯ ತೆರಿಗೆ ಕಾಯ್ದೆ, ಸೆಕ್ಷನ್ 43B(h))"],
  itrFiledYears: ["Years with income tax returns filed (last 3)", "आयकर रिटर्न दाखिल किए गए वर्ष (पिछले 3 में)", "ಆದಾಯ ತೆರಿಗೆ ರಿಟರ್ನ್ ಸಲ್ಲಿಸಿದ ವರ್ಷಗಳು (ಕಳೆದ 3ರಲ್ಲಿ)"],
  repaymentHistory: ["Repayment history", "ऋण चुकौती का रिकॉर्ड", "ಸಾಲ ಮರುಪಾವತಿಯ ದಾಖಲೆ"],
  yes: ["Yes", "हाँ", "ಹೌದು"],
  no: ["No", "नहीं", "ಇಲ್ಲ"],
  none: ["No history", "कोई रिकॉर्ड नहीं", "ದಾಖಲೆ ಇಲ್ಲ"],
  on_time: ["On time", "समय पर", "ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿ"],
  late: ["Late payments", "देर से भुगतान", "ತಡವಾದ ಪಾವತಿಗಳು"],
  books: ["Records and books", "रिकॉर्ड और खाते", "ದಾಖಲೆಗಳು ಮತ್ತು ಲೆಕ್ಕಪುಸ್ತಕಗಳು"],
  gst: ["GST filing regularity", "GST रिटर्न की नियमितता", "GST ರಿಟರ್ನ್ ಸಲ್ಲಿಕೆಯ ನಿಯಮಿತತೆ"],
  bankVisibility: ["Bank-visible cash flow", "बैंक रिकॉर्ड में दिखने वाला नकदी प्रवाह", "ಬ್ಯಾಂಕ್ ದಾಖಲೆಯಲ್ಲಿ ಕಾಣುವ ನಗದು ಹರಿವು"],
  cashStability: ["Cash-flow stability", "नकदी प्रवाह की स्थिरता", "ನಗದು ಹರಿವಿನ ಸ್ಥಿರತೆ"],
  incomeTax: ["Income tax history", "आयकर का रिकॉर्ड", "ಆದಾಯ ತೆರಿಗೆ ದಾಖಲೆ"],
  hygiene: ["Tax and MSME compliance", "कर और MSME अनुपालन", "ತೆರಿಗೆ ಮತ್ತು MSME ಅನುಸರಣೆ"],
  trackRecord: ["Business track record", "कारोबार का रिकॉर्ड", "ವ್ಯವಹಾರದ ದಾಖಲೆ"],
  repayment: ["Repayment record", "चुकौती का रिकॉर्ड", "ಮರುಪಾವತಿಯ ದಾಖಲೆ"],
  fix_books: ["Bring your books up to date for the last 12 months.", "पिछले 12 महीनों के खाते अद्यतन करें।", "ಕಳೆದ 12 ತಿಂಗಳ ಲೆಕ್ಕಪುಸ್ತಕಗಳನ್ನು ನವೀಕರಿಸಿ."],
  fix_gst: ["File any pending GST returns and meet upcoming filing deadlines.", "लंबित GST रिटर्न दाखिल करें और आगे के रिटर्न समय पर दाखिल करें।", "ಬಾಕಿ GST ರಿಟರ್ನ್‌ಗಳನ್ನು ಸಲ್ಲಿಸಿ ಮತ್ತು ಮುಂದಿನ ರಿಟರ್ನ್‌ಗಳನ್ನು ಗಡುವಿನೊಳಗೆ ಸಲ್ಲಿಸಿ."],
  fix_gstRegistration: ["Check whether GST registration applies to your business and file on time if required.", "जाँचें कि आपके कारोबार पर GST पंजीकरण लागू है या नहीं और ज़रूरत होने पर रिटर्न समय पर दाखिल करें।", "ನಿಮ್ಮ ವ್ಯವಹಾರಕ್ಕೆ GST ನೋಂದಣಿ ಅನ್ವಯಿಸುತ್ತದೆಯೇ ಎಂದು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಅಗತ್ಯವಿದ್ದರೆ ಸಮಯಕ್ಕೆ ರಿಟರ್ನ್ ಸಲ್ಲಿಸಿ."],
  fix_bankVisibility: ["Keep 12 months of bank statements and collect more sales through UPI or bank transfers.", "12 महीनों के बैंक स्टेटमेंट रखें और बिक्री की ज़्यादा राशि UPI या बैंक ट्रांसफर से लें।", "12 ತಿಂಗಳ ಬ್ಯಾಂಕ್ ಖಾತೆ ವಿವರಗಳನ್ನು ಇಟ್ಟುಕೊಳ್ಳಿ ಮತ್ತು ಹೆಚ್ಚು ಮಾರಾಟದ ಮೊತ್ತವನ್ನು UPI ಅಥವಾ ಬ್ಯಾಂಕ್ ವರ್ಗಾವಣೆಯ ಮೂಲಕ ಸ್ವೀಕರಿಸಿ."],
  fix_cashStability: ["Follow up on customer payments and budget for weeks with a cash shortfall.", "ग्राहकों से बकाया भुगतान माँगें और नकदी की कमी वाले हफ़्तों के लिए बजट बनाएँ।", "ಗ್ರಾಹಕರ ಬಾಕಿ ಪಾವತಿಗಳನ್ನು ನೆನಪಿಸಿ ಮತ್ತು ನಗದು ಕೊರತೆಯ ವಾರಗಳಿಗೆ ಬಜೆಟ್ ರೂಪಿಸಿ."],
  fix_incomeTax: ["Gather the last three years of income tax returns and check which outstanding returns you can file.", "पिछले तीन वर्षों के आयकर रिटर्न जुटाएँ और जाँचें कि कौन से बकाया रिटर्न दाखिल कर सकते हैं।", "ಕಳೆದ ಮೂರು ವರ್ಷಗಳ ಆದಾಯ ತೆರಿಗೆ ರಿಟರ್ನ್‌ಗಳನ್ನು ಸಂಗ್ರಹಿಸಿ ಮತ್ತು ಯಾವ ಬಾಕಿ ರಿಟರ್ನ್‌ಗಳನ್ನು ಸಲ್ಲಿಸಬಹುದು ಎಂದು ಪರಿಶೀಲಿಸಿ."],
  fix_hygiene: ["Clear overdue MSME supplier bills and check which Udyam and GST registrations apply to your business.", "MSME आपूर्तिकर्ताओं के बकाया बिल चुकाएँ और जाँचें कि आपके कारोबार के लिए कौन से उद्यम और GST पंजीकरण लागू हैं।", "MSME ಪೂರೈಕೆದಾರರ ಗಡುವು ಮೀರಿದ ಬಿಲ್‌ಗಳನ್ನು ಪಾವತಿಸಿ ಮತ್ತು ನಿಮ್ಮ ವ್ಯವಹಾರಕ್ಕೆ ಅನ್ವಯಿಸುವ ಉದ್ಯಮ್ ಹಾಗೂ GST ನೋಂದಣಿಗಳನ್ನು ಪರಿಶೀಲಿಸಿ."],
  fix_trackRecord: ["Keep dated business records as you build five years of operating history.", "कारोबार के पाँच साल पूरे होने तक तारीख़ वाले रिकॉर्ड सँभालें।", "ಐದು ವರ್ಷಗಳ ವ್ಯವಹಾರ ಅನುಭವವನ್ನು ಗಳಿಸುವಾಗ ದಿನಾಂಕವಿರುವ ವ್ಯವಹಾರ ದಾಖಲೆಗಳನ್ನು ಇಟ್ಟುಕೊಳ್ಳಿ."],
  fix_repayment: ["Pay any existing credit dues on time and keep proof of each payment.", "मौजूदा ऋण की बकाया किस्तें समय पर चुकाएँ और हर भुगतान का प्रमाण रखें।", "ಈಗಿರುವ ಸಾಲದ ಬಾಕಿಯನ್ನು ಸಮಯಕ್ಕೆ ಪಾವತಿಸಿ ಮತ್ತು ಪ್ರತಿ ಪಾವತಿಯ ಪುರಾವೆಯನ್ನು ಇಟ್ಟುಕೊಳ್ಳಿ."],
} satisfies Record<string, [string, string, string]>;

type LoanText = Record<keyof typeof messages, string>;
function language(index: 0 | 1 | 2): LoanText {
  return Object.fromEntries(Object.entries(messages).map(([key, translations]) => [key, translations[index]])) as LoanText;
}

export const LOAN: Record<Lang, LoanText> = { en: language(0), hi: language(1), kn: language(2) };
