import type { Rule, Scheme } from "./types.ts";

const loan: Rule = {
  field: "needsLoan", op: "truthy",
  label: ["The business needs a loan", "व्यवसाय को ऋण चाहिए", "ಉದ್ಯಮಕ್ಕೆ ಸಾಲ ಬೇಕಿದೆ"],
};
const adult: Rule = {
  field: "ownerAge", op: "gte", value: 18,
  label: ["The owner is at least 18", "मालिक की उम्र कम से कम 18 वर्ष है", "ಮಾಲೀಕರ ವಯಸ್ಸು ಕನಿಷ್ಠ 18 ವರ್ಷ"],
};
const udyam: Rule = {
  field: "udyamRegistered", op: "truthy",
  label: ["The business has Udyam registration", "व्यवसाय का उद्यम पंजीकरण है", "ಉದ್ಯಮವು ಉದ್ಯಮ್ ನೋಂದಣಿ ಹೊಂದಿದೆ"],
};
const taxEntity: Rule = {
  field: "entity", op: "in", value: ["individual", "proprietorship", "partnership"],
  label: ["Individual, sole proprietor or partnership excluding LLP", "व्यक्ति, एकल स्वामी या साझेदारी फर्म (एलएलपी छोड़कर)", "ವ್ಯಕ್ತಿ, ಏಕಮಾಲೀಕ ಅಥವಾ ಪಾಲುದಾರಿಕೆ ಸಂಸ್ಥೆ (ಎಲ್‌ಎಲ್‌ಪಿ ಹೊರತುಪಡಿಸಿ)"],
};

// Sourced 15 Dec 2026: CGTMSE covers micro and small enterprises in manufacturing or services, excluding agriculture
// (cgtmse.in/Home/VS/95); the small-enterprise turnover ceiling is ₹100 crore from 1 Apr 2025 (udyamregistration.gov.in).
const notAgri: Rule = {
  field: "sector", op: "in", value: ["manufacturing", "services", "trading", "artisan", "street_vending"],
  label: ["The activity is not agriculture", "काम खेती-बाड़ी का नहीं है", "ಚಟುವಟಿಕೆ ಕೃಷಿಯದ್ದಲ್ಲ"],
};
const microOrSmall: Rule = {
  field: "annualTurnoverPaise", op: "lte", value: 100_00_00_000n * 100n,
  label: ["Turnover is within ₹100 crore (micro or small enterprise)", "कारोबार ₹100 करोड़ तक है (सूक्ष्म या लघु उद्यम)", "ವಹಿವಾಟು ₹100 ಕೋಟಿಯೊಳಗಿದೆ (ಸೂಕ್ಷ್ಮ ಅಥವಾ ಸಣ್ಣ ಉದ್ಯಮ)"],
};
// MUDRA is for micro enterprises. The Udyam micro ceiling from 1 Apr 2025 is ₹10 crore turnover;
// investment is not collected in the profile, so this is a turnover proxy (mudra.org.in was unreachable on 15 Dec 2026).
const micro: Rule = {
  field: "annualTurnoverPaise", op: "lte", value: 10_00_00_000n * 100n,
  label: ["Turnover is within ₹10 crore (micro enterprise)", "कारोबार ₹10 करोड़ तक है (सूक्ष्म उद्यम)", "ವಹಿವಾಟು ₹10 ಕೋಟಿಯೊಳಗಿದೆ (ಸೂಕ್ಷ್ಮ ಉದ್ಯಮ)"],
};
const gstRegistered: Rule = {
  field: "gstScheme", op: "in", value: ["regular", "composition"],
  label: ["The business is registered for GST", "कारोबार GST में पंजीकृत है", "ವ್ಯವಹಾರ GST ನೋಂದಣಿ ಹೊಂದಿದೆ"],
};
// standupmitra.in: loans only for a greenfield (first-time) enterprise. PMEGP guidelines (kvic.gov.in): existing units are not eligible.
const greenfield: Rule = {
  field: "yearsInBusiness", op: "lte", value: 0,
  label: ["This is a new (first-time) enterprise", "यह नया (पहली बार का) उद्यम है", "ಇದು ಹೊಸ (ಮೊದಲ ಬಾರಿಯ) ಉದ್ಯಮ"],
};
// incometax.gov.in ITR-4 FAQ: 44ADA is for the professions in section 44AA(1); 44AD excludes them.
const profession: Rule = {
  field: "specifiedProfession", op: "truthy",
  label: ["The work is a listed profession", "काम सूची वाला पेशा है", "ಕೆಲಸವು ಪಟ್ಟಿಯಲ್ಲಿರುವ ವೃತ್ತಿಯಾಗಿದೆ"],
};
const notProfession: Rule = {
  field: "specifiedProfession", op: "eq", value: false,
  label: ["The work is a business, not a listed profession", "काम व्यवसाय है, सूची वाला पेशा नहीं", "ಕೆಲಸವು ಉದ್ಯಮ, ಪಟ್ಟಿಯಲ್ಲಿರುವ ವೃತ್ತಿಯಲ್ಲ"],
};

