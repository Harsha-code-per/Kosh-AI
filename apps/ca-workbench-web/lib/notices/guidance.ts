import type { Lang } from "../ownerText.ts";
import type { NoticeType } from "./classify.ts";

type GuidanceCopy = [title: string, meaning: string, risk: string, route: string];
type DocumentKey = keyof typeof documents.en;

const documents = {
  en: {
    returns: "GSTR-1 and GSTR-3B extracts for the period", itc: "GSTR-2B and ITC reconciliation",
    ledgers: "Sales, purchase and electronic GST ledgers", invoices: "Invoices, credit notes and e-way bills",
    challans: "Payment challans and any DRC-03 acknowledgements", registration: "Application, registration and premises documents",
    pending: "Pending return periods, draft returns and filing acknowledgements",
    audit: "Financial statements, trial balance and requested records", refund: "Refund application and supporting statements",
    composition: "Turnover records and evidence of composition eligibility", notice: "Complete portal notice and annexures",
  },
  hi: {
    returns: "अवधि के GSTR-1 और GSTR-3B अंश", itc: "GSTR-2B और ITC का मिलान",
    ledgers: "बिक्री, खरीद और इलेक्ट्रॉनिक GST खाते", invoices: "चालान, क्रेडिट नोट और ई-वे बिल",
    challans: "भुगतान चालान और DRC-03 की पावती", registration: "आवेदन, पंजीकरण और परिसर के दस्तावेज़",
    pending: "लंबित रिटर्न की अवधि, मसौदे और दाखिले की पावती",
    audit: "वित्तीय विवरण, तलपट और माँगे गए रिकॉर्ड", refund: "रिफंड आवेदन और सहायक विवरण",
    composition: "कारोबार के रिकॉर्ड और कंपोज़िशन पात्रता के प्रमाण", notice: "पोर्टल की पूरी नोटिस और संलग्नक",
  },
  kn: {
    returns: "ಅವಧಿಯ GSTR-1 ಮತ್ತು GSTR-3B ವಿವರಗಳು", itc: "GSTR-2B ಮತ್ತು ITC ಹೊಂದಾಣಿಕೆ",
    ledgers: "ಮಾರಾಟ, ಖರೀದಿ ಮತ್ತು ಎಲೆಕ್ಟ್ರಾನಿಕ್ GST ಲೆಡ್ಜರ್‌ಗಳು", invoices: "ಇನ್‌ವಾಯ್ಸ್‌ಗಳು, ಕ್ರೆಡಿಟ್ ನೋಟ್‌ಗಳು ಮತ್ತು ಇ-ವೇ ಬಿಲ್‌ಗಳು",
    challans: "ಪಾವತಿ ಚಲನ್‌ಗಳು ಮತ್ತು DRC-03 ಸ್ವೀಕೃತಿಗಳು", registration: "ಅರ್ಜಿ, ನೋಂದಣಿ ಮತ್ತು ಆವರಣದ ದಾಖಲೆಗಳು",
    pending: "ಬಾಕಿ ರಿಟರ್ನ್ ಅವಧಿಗಳು, ಕರಡುಗಳು ಮತ್ತು ಸಲ್ಲಿಕೆಯ ಸ್ವೀಕೃತಿಗಳು",
    audit: "ಹಣಕಾಸು ವಿವರಗಳು, ಟ್ರಯಲ್ ಬ್ಯಾಲೆನ್ಸ್ ಮತ್ತು ಕೇಳಿದ ದಾಖಲೆಗಳು", refund: "ಮರುಪಾವತಿ ಅರ್ಜಿ ಮತ್ತು ಪೂರಕ ವಿವರಗಳು",
    composition: "ವಹಿವಾಟಿನ ದಾಖಲೆಗಳು ಮತ್ತು ಕಾಂಪೊಸಿಷನ್ ಅರ್ಹತೆಯ ಪುರಾವೆ", notice: "ಪೋರ್ಟಲ್‌ನ ಸಂಪೂರ್ಣ ನೋಟಿಸ್ ಮತ್ತು ಲಗತ್ತುಗಳು",
  },
} satisfies Record<Lang, Record<string, string>>;

const forms: Record<NoticeType, { severity: "low" | "medium" | "high"; docs: DocumentKey[] }> = {
  "ASMT-10": { severity: "medium", docs: ["returns", "itc", "ledgers", "invoices"] },
  "DRC-01": { severity: "high", docs: ["returns", "itc", "ledgers", "invoices", "challans"] },
  "DRC-01A": { severity: "medium", docs: ["returns", "ledgers", "invoices", "challans"] },
  "DRC-01B": { severity: "high", docs: ["returns", "ledgers", "invoices", "challans"] },
  "DRC-01C": { severity: "high", docs: ["returns", "itc", "invoices", "challans"] },
  "REG-03": { severity: "medium", docs: ["registration"] },
  "GSTR-3A": { severity: "high", docs: ["pending", "returns", "ledgers", "challans"] },
  "ADT-01": { severity: "medium", docs: ["audit", "returns", "itc", "ledgers", "invoices"] },
  "RFD-08": { severity: "high", docs: ["refund", "returns", "invoices", "challans"] },
  "CMP-05": { severity: "high", docs: ["composition", "returns", "ledgers", "invoices"] },
  unknown: { severity: "medium", docs: ["notice"] },
};

const copy: Record<Lang, Record<NoticeType, GuidanceCopy>> = {
  en: {
    "ASMT-10": ["Scrutiny of returns", "The officer found differences while reviewing your returns. Explain each difference and support your explanation with records.", "Unresolved differences may lead to further proceedings.", "Reply in ASMT-11 against the scrutiny notice on the GST portal."],
    "DRC-01": ["Tax demand show-cause notice", "The department proposes a demand for tax, interest or penalty. Address each allegation in the full show-cause notice and its annexures.", "A demand order may follow if the issues remain unresolved.", "File your representation in DRC-06 against the case on the GST portal."],
    "DRC-01A": ["Pre-show-cause intimation", "The officer has communicated an amount before a formal show-cause notice. Review the calculation and set out your position.", "Unresolved issues may lead to a formal demand notice.", "Respond in Part B of DRC-01A against the intimation on the GST portal."],
    "DRC-01B": ["Reported tax liability difference", "The portal flags a difference between outward tax reported in GSTR-1 or IFF and liability in GSTR-3B. Match the figures for the period and account for each difference.", "An unresolved intimation may affect subsequent filing and lead to recovery proceedings.", "Respond in Part B of DRC-01B on the GST portal. Include payment references or explain the difference as applicable."],
    "DRC-01C": ["Input tax credit difference", "The portal flags a difference between ITC claimed in GSTR-3B and available ITC in GSTR-2B. Reconcile the credit invoice by invoice for the period.", "An unresolved intimation may affect subsequent filing and lead to further proceedings.", "Respond in Part B of DRC-01C on the GST portal. Include payment references or an explanation as applicable."],
    "REG-03": ["Registration clarification", "The officer needs clarification or documents for your registration application. Respond to each query with the requested proof.", "The application may be rejected if the queries remain unanswered.", "Submit the clarification and documents in REG-04 against the application on the GST portal."],
    "GSTR-3A": ["Default in filing returns", "The department says one or more returns are pending. Check the periods and confirm which returns still need to be filed.", "Continued default can lead to a best-judgment assessment.", "File the pending returns on the GST portal and keep the acknowledgements."],
    "ADT-01": ["GST audit notice", "The department has notified you of an audit. Confirm the schedule and compile the records requested in the notice.", "Audit findings can lead to further proceedings.", "Follow the audit notice's directions for supplying records and confirming attendance. Check the case on the GST portal."],
    "RFD-08": ["Refund show-cause notice", "The officer proposes to reject all or part of your refund. Address each ground for rejection and include the refund records.", "The officer may reject the refund in whole or in part.", "Submit the refund response in RFD-09 against the notice on the GST portal."],
    "CMP-05": ["Composition scheme eligibility", "The officer questions your eligibility for the composition scheme. Check the period, turnover and eligibility conditions stated in the notice.", "Denial can change your tax liability and filing obligations.", "File your reply in CMP-06 against the notice on the GST portal."],
    unknown: ["Unidentified notice", "The pasted text does not identify a supported GST form. Open the original notice and check its heading and instructions.", "The consequences depend on the form and grounds cited.", "Use the reply route specified in the original notice or confirm it with your CA."],
  },
  hi: {
    "ASMT-10": ["रिटर्न की जाँच", "अधिकारी को रिटर्न की जाँच में अंतर मिले हैं। हर अंतर का कारण रिकॉर्ड के साथ बताएं।", "अंतर दूर न होने पर आगे की कार्रवाई हो सकती है।", "GST पोर्टल पर जाँच नोटिस के सामने ASMT-11 में जवाब दें।"],
    "DRC-01": ["कर माँग का कारण बताओ नोटिस", "विभाग ने कर, ब्याज या जुर्माने की माँग प्रस्तावित की है। पूरी नोटिस और संलग्नक में दिए हर आरोप का जवाब दें।", "मामला अनसुलझा रहने पर माँग आदेश जारी हो सकता है।", "GST पोर्टल पर मामले के सामने DRC-06 में जवाब दाखिल करें।"],
    "DRC-01A": ["कारण बताओ नोटिस से पहले सूचना", "अधिकारी ने औपचारिक नोटिस से पहले राशि बताई है। गणना जाँचकर अपना पक्ष रखें।", "मामला अनसुलझा रहने पर औपचारिक नोटिस आ सकता है।", "GST पोर्टल पर DRC-01A के भाग B में जवाब दें।"],
    "DRC-01B": ["रिपोर्ट की गई कर देनदारी में अंतर", "पोर्टल को GSTR-1 या IFF और GSTR-3B की कर देनदारी में अंतर मिला है। उसी अवधि के आँकड़े मिलाकर हर अंतर समझाएं।", "लंबित अंतर आगे के दाखिले को प्रभावित कर सकता है और वसूली हो सकती है।", "GST पोर्टल पर DRC-01B के भाग B में भुगतान का संदर्भ या अंतर का कारण दें।"],
    "DRC-01C": ["इनपुट टैक्स क्रेडिट में अंतर", "पोर्टल को GSTR-3B में लिए गए ITC और GSTR-2B में उपलब्ध ITC में अंतर मिला है। उसी अवधि के चालानों से मिलान करें।", "लंबित अंतर आगे के दाखिले को प्रभावित कर सकता है और कार्रवाई हो सकती है।", "GST पोर्टल पर DRC-01C के भाग B में भुगतान का संदर्भ या स्पष्टीकरण दें।"],
    "REG-03": ["पंजीकरण पर स्पष्टीकरण", "अधिकारी को पंजीकरण आवेदन पर जानकारी या दस्तावेज़ चाहिए। हर सवाल का जवाब माँगे गए प्रमाण के साथ दें।", "जवाब बाकी रहने पर आवेदन खारिज हो सकता है।", "GST पोर्टल पर आवेदन के सामने REG-04 में स्पष्टीकरण और दस्तावेज़ दें।"],
    "GSTR-3A": ["रिटर्न दाखिल करने में चूक", "विभाग के अनुसार एक या अधिक रिटर्न बाकी हैं। अवधि देखकर बाकी रिटर्न की पुष्टि करें।", "चूक जारी रहने पर अधिकारी उपलब्ध जानकारी से कर का आकलन कर सकते हैं।", "GST पोर्टल पर लंबित रिटर्न दाखिल करें और पावती रखें।"],
    "ADT-01": ["GST ऑडिट नोटिस", "विभाग ने ऑडिट की सूचना दी है। तारीख की पुष्टि करें और माँगे गए रिकॉर्ड तैयार रखें।", "ऑडिट के निष्कर्षों पर आगे कार्रवाई हो सकती है।", "रिकॉर्ड देने और उपस्थिति की पुष्टि के लिए नोटिस के निर्देश देखें। GST पोर्टल पर मामला जाँचें।"],
    "RFD-08": ["रिफंड का कारण बताओ नोटिस", "अधिकारी ने रिफंड का पूरा या कुछ हिस्सा खारिज करने का प्रस्ताव दिया है। हर कारण का जवाब रिफंड रिकॉर्ड के साथ दें।", "रिफंड आंशिक या पूरी तरह खारिज हो सकता है।", "GST पोर्टल पर नोटिस के सामने RFD-09 में जवाब दें।"],
    "CMP-05": ["कंपोज़िशन योजना की पात्रता", "अधिकारी ने कंपोज़िशन योजना की आपकी पात्रता पर सवाल उठाया है। नोटिस की अवधि, कारोबार और शर्तें जाँचें।", "पात्रता रद्द होने पर कर और दाखिले की ज़िम्मेदारियाँ बदल सकती हैं।", "GST पोर्टल पर नोटिस के सामने CMP-06 में जवाब दाखिल करें।"],
    unknown: ["अज्ञात नोटिस", "चिपकाए गए पाठ से कोई समर्थित GST फ़ॉर्म नहीं पहचाना गया। मूल नोटिस का शीर्षक और निर्देश देखें।", "परिणाम फ़ॉर्म और बताए गए कारणों पर निर्भर हैं।", "मूल नोटिस में दिए जवाब के तरीके का इस्तेमाल करें या अपने CA से पूछें।"],
  },
  kn: {
    "ASMT-10": ["ರಿಟರ್ನ್ ಪರಿಶೀಲನೆ", "ರಿಟರ್ನ್‌ಗಳನ್ನು ಪರಿಶೀಲಿಸುವಾಗ ಅಧಿಕಾರಿಗೆ ವ್ಯತ್ಯಾಸಗಳು ಕಂಡಿವೆ. ಪ್ರತಿ ವ್ಯತ್ಯಾಸಕ್ಕೂ ದಾಖಲೆಗಳೊಂದಿಗೆ ವಿವರಣೆ ನೀಡಿ.", "ವ್ಯತ್ಯಾಸಗಳು ಬಗೆಹರಿಯದಿದ್ದರೆ ಮುಂದಿನ ಕ್ರಮ ಕೈಗೊಳ್ಳಬಹುದು.", "GST ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಪರಿಶೀಲನಾ ನೋಟಿಸ್‌ಗೆ ASMT-11 ಮೂಲಕ ಉತ್ತರಿಸಿ."],
    "DRC-01": ["ತೆರಿಗೆ ಬೇಡಿಕೆಯ ಕಾರಣ ಕೇಳುವ ನೋಟಿಸ್", "ಇಲಾಖೆ ತೆರಿಗೆ, ಬಡ್ಡಿ ಅಥವಾ ದಂಡದ ಬೇಡಿಕೆಯನ್ನು ಪ್ರಸ್ತಾಪಿಸಿದೆ. ಪೂರ್ಣ ನೋಟಿಸ್ ಮತ್ತು ಲಗತ್ತುಗಳ ಪ್ರತಿಯೊಂದು ಆರೋಪಕ್ಕೂ ಉತ್ತರಿಸಿ.", "ವಿಷಯ ಬಗೆಹರಿಯದಿದ್ದರೆ ಬೇಡಿಕೆ ಆದೇಶ ಬರಬಹುದು.", "GST ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಪ್ರಕರಣಕ್ಕೆ DRC-06 ಮೂಲಕ ಉತ್ತರ ಸಲ್ಲಿಸಿ."],
    "DRC-01A": ["ಕಾರಣ ಕೇಳುವ ನೋಟಿಸ್‌ಗೂ ಮುಂಚಿನ ಮಾಹಿತಿ", "ಔಪಚಾರಿಕ ನೋಟಿಸ್‌ಗೆ ಮುಂಚೆ ಅಧಿಕಾರಿ ಮೊತ್ತ ತಿಳಿಸಿದ್ದಾರೆ. ಲೆಕ್ಕ ಪರಿಶೀಲಿಸಿ ನಿಮ್ಮ ನಿಲುವು ತಿಳಿಸಿ.", "ವಿಷಯ ಬಗೆಹರಿಯದಿದ್ದರೆ ಔಪಚಾರಿಕ ನೋಟಿಸ್ ಬರಬಹುದು.", "GST ಪೋರ್ಟಲ್‌ನಲ್ಲಿ DRC-01A ಭಾಗ B ಮೂಲಕ ಉತ್ತರಿಸಿ."],
    "DRC-01B": ["ವರದಿ ಮಾಡಿದ ತೆರಿಗೆ ಬಾಧ್ಯತೆಯಲ್ಲಿ ವ್ಯತ್ಯಾಸ", "GSTR-1 ಅಥವಾ IFF ಮತ್ತು GSTR-3B ನಡುವೆ ತೆರಿಗೆ ವ್ಯತ್ಯಾಸವನ್ನು ಪೋರ್ಟಲ್ ಗುರುತಿಸಿದೆ. ಅದೇ ಅವಧಿಯ ಅಂಕಿಗಳನ್ನು ಹೊಂದಿಸಿ ಪ್ರತಿ ವ್ಯತ್ಯಾಸವನ್ನು ವಿವರಿಸಿ.", "ವ್ಯತ್ಯಾಸ ಬಾಕಿ ಉಳಿದರೆ ಮುಂದಿನ ಸಲ್ಲಿಕೆ ಮತ್ತು ವಸೂಲಿ ಕ್ರಮದ ಮೇಲೆ ಪರಿಣಾಮವಾಗಬಹುದು.", "GST ಪೋರ್ಟಲ್‌ನಲ್ಲಿ DRC-01B ಭಾಗ B ಯಲ್ಲಿ ಪಾವತಿ ಉಲ್ಲೇಖ ಅಥವಾ ವಿವರಣೆ ನೀಡಿ."],
    "DRC-01C": ["ಇನ್‌ಪುಟ್ ತೆರಿಗೆ ಕ್ರೆಡಿಟ್ ವ್ಯತ್ಯಾಸ", "GSTR-3B ಯಲ್ಲಿ ಪಡೆದ ITC ಮತ್ತು GSTR-2B ಯಲ್ಲಿ ಲಭ್ಯವಿರುವ ITC ನಡುವೆ ವ್ಯತ್ಯಾಸ ಕಂಡಿದೆ. ಆ ಅವಧಿಯ ಪ್ರತಿ ಇನ್‌ವಾಯ್ಸ್‌ ಹೊಂದಿಸಿ.", "ಬಗೆಹರಿಯದ ವ್ಯತ್ಯಾಸ ಮುಂದಿನ ಸಲ್ಲಿಕೆಗೆ ಅಡ್ಡಿಯಾಗಬಹುದು ಮತ್ತು ಕ್ರಮಕ್ಕೆ ಕಾರಣವಾಗಬಹುದು.", "GST ಪೋರ್ಟಲ್‌ನಲ್ಲಿ DRC-01C ಭಾಗ B ಯಲ್ಲಿ ಪಾವತಿ ಉಲ್ಲೇಖ ಅಥವಾ ವಿವರಣೆ ನೀಡಿ."],
    "REG-03": ["ನೋಂದಣಿ ಸ್ಪಷ್ಟೀಕರಣ", "ನೋಂದಣಿ ಅರ್ಜಿಗೆ ಅಧಿಕಾರಿಯು ಸ್ಪಷ್ಟೀಕರಣ ಅಥವಾ ದಾಖಲೆ ಕೇಳಿದ್ದಾರೆ. ಪ್ರತಿಯೊಂದು ಪ್ರಶ್ನೆಗೆ ಕೇಳಿದ ಪುರಾವೆಯೊಂದಿಗೆ ಉತ್ತರಿಸಿ.", "ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರ ಸಿಗದಿದ್ದರೆ ಅರ್ಜಿ ತಿರಸ್ಕೃತವಾಗಬಹುದು.", "GST ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅರ್ಜಿಗೆ REG-04 ಮೂಲಕ ಸ್ಪಷ್ಟೀಕರಣ ಮತ್ತು ದಾಖಲೆ ಸಲ್ಲಿಸಿ."],
    "GSTR-3A": ["ರಿಟರ್ನ್ ಸಲ್ಲಿಕೆ ಬಾಕಿ", "ಒಂದು ಅಥವಾ ಹೆಚ್ಚು ರಿಟರ್ನ್‌ಗಳು ಬಾಕಿ ಎಂದು ಇಲಾಖೆ ತಿಳಿಸಿದೆ. ಅವಧಿಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಸಲ್ಲಿಸಬೇಕಾದ ರಿಟರ್ನ್‌ಗಳನ್ನು ದೃಢಪಡಿಸಿ.", "ಸಲ್ಲಿಕೆ ಬಾಕಿ ಉಳಿದರೆ ಲಭ್ಯ ಮಾಹಿತಿಯ ಆಧಾರದಲ್ಲಿ ತೆರಿಗೆ ನಿರ್ಧರಿಸಬಹುದು.", "GST ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಬಾಕಿ ರಿಟರ್ನ್‌ಗಳನ್ನು ಸಲ್ಲಿಸಿ ಮತ್ತು ಸ್ವೀಕೃತಿಗಳನ್ನು ಉಳಿಸಿ."],
    "ADT-01": ["GST ಆಡಿಟ್ ನೋಟಿಸ್", "ಇಲಾಖೆ ಆಡಿಟ್ ಬಗ್ಗೆ ತಿಳಿಸಿದೆ. ವೇಳಾಪಟ್ಟಿ ದೃಢಪಡಿಸಿ ಕೇಳಿದ ದಾಖಲೆಗಳನ್ನು ಸಿದ್ಧಪಡಿಸಿ.", "ಆಡಿಟ್ ಫಲಿತಾಂಶದಿಂದ ಮುಂದಿನ ಕ್ರಮ ಕೈಗೊಳ್ಳಬಹುದು.", "ದಾಖಲೆ ಮತ್ತು ಹಾಜರಾತಿಗಾಗಿ ನೋಟಿಸ್‌ನ ಸೂಚನೆಗಳನ್ನು ಅನುಸರಿಸಿ. GST ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಪ್ರಕರಣ ಪರಿಶೀಲಿಸಿ."],
    "RFD-08": ["ಮರುಪಾವತಿಗೆ ಕಾರಣ ಕೇಳುವ ನೋಟಿಸ್", "ಅಧಿಕಾರಿ ಮರುಪಾವತಿಯ ಪೂರ್ಣ ಅಥವಾ ಒಂದು ಭಾಗ ತಿರಸ್ಕರಿಸಲು ಪ್ರಸ್ತಾಪಿಸಿದ್ದಾರೆ. ಪ್ರತಿ ಕಾರಣಕ್ಕೆ ಮರುಪಾವತಿ ದಾಖಲೆಗಳೊಂದಿಗೆ ಉತ್ತರಿಸಿ.", "ಮರುಪಾವತಿ ಪೂರ್ತಿಯಾಗಿ ಅಥವಾ ಭಾಗಶಃ ತಿರಸ್ಕೃತವಾಗಬಹುದು.", "GST ಪೋರ್ಟಲ್‌ನಲ್ಲಿ RFD-09 ಮೂಲಕ ನೋಟಿಸ್‌ಗೆ ಉತ್ತರ ಸಲ್ಲಿಸಿ."],
    "CMP-05": ["ಕಾಂಪೊಸಿಷನ್ ಯೋಜನೆಯ ಅರ್ಹತೆ", "ಅಧಿಕಾರಿ ಕಾಂಪೊಸಿಷನ್ ಯೋಜನೆಯ ನಿಮ್ಮ ಅರ್ಹತೆಯನ್ನು ಪ್ರಶ್ನಿಸಿದ್ದಾರೆ. ನೋಟಿಸ್‌ನ ಅವಧಿ, ವಹಿವಾಟು ಮತ್ತು ಷರತ್ತುಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.", "ಅರ್ಹತೆ ರದ್ದಾದರೆ ತೆರಿಗೆ ಮತ್ತು ಸಲ್ಲಿಕೆಯ ಜವಾಬ್ದಾರಿಗಳು ಬದಲಾಗಬಹುದು.", "GST ಪೋರ್ಟಲ್‌ನಲ್ಲಿ CMP-06 ಮೂಲಕ ನೋಟಿಸ್‌ಗೆ ಉತ್ತರ ಸಲ್ಲಿಸಿ."],
    unknown: ["ಗುರುತಿಸಲಾಗದ ನೋಟಿಸ್", "ಅಂಟಿಸಿದ ಪಠ್ಯದಿಂದ ಬೆಂಬಲಿತ GST ಫಾರ್ಮ್ ಗುರುತಾಗಿಲ್ಲ. ಮೂಲ ನೋಟಿಸ್‌ನ ಶೀರ್ಷಿಕೆ ಮತ್ತು ಸೂಚನೆಗಳನ್ನು ನೋಡಿ.", "ಪರಿಣಾಮಗಳು ಫಾರ್ಮ್ ಮತ್ತು ತಿಳಿಸಿದ ಕಾರಣಗಳ ಮೇಲೆ ಅವಲಂಬಿತವಾಗಿವೆ.", "ಮೂಲ ನೋಟಿಸ್‌ನಲ್ಲಿ ತಿಳಿಸಿದ ವಿಧಾನದಲ್ಲಿ ಉತ್ತರಿಸಿ ಅಥವಾ ನಿಮ್ಮ CA ಅನ್ನು ಕೇಳಿ."],
  },
};