export const CATALOG: Scheme[] = [
  {
    id: "udyam",
    name: ["Udyam registration", "उद्यम पंजीकरण", "ಉದ್ಯಮ್ ನೋಂದಣಿ"],
    kind: "registration",
    summary: ["Register an eligible micro, small or medium enterprise.", "पात्र सूक्ष्म, लघु या मध्यम उद्यम का पंजीकरण करें।", "ಅರ್ಹ ಸೂಕ್ಷ್ಮ, ಸಣ್ಣ ಅಥವಾ ಮಧ್ಯಮ ಉದ್ಯಮವನ್ನು ನೋಂದಾಯಿಸಿ."],
    rules: [{ field: "udyamRegistered", op: "eq", value: false, label: ["No existing Udyam registration", "अभी उद्यम पंजीकरण नहीं है", "ಇನ್ನೂ ಉದ್ಯಮ್ ನೋಂದಣಿ ಇಲ್ಲ"] }],
    portalUrl: "https://udyamregistration.gov.in/",
    videos: [{ title: "Udyam Registration Portal for MSMEs (SIDBI)", url: "https://www.youtube.com/watch?v=xohFiOsREqw", lang: "en" }],
    steps: [
      ["Check investment and turnover criteria.", "निवेश और कारोबार की सीमाएँ जाँचें।", "ಹೂಡಿಕೆ ಮತ್ತು ವಹಿವಾಟಿನ ಮಿತಿಗಳನ್ನು ಪರಿಶೀಲಿಸಿ."],
      ["Choose new registration and verify with Aadhaar OTP. PAN and GST details are fetched automatically, and registration is free.", "नया पंजीकरण चुनकर आधार OTP से सत्यापित करें। PAN और GST का विवरण अपने आप आता है और पंजीकरण निःशुल्क है।", "ಹೊಸ ನೋಂದಣಿ ಆಯ್ಕೆ ಮಾಡಿ ಆಧಾರ್ OTP ಮೂಲಕ ದೃಢೀಕರಿಸಿ. PAN ಮತ್ತು GST ವಿವರ ತಾನಾಗಿ ಬರುತ್ತದೆ, ನೋಂದಣಿ ಉಚಿತ."],
      ["Review business details, submit and save the reference.", "व्यवसाय का विवरण जाँचें, जमा करें और संदर्भ संख्या रखें।", "ಉದ್ಯಮದ ವಿವರ ಪರಿಶೀಲಿಸಿ ಸಲ್ಲಿಸಿ ಮತ್ತು ಉಲ್ಲೇಖ ಸಂಖ್ಯೆ ಉಳಿಸಿ."],
    ],
    verified: false,
    lastVerified: null,
    sourceNote: "AI-checked against udyamregistration.gov.in on 2026-12-15; human confirmation pending. Limits from 1 Apr 2025: micro up to ₹2.5 cr investment and ₹10 cr turnover, small ₹25 cr and ₹100 cr, medium ₹125 cr and ₹500 cr. Free, Aadhaar based. Old EM-II/UAM holders must re-register. Video date unknown.",
  },
  {
    id: "mudra",
    name: ["PM Mudra Yojana", "प्रधानमंत्री मुद्रा योजना", "ಪ್ರಧಾನಮಂತ್ರಿ ಮುದ್ರಾ ಯೋಜನೆ"],
    kind: "loan",
    summary: ["Explore credit for a micro business through a participating lender.", "भागीदार ऋणदाता से सूक्ष्म व्यवसाय के लिए ऋण की जानकारी लें।", "ಭಾಗವಹಿಸುವ ಸಾಲದಾತರಿಂದ ಸೂಕ್ಷ್ಮ ಉದ್ಯಮಕ್ಕೆ ಸಾಲದ ಮಾಹಿತಿ ಪಡೆಯಿರಿ."],
    rules: [loan, notAgri, micro],
    portalUrl: "https://www.mudra.org.in/",
    videos: [{ title: "How to fill the online application form on Udyamimitra (SIDBI)", url: "https://www.youtube.com/watch?v=WJaoyRL5_rA", lang: "en" }],
    steps: [
      ["Check whether your activity is covered.", "देखें कि आपका काम योजना में शामिल है या नहीं।", "ನಿಮ್ಮ ಚಟುವಟಿಕೆ ಒಳಪಡುತ್ತದೆಯೇ ನೋಡಿ."],
      ["Prepare a cost estimate and business records.", "लागत का अनुमान और व्यवसाय के दस्तावेज़ तैयार करें।", "ವೆಚ್ಚದ ಅಂದಾಜು ಮತ್ತು ಉದ್ಯಮದ ದಾಖಲೆ ಸಿದ್ಧಪಡಿಸಿ."],
      ["Ask a lender about current limits and apply.", "ऋणदाता से मौजूदा सीमाएँ पूछकर आवेदन करें।", "ಸಾಲದಾತರಿಂದ ಸದ್ಯದ ಮಿತಿ ತಿಳಿದು ಅರ್ಜಿ ಸಲ್ಲಿಸಿ."],
    ],
    verified: false,
    lastVerified: null,
    sourceNote: "mudra.org.in and the Udyamimitra apply page could not be opened on 2026-12-15, so everything here is unconfirmed. Reported bands (snippets only): Shishu to ₹50,000, Kishore to ₹5 lakh, Tarun to ₹10 lakh, Tarun Plus to ₹20 lakh for earlier Tarun repayers. Covers non-farm income activity. Our filter tests a loan need, non-farm activity and turnover within ₹10 crore as a micro-enterprise proxy; investment is not in the profile. SIDBI's Udyamimitra is the online route.",
  },
  {
    id: "cgtmse",
    name: ["CGTMSE credit guarantee", "सीजीटीएमएसई ऋण गारंटी", "ಸಿಜಿಟಿಎಂಎಸ್‌ಇ ಸಾಲ ಖಾತರಿ"],
    kind: "loan",
    summary: ["A lender may seek guarantee cover for eligible micro or small enterprise credit.", "ऋणदाता पात्र सूक्ष्म या लघु उद्यम के ऋण पर गारंटी माँग सकता है।", "ಅರ್ಹ ಸೂಕ್ಷ್ಮ ಅಥವಾ ಸಣ್ಣ ಉದ್ಯಮದ ಸಾಲಕ್ಕೆ ಸಾಲದಾತರು ಖಾತರಿ ಕೋರಬಹುದು."],
    rules: [loan, udyam, notAgri, microOrSmall],
    portalUrl: "https://www.cgtmse.in/",
    videos: [],
    steps: [
      ["Find a member lender.", "सदस्य ऋणदाता खोजें।", "ಸದಸ್ಯ ಸಾಲದಾತರನ್ನು ಹುಡುಕಿ."],
      ["Discuss collateral, fees and guarantee cover.", "जमानत, शुल्क और गारंटी पर चर्चा करें।", "ಭದ್ರತೆ, ಶುಲ್ಕ ಮತ್ತು ಖಾತರಿ ಕುರಿತು ಚರ್ಚಿಸಿ."],
      ["Submit the credit proposal to the lender.", "ऋण प्रस्ताव ऋणदाता को दें।", "ಸಾಲದ ಪ್ರಸ್ತಾವವನ್ನು ಸಾಲದಾತರಿಗೆ ಸಲ್ಲಿಸಿ."],
    ],
    verified: false,
    lastVerified: null,
    sourceNote: "AI-checked against cgtmse.in on 2026-12-15; human confirmation pending. Udyam number is mandatory. Only micro and small enterprises qualify (size not in our profile). Excludes agriculture, SHGs and restructured or SMA2 accounts. Cover is for collateral-free credit, reported cap ₹10 cr for banks from 1 Apr 2025 (snippet). The borrower does not apply on the portal. The lender does. No official or Kannada video found.",
  },
  {
    id: "pmegp",
    name: ["PM Employment Generation Programme", "प्रधानमंत्री रोजगार सृजन कार्यक्रम", "ಪ್ರಧಾನಮಂತ್ರಿ ಉದ್ಯೋಗ ಸೃಜನ ಕಾರ್ಯಕ್ರಮ"],
    kind: "subsidy",
    summary: ["Check bank-linked subsidy support for a new micro enterprise.", "नए सूक्ष्म उद्यम के लिए बैंक ऋण से जुड़ी सब्सिडी जाँचें।", "ಹೊಸ ಸೂಕ್ಷ್ಮ ಉದ್ಯಮಕ್ಕೆ ಬ್ಯಾಂಕ್ ಸಾಲದೊಂದಿಗೆ ಸಿಗಬಹುದಾದ ಸಹಾಯಧನ ಪರಿಶೀಲಿಸಿ."],
    rules: [adult, loan, greenfield],
    portalUrl: "https://pmegp.msme.gov.in/",
    videos: [
      { title: "PMEGP ePortal online application tutorial (KHADI INDIA)", url: "https://www.youtube.com/watch?v=7ngtHGNQvcM", lang: "en" },
      { title: "PMEGP ePortal online application tutorial in Hindi (KHADI INDIA)", url: "https://www.youtube.com/watch?v=4j8dsv43qg8", lang: "hi" },
    ],
    steps: [
      ["Find PMEGP and review excluded activities.", "पीएमईजीपी में वर्जित गतिविधियाँ देखें।", "ಪಿಎಂಇಜಿಪಿಯಲ್ಲಿ ಹೊರಗಿಟ್ಟ ಚಟುವಟಿಕೆಗಳನ್ನು ನೋಡಿ."],
      ["Prepare a project report and funding plan.", "परियोजना रिपोर्ट और वित्त योजना बनाएँ।", "ಯೋಜನಾ ವರದಿ ಮತ್ತು ಹಣಕಾಸು ಯೋಜನೆ ಸಿದ್ಧಪಡಿಸಿ."],
      ["Submit the application and track bank review.", "आवेदन जमा कर बैंक की समीक्षा पर नज़र रखें।", "ಅರ್ಜಿ ಸಲ್ಲಿಸಿ ಬ್ಯಾಂಕಿನ ಪರಿಶೀಲನೆಯ ಸ್ಥಿತಿ ನೋಡಿ."],
    ],
    verified: false,
    lastVerified: null,
    sourceNote: "AI-checked against pmegp.msme.gov.in on 2026-12-15; human confirmation pending. Old portal link kviconline.gov.in did not resolve and was replaced. Only NEW projects qualify (KVIC guidelines, searched 2026-12-16); a second upgrade loan exists for units already financed under PMEGP, REGP or MUDRA and is not modelled. Sources say applicant is 'above 18', so the age boundary may be 19. Caps ₹50 lakh manufacturing and ₹20 lakh service, subsidy 15 to 35 percent, VIII pass above ₹10 lakh or ₹5 lakh projects, one person per family, Udyam and Aadhaar needed. Approval ran to FY 2025-26 and continuation could not be confirmed. The tutorial videos may predate the new portal.",
  },
  {
    id: "stand-up-india",
    name: ["Stand-Up India", "स्टैंड-अप इंडिया", "ಸ್ಟ್ಯಾಂಡ್ ಅಪ್ ಇಂಡಿಯಾ"],
    kind: "loan",
    summary: ["Check availability for a new venture led by a woman or an SC/ST entrepreneur. Loans range from ₹10 lakh to ₹1 crore.", "महिला या अनुसूचित जाति या जनजाति के उद्यमी के नए उद्यम के लिए उपलब्धता जाँचें। ऋण ₹10 लाख से ₹1 करोड़ तक।", "ಮಹಿಳೆ ಅಥವಾ ಪರಿಶಿಷ್ಟ ಜಾತಿ ಅಥವಾ ಪಂಗಡದ ಉದ್ಯಮಿಯ ಹೊಸ ಉದ್ಯಮಕ್ಕೆ ಯೋಜನೆ ಲಭ್ಯವಿದೆಯೇ ನೋಡಿ. ಸಾಲ ₹10 ಲಕ್ಷದಿಂದ ₹1 ಕೋಟಿಯವರೆಗೆ."],
    rules: [adult, loan, greenfield, {
      field: "ownerWoman", op: "truthy",
      label: ["The owner is a woman or from an SC/ST community", "मालिक महिला है या अनुसूचित जाति/जनजाति से है", "ಮಾಲೀಕರು ಮಹಿಳೆ ಅಥವಾ ಪರಿಶಿಷ್ಟ ಜಾತಿ/ಪಂಗಡದವರು"],
      or: { field: "ownerScSt", op: "truthy", label: ["SC/ST owner", "अनुसूचित जाति/जनजाति मालिक", "ಪರಿಶಿಷ್ಟ ಜಾತಿ/ಪಂಗಡದ ಮಾಲೀಕರು"] },
    }],
    portalUrl: "https://www.standupmitra.in/",
    videos: [{ title: "How to fill the online application form on Udyamimitra (SIDBI)", url: "https://www.youtube.com/watch?v=WJaoyRL5_rA", lang: "en" }],
    steps: [
      ["Confirm the bank is taking applications.", "बैंक से पूछें कि आवेदन खुले हैं या नहीं।", "ಬ್ಯಾಂಕ್ ಅರ್ಜಿ ಸ್ವೀಕರಿಸುತ್ತಿದೆಯೇ ಕೇಳಿ."],
      ["Check ownership, control and first venture conditions.", "स्वामित्व, नियंत्रण और पहले उद्यम की शर्तें जाँचें।", "ಮಾಲೀಕತ್ವ, ನಿಯಂತ್ರಣ ಮತ್ತು ಮೊದಲ ಉದ್ಯಮದ ಷರತ್ತುಗಳನ್ನು ಪರಿಶೀಲಿಸಿ."],
      ["Take the project plan to the bank.", "परियोजना योजना बैंक में दें।", "ಯೋಜನೆಯ ವಿವರಗಳನ್ನು ಬ್ಯಾಂಕಿಗೆ ನೀಡಿ."],
    ],
    verified: false,
    lastVerified: null,
    sourceNote: "AI-checked against standupmitra.in on 2026-12-15; human confirmation pending. Loans ₹10 lakh to ₹1 cr, greenfield venture, 51 percent ownership and control by a woman or SC/ST entrepreneur for firms, borrower above 18. Continuation to 31 Mar 2031 is reported by search snippets of a PIB release that could not be opened. Greenfield, loan size and ownership share are not tested by our rules. The woman OR SC/ST rule is tested. The video is SIDBI's general Udyamimitra apply guide.",
  },
  {
    id: "pm-vishwakarma",
    name: ["PM Vishwakarma", "पीएम विश्वकर्मा", "ಪಿಎಂ ವಿಶ್ವಕರ್ಮ"],
    kind: "training",
    summary: ["Explore skills training and tool support for listed traditional trades.", "सूचीबद्ध पारंपरिक कामों के लिए प्रशिक्षण और औज़ार सहायता देखें।", "ಪಟ್ಟಿಯಲ್ಲಿರುವ ಸಾಂಪ್ರದಾಯಿಕ ವೃತ್ತಿಗಳಿಗೆ ತರಬೇತಿ ಮತ್ತು ಉಪಕರಣ ನೆರವು ಪರಿಶೀಲಿಸಿ."],
    rules: [adult, { field: "sector", op: "eq", value: "artisan", label: ["The owner is an artisan", "मालिक कारीगर हैं", "ಮಾಲೀಕರು ಕುಶಲಕರ್ಮಿ"] }],
    portalUrl: "https://pmvishwakarma.gov.in/",
    videos: [],
    steps: [
      ["Find your trade on the official list.", "आधिकारिक सूची में अपना काम खोजें।", "ಅಧಿಕೃತ ಪಟ್ಟಿಯಲ್ಲಿ ನಿಮ್ಮ ವೃತ್ತಿ ಹುಡುಕಿ."],
      ["Check family and previous loan conditions.", "परिवार और पुराने ऋण की शर्तें जाँचें।", "ಕುಟುಂಬ ಮತ್ತು ಹಿಂದಿನ ಸಾಲದ ಷರತ್ತುಗಳನ್ನು ಪರಿಶೀಲಿಸಿ."],
      ["Ask a Common Service Centre about enrolment.", "जन सेवा केंद्र से पंजीकरण की जानकारी लें।", "ಸಾಮಾನ್ಯ ಸೇವಾ ಕೇಂದ್ರದಲ್ಲಿ ನೋಂದಣಿ ಬಗ್ಗೆ ವಿಚಾರಿಸಿ."],
    ],
    verified: false,
    lastVerified: null,
    sourceNote: "AI-checked against pmvishwakarma.gov.in on 2026-12-15; human confirmation pending. Covers only 18 listed family trades (our rule only tests 'artisan'), age 18+, none of PMEGP, PM SVANidhi or Mudra loans in the past 5 years, one registration per family, no government employees. Benefits: training with stipend, ₹15,000 toolkit grant, ₹1 lakh then ₹2 lakh loans at 5 percent. Registration is only through a Common Service Centre. Whether new registrations are still open could not be confirmed. No safe video found.",
  },
  {
    id: "pm-svanidhi",
    name: ["PM SVANidhi", "पीएम स्वनिधि", "ಪಿಎಂ ಸ್ವನಿಧಿ"],
    kind: "loan",
    summary: ["Street vendors can explore collateral-free working capital loans of ₹15,000, ₹25,000 and ₹50,000 in stages.", "पथ विक्रेता बिना जमानत के कार्यशील पूँजी ऋण (चरणों में ₹15,000, ₹25,000 और ₹50,000) की जानकारी ले सकते हैं।", "ಬೀದಿ ವ್ಯಾಪಾರಿಗಳು ಭದ್ರತೆ ಇಲ್ಲದ ದುಡಿಯುವ ಬಂಡವಾಳ ಸಾಲ (ಹಂತಗಳಲ್ಲಿ ₹15,000, ₹25,000 ಮತ್ತು ₹50,000) ಬಗ್ಗೆ ತಿಳಿಯಬಹುದು."],
    rules: [loan, { field: "sector", op: "eq", value: "street_vending", label: ["The business sells on the street", "सड़क पर रेहड़ी या पटरी लगाते हैं", "ಬೀದಿ ವ್ಯಾಪಾರ ಮಾಡುತ್ತಾರೆ"] }],
    portalUrl: "https://pmsvanidhi.mohua.gov.in/",
    videos: [{ title: "PM SVANidhi revamped, short explainer (PIB India)", url: "https://www.youtube.com/watch?v=H7dGhZJlt1U", lang: "en" }],
    steps: [
      ["Check local coverage with the municipality.", "नगर निकाय से क्षेत्र की पात्रता पूछें।", "ನಗರಸಭೆಯಲ್ಲಿ ನಿಮ್ಮ ಪ್ರದೇಶದ ಅರ್ಹತೆ ವಿಚಾರಿಸಿ."],
      ["Collect the required vending proof.", "पथ विक्रय के आवश्यक प्रमाण जुटाएँ।", "ಬೀದಿ ವ್ಯಾಪಾರದ ಅಗತ್ಯ ಪುರಾವೆ ಸಂಗ್ರಹಿಸಿ."],
      ["Confirm the loan stage and apply through the listed channel.", "ऋण चरण जाँचकर बताए गए माध्यम से आवेदन करें।", "ಸಾಲದ ಹಂತ ಪರಿಶೀಲಿಸಿ ಸೂಚಿಸಿದ ಮಾರ್ಗದಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ."],
    ],
    verified: false,
    lastVerified: null,
    sourceNote: "AI-checked against pmsvanidhi.mohua.gov.in on 2026-12-15; human confirmation pending. Open and extended: lending to March 2030 per a DFS letter of 10 Sep 2025. Portal shows stages of ₹15,000, ₹25,000 and ₹50,000 and now covers census towns. Needs a Letter of Recommendation, vending certificate or ID card from the urban body (not tested by our rules). Vending cut-off date and proof wording after the restructure are unconfirmed. The video is a short, not a portal walkthrough. No Hindi or Kannada official video found.",
  },
  {
    id: "gst-composition",
    name: ["GST composition scheme", "जीएसटी कंपोज़िशन योजना", "ಜಿಎಸ್‌ಟಿ ಸಂಯೋಜನಾ ಯೋಜನೆ"],
    kind: "tax",
    summary: ["Check simplified GST options for small suppliers.", "छोटे आपूर्तिकर्ताओं के लिए सरल जीएसटी विकल्प जाँचें।", "ಸಣ್ಣ ಪೂರೈಕೆದಾರರಿಗೆ ಸರಳ ಜಿಎಸ್‌ಟಿ ಆಯ್ಕೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ."],
    rules: [gstRegistered, { field: "annualTurnoverPaise", op: "lte", value: 1_50_00_000n * 100n, label: ["Turnover is within ₹1.5 crore for goods (₹50 lakh for services), lower limits may apply", "वस्तुओं के लिए कारोबार ₹1.5 करोड़ तक (सेवाओं के लिए ₹50 लाख), कम सीमा भी लागू हो सकती है", "ಸರಕುಗಳಿಗೆ ವಹಿವಾಟು ₹1.5 ಕೋಟಿಯೊಳಗೆ (ಸೇವೆಗಳಿಗೆ ₹50 ಲಕ್ಷ), ಕಡಿಮೆ ಮಿತಿ ಅನ್ವಯಿಸಬಹುದು"] }],
    portalUrl: "https://www.gst.gov.in/",
    videos: [{ title: "Composition Levy Scheme under GST (CBIC)", url: "https://www.youtube.com/watch?v=RLJqkHlGxpQ", lang: "en" }],
    steps: [
      ["Check prior year aggregate turnover by state and activity rules.", "राज्य और काम के नियमों के अनुसार पिछले वर्ष का कुल कारोबार जाँचें।", "ರಾಜ್ಯ ಮತ್ತು ಚಟುವಟಿಕೆಯ ನಿಯಮಗಳ ಪ್ರಕಾರ ಹಿಂದಿನ ವರ್ಷದ ಒಟ್ಟು ವಹಿವಾಟು ಪರಿಶೀಲಿಸಿ."],
      ["Review interstate sales and input tax credit restrictions.", "अंतरराज्यीय बिक्री और इनपुट टैक्स क्रेडिट की पाबंदियाँ देखें।", "ಅಂತರರಾಜ್ಯ ಮಾರಾಟ ಮತ್ತು ಒಳತೆರಿಗೆ ಜಮೆಯ ನಿರ್ಬಂಧಗಳನ್ನು ನೋಡಿ."],
      ["Confirm the deadline and opt in on the GST portal if eligible.", "समय सीमा जाँचें और पात्र हों तो जीएसटी पोर्टल पर विकल्प चुनें।", "ಗಡುವು ಪರಿಶೀಲಿಸಿ ಅರ್ಹರಾದರೆ ಜಿಎಸ್‌ಟಿ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಆಯ್ಕೆ ಮಾಡಿ."],
    ],
    verified: false,
    lastVerified: null,
    sourceNote: "AI-checked against the CBIC composition flyer (updated Nov 2022) on 2026-12-15; human confirmation pending. Goods up to ₹1.5 cr, services up to ₹50 lakh, ₹75 lakh in Uttarakhand and the 7 north-eastern states (full special-category list unconfirmed). Turnover counted all-India per PAN. Interstate suppliers, e-commerce sellers collecting TCS and notified goods (ice cream, pan masala, tobacco) are excluded. No input tax credit, bill of supply only. Opt in with CMP-02 before the financial year, then quarterly CMP-08 and annual GSTR-4. Our rules test GST registration (regular or composition) and the ₹1.5 cr ceiling only; the services and special-category ceilings are not tested. The gst.gov.in home page has no direct composition link.",
  },
  {
    id: "44ad",
    name: ["Presumptive taxation under 44AD (Income Tax)", "धारा 44AD के तहत अनुमानित कराधान (आयकर)", "ಸೆಕ್ಷನ್ 44AD ಅಡಿಯಲ್ಲಿ ಅಂದಾಜು ತೆರಿಗೆ (ಆದಾಯ ತೆರಿಗೆ)"],
    kind: "tax",
    summary: ["Eligible resident businesses may report income on a presumptive basis.", "पात्र निवासी व्यवसाय अनुमान के आधार पर आय दिखा सकते हैं।", "ಅರ್ಹ ನಿವಾಸಿ ಉದ್ಯಮಗಳು ಅಂದಾಜಿನ ಆಧಾರದಲ್ಲಿ ಆದಾಯ ಘೋಷಿಸಬಹುದು."],
    rules: [taxEntity, notProfession, { field: "annualTurnoverPaise", op: "lte", value: 3_00_00_000n * 100n, label: ["Turnover is within ₹3 crore only if cash receipts are 5% or less (₹2 crore otherwise)", "कारोबार ₹3 करोड़ तक तभी, जब नकद प्राप्ति 5% या कम हो (अन्यथा ₹2 करोड़)", "ನಗದು ಸ್ವೀಕೃತಿ 5% ಅಥವಾ ಕಡಿಮೆ ಇದ್ದರೆ ಮಾತ್ರ ವಹಿವಾಟು ₹3 ಕೋಟಿವರೆಗೆ (ಇಲ್ಲದಿದ್ದರೆ ₹2 ಕೋಟಿ)"] }],
    portalUrl: "https://www.incometax.gov.in/",
    videos: [],
    steps: [
      ["Check the tax year: FY 2025-26 uses section 44AD, later years use section 58 of the Income-tax Act 2025. Also check excluded businesses.", "कर वर्ष जाँचें: FY 2025-26 में धारा 44AD, आगे के वर्षों में आयकर अधिनियम 2025 की धारा 58। अपात्र व्यवसाय भी जाँचें।", "ತೆರಿಗೆ ವರ್ಷ ಪರಿಶೀಲಿಸಿ: FY 2025-26 ಕ್ಕೆ ಸೆಕ್ಷನ್ 44AD, ನಂತರದ ವರ್ಷಗಳಿಗೆ ಆದಾಯ ತೆರಿಗೆ ಕಾಯ್ದೆ 2025ರ ಸೆಕ್ಷನ್ 58. ಹೊರಗಿಟ್ಟ ಉದ್ಯಮಗಳನ್ನೂ ಪರಿಶೀಲಿಸಿ."],
      ["Separate cash and digital receipts.", "नकद और डिजिटल प्राप्तियाँ अलग करें।", "ನಗದು ಮತ್ತು ಡಿಜಿಟಲ್ ಸ್ವೀಕೃತಿಗಳನ್ನು ಪ್ರತ್ಯೇಕಿಸಿ."],
      ["Confirm the applicable provision and return form before filing.", "रिटर्न भरने से पहले लागू प्रावधान और फ़ॉर्म जाँचें।", "ರಿಟರ್ನ್ ಸಲ್ಲಿಸುವ ಮೊದಲು ಅನ್ವಯಿಸುವ ನಿಯಮ ಮತ್ತು ನಮೂನೆ ಪರಿಶೀಲಿಸಿ."],
    ],
    verified: false,
    lastVerified: null,
    sourceNote: "Checked on 2026-12-15 from incometax.gov.in banner plus secondary tax sites; official section text was blocked. Human confirmation pending. Income-tax Act 2025 applies from 1 Apr 2026 (tax year 2026-27). Section 44AD covers FY 2025-26 and earlier, section 58 table entry 1 covers later years. Ceiling ₹2 cr, or ₹3 cr when cash receipts are 5% or less. Presumptive income 6% digital and 8% cash. 5-year lock-out if you opt out. Not for professionals, commission or agency income. HUF is eligible but absent from our profile. No Hindi, Kannada or official video found.",
  },
  {
    id: "44ada",
    name: ["Presumptive taxation under 44ADA (Income Tax)", "धारा 44ADA के तहत अनुमानित कराधान (आयकर)", "ಸೆಕ್ಷನ್ 44ADA ಅಡಿಯಲ್ಲಿ ಅಂದಾಜು ತೆರಿಗೆ (ಆದಾಯ ತೆರಿಗೆ)"],
    kind: "tax",
    summary: ["Only specified professions qualify for this income estimate.", "यह आय अनुमान केवल निर्दिष्ट पेशों के लिए है।", "ಈ ಆದಾಯ ಅಂದಾಜು ನಿರ್ದಿಷ್ಟ ವೃತ್ತಿಗಳಿಗೆ ಮಾತ್ರ ಅನ್ವಯಿಸುತ್ತದೆ."],
    rules: [taxEntity, profession, { field: "annualTurnoverPaise", op: "lte", value: 75_00_000n * 100n, label: ["Reported turnover is within ₹50 lakh (₹75 lakh if cash receipts are 5% or less)", "दर्ज कारोबार ₹50 लाख तक (नकद प्राप्ति 5% या कम हो तो ₹75 लाख)", "ದಾಖಲಿಸಿದ ವಹಿವಾಟು ₹50 ಲಕ್ಷದೊಳಗೆ (ನಗದು ಸ್ವೀಕೃತಿ 5% ಅಥವಾ ಕಡಿಮೆ ಇದ್ದರೆ ₹75 ಲಕ್ಷ)"] }],
    portalUrl: "https://www.incometax.gov.in/",
    videos: [],
    steps: [
      ["Find your profession in the list for the tax year. FY 2025-26 uses section 44ADA, later years use section 58.", "कर वर्ष की सूची में अपना पेशा देखें। FY 2025-26 में धारा 44ADA, आगे के वर्षों में धारा 58।", "ತೆರಿಗೆ ವರ್ಷದ ಪಟ್ಟಿಯಲ್ಲಿ ನಿಮ್ಮ ವೃತ್ತಿ ನೋಡಿ. FY 2025-26 ಕ್ಕೆ ಸೆಕ್ಷನ್ 44ADA, ನಂತರದ ವರ್ಷಗಳಿಗೆ ಸೆಕ್ಷನ್ 58."],
      ["Check professional gross receipts and cash share.", "पेशे की सकल प्राप्तियाँ और नकद हिस्सा जाँचें।", "ವೃತ್ತಿಯ ಒಟ್ಟು ಸ್ವೀಕೃತಿ ಮತ್ತು ನಗದು ಪಾಲು ಪರಿಶೀಲಿಸಿ."],
      ["Confirm residency and the return form before filing.", "रिटर्न भरने से पहले निवासी स्थिति और फ़ॉर्म जाँचें।", "ರಿಟರ್ನ್ ಸಲ್ಲಿಸುವ ಮೊದಲು ನಿವಾಸದ ಸ್ಥಿತಿ ಮತ್ತು ನಮೂನೆ ಪರಿಶೀಲಿಸಿ."],
    ],
    verified: false,
    lastVerified: null,
    sourceNote: "Checked on 2026-12-15 from incometax.gov.in banner plus secondary tax sites; official section text was blocked. Human confirmation pending. Same Act change as 44AD: section 44ADA for FY 2025-26, section 58 table entry 3 after. Ceiling ₹50 lakh, or ₹75 lakh when cash receipts are 5% or less. Presumptive income 50% of receipts. Resident individuals and non-LLP firms only. HUF is not eligible. Profession list is the old 44AA(1) list. Turnover only approximates professional receipts. No official, Hindi or Kannada video found.",
  },
  {
    id: "treds",
    name: ["TReDS invoice financing", "ट्रेड्स इनवॉइस वित्तपोषण", "ಟ್ರೆಡ್ಸ್ ಸರಕುಪಟ್ಟಿ ಹಣಕಾಸು"],
    kind: "loan",
    summary: ["Explore early payment against buyer-accepted MSME invoices.", "खरीदार द्वारा स्वीकृत एमएसएमई बिलों पर जल्दी भुगतान का विकल्प देखें।", "ಖರೀದಿದಾರರು ಒಪ್ಪಿದ ಎಂಎಸ್‌ಎಂಇ ಬಿಲ್‌ಗಳಿಗೆ ಮುಂಗಡ ಪಾವತಿ ಆಯ್ಕೆ ನೋಡಿ."],
    rules: [udyam],
    portalUrl: "https://www.rbi.org.in/Scripts/PublicationsView.aspx?id=12043",
    videos: [
      { title: "TReDS platform (Receivables Exchange of India)", url: "https://www.youtube.com/watch?v=Jc-F9PvpG4I", lang: "en" },
      { title: "M1xchange: India's leading TReDS platform", url: "https://www.youtube.com/watch?v=gGQ9r7K4uHs", lang: "en" },
    ],
    steps: [
      ["Find an authorised TReDS platform through RBI.", "आरबीआई से अधिकृत ट्रेड्स मंच खोजें।", "ಆರ್‌ಬಿಐ ಮೂಲಕ ಅಧಿಕೃತ ಟ್ರೆಡ್ಸ್ ವೇದಿಕೆ ಹುಡುಕಿ."],
      ["Register and confirm buyer participation.", "पंजीकरण करें और खरीदार की भागीदारी जाँचें।", "ನೋಂದಾಯಿಸಿ ಖರೀದಿದಾರರ ಭಾಗವಹಿಸುವಿಕೆ ಖಚಿತಪಡಿಸಿ."],
      ["Obtain invoice acceptance and compare bids and fees.", "बिल की स्वीकृति लेकर बोलियाँ और शुल्क मिलाएँ।", "ಬಿಲ್‌ಗೆ ಒಪ್ಪಿಗೆ ಪಡೆದು ಬಿಡ್ ಮತ್ತು ಶುಲ್ಕ ಹೋಲಿಸಿ."],
    ],
    verified: false,
    lastVerified: null,
    sourceNote: "AI-checked against RBI's operator list on 2026-12-15; human confirmation pending. Link now opens that list. Authorised operators: Invoicemart (A.TREDS), M1xchange, RXIL, DTX (KredX, authorised 2025). C2FO is not authorised. Sellers must be MSMEs, buyers are corporates, PSUs and government departments. RBI issued new TReDS Directions on 23 Jun 2026 (text not read), so whether Udyam is still mandatory is unconfirmed. Fees apply. Our rule tests Udyam only. No Hindi or Kannada official video found.",
  },
  {
    id: "zed",
    name: ["MSME ZED certification", "एमएसएमई ज़ेड प्रमाणन", "ಎಂಎಸ್‌ಎಂಇ ಜೆಡ್ ಪ್ರಮಾಣೀಕರಣ"],
    kind: "subsidy",
    summary: ["Check support for quality and environmental certification.", "गुणवत्ता और पर्यावरण प्रमाणन के लिए सहायता देखें।", "ಗುಣಮಟ್ಟ ಮತ್ತು ಪರಿಸರ ಪ್ರಮಾಣೀಕರಣಕ್ಕೆ ನೆರವು ಪರಿಶೀಲಿಸಿ."],
    rules: [udyam],
    portalUrl: "https://zed.msme.gov.in/",
    videos: [],
    steps: [
      ["Check sector coverage and register with Udyam details.", "क्षेत्र की पात्रता देखकर उद्यम विवरण से पंजीकरण करें।", "ವಲಯದ ಅರ್ಹತೆ ನೋಡಿ ಉದ್ಯಮ್ ವಿವರಗಳಿಂದ ನೋಂದಾಯಿಸಿ."],
      ["Compare certification levels and current fees.", "प्रमाणन स्तर और मौजूदा शुल्क मिलाएँ।", "ಪ್ರಮಾಣೀಕರಣದ ಹಂತ ಮತ್ತು ಸದ್ಯದ ಶುಲ್ಕ ಹೋಲಿಸಿ."],
      ["Submit evidence for assessment.", "मूल्यांकन के लिए प्रमाण जमा करें।", "ಮೌಲ್ಯಮಾಪನಕ್ಕೆ ಪುರಾವೆ ಸಲ್ಲಿಸಿ."],
    ],
    verified: false,
    lastVerified: null,
    sourceNote: "Two readings, human confirmation pending. zed.msme.gov.in/eligibility (checked 15 Dec 2026) lists all Udyam-registered MSMEs; the Ministry guidelines (dcmsme.gov.in) put manufacturing MSMEs in phase 1 and services in phase 2. So the rule asks only for Udyam, and step 1 tells the owner to check sector coverage. Levels Bronze, Silver, Gold with fees ₹10,000, ₹40,000, ₹90,000; subsidy 80% micro, 60% small, 50% medium, plus extra for women-owned units.",
  },
];