export const NOTICE_REVIEW: Record<Lang, string> = {
  en: "Kosh AI never files or sends a reply. You or your CA must review it and submit it on the GST portal. This is not legal advice.",
  hi: "Kosh AI कोई जवाब दाखिल या भेजता नहीं है। आप या आपके CA जवाब की समीक्षा करके उसे GST पोर्टल पर जमा करें। यह कानूनी सलाह नहीं है।",
  kn: "Kosh AI ಯಾವುದೇ ಉತ್ತರವನ್ನು ಸಲ್ಲಿಸುವುದಿಲ್ಲ ಅಥವಾ ಕಳುಹಿಸುವುದಿಲ್ಲ. ನೀವು ಅಥವಾ ನಿಮ್ಮ CA ಪರಿಶೀಲಿಸಿ GST ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಸಲ್ಲಿಸಬೇಕು. ಇದು ಕಾನೂನು ಸಲಹೆಯಲ್ಲ.",
};

const outline: Record<Lang, string> = {
  en: "1. Acknowledge receipt of [notice reference], dated [notice date], received on [receipt date].\n2. Facts for [tax period]: [address each point in the notice].\n3. Reconciliation summary: [reported figures, differences and explanations].\n4. Supporting documents: [numbered annexures and any filing or payment references].\n5. Request: [outcome sought and request for a personal hearing, if applicable].",
  hi: "1. प्राप्ति की पुष्टि: [नोटिस संदर्भ], दिनांक [नोटिस की तारीख], प्राप्त [प्राप्ति की तारीख]।\n2. [कर अवधि] के तथ्य: [नोटिस के हर बिंदु का जवाब]।\n3. मिलान का सार: [रिपोर्ट की गई राशि, अंतर और कारण]।\n4. सहायक दस्तावेज़: [क्रमांकित संलग्नक और दाखिले या भुगतान के संदर्भ]।\n5. अनुरोध: [चाहा गया परिणाम और आवश्यक हो तो व्यक्तिगत सुनवाई का अनुरोध]।",
  kn: "1. ಸ್ವೀಕೃತಿ ದೃಢೀಕರಣ: [ನೋಟಿಸ್ ಉಲ್ಲೇಖ], ದಿನಾಂಕ [ನೋಟಿಸ್ ದಿನಾಂಕ], ಸ್ವೀಕರಿಸಿದ ದಿನ [ಸ್ವೀಕೃತಿ ದಿನಾಂಕ].\n2. [ತೆರಿಗೆ ಅವಧಿ] ಯ ವಾಸ್ತವಾಂಶಗಳು: [ಪ್ರತಿ ವಿಷಯಕ್ಕೆ ಉತ್ತರ].\n3. ಹೊಂದಾಣಿಕೆ ಸಾರಾಂಶ: [ವರದಿ ಮಾಡಿದ ಮೊತ್ತ, ವ್ಯತ್ಯಾಸ ಮತ್ತು ವಿವರಣೆ].\n4. ಪೂರಕ ದಾಖಲೆಗಳು: [ಲಗತ್ತುಗಳ ಪಟ್ಟಿ ಮತ್ತು ಸಲ್ಲಿಕೆ ಅಥವಾ ಪಾವತಿ ಉಲ್ಲೇಖಗಳು].\n5. ವಿನಂತಿ: [ಕೋರಿದ ಫಲಿತಾಂಶ ಮತ್ತು ಅನ್ವಯಿಸಿದರೆ ವೈಯಕ್ತಿಕ ವಿಚಾರಣೆಗೆ ವಿನಂತಿ].",
};

export function noticeGuidance(type: NoticeType, lang: Lang) {
  const [title, meaning, risk, route] = copy[lang][type];
  const { severity, docs } = forms[type];
  return {
    title, meaning, risk, route, severity,
    checklist: docs.map(key => ({ key, label: documents[lang][key] })),
    outline: `${type === "unknown" ? title : type + " · " + title}\n\n${outline[lang]}\n\n${NOTICE_REVIEW[lang]}`,
  };
}
