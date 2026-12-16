import type { Guide, Step, Tri, ValueKey } from "./types.ts";

const login: Tri = ["Keep your own login and OTP phone ready. Never share the OTP.",
  "अपना लॉगिन और OTP वाला फोन रखें। OTP किसी को न दें।",
  "ನಿಮ್ಮ ಲಾಗಿನ್ ಮತ್ತು OTP ಬರುವ ಫೋನ್ ಸಿದ್ಧವಿರಲಿ. OTP ಯಾರಿಗೂ ಕೊಡಬೇಡಿ."];
const pending = { verified: false, lastVerified: null, videos: [] };
const income = { ...pending, portal: "incometax", portalUrl: "https://www.incometax.gov.in/", appliesTo: "AY 2026-27" } as const;
const gst = { ...pending, portal: "gst", portalUrl: "https://www.gst.gov.in/" } as const;
const eligibility: Tri = ["Confirm form eligibility, income limits and tax regime on the portal or with a CA.",
  "फॉर्म की पात्रता, आय सीमा और कर व्यवस्था पोर्टल या CA से जाँचें।",
  "ಫಾರ್ಮಿನ ಅರ್ಹತೆ, ಆದಾಯ ಮಿತಿ ಮತ್ತು ತೆರಿಗೆ ಪದ್ಧತಿಯನ್ನು ಪೋರ್ಟಲ್ ಅಥವಾ CA ಬಳಿ ಖಚಿತಪಡಿಸಿ."];

function step(portalPath: Tri, fieldLabel: string, explain: Tri, mistake: Tri, value?: ValueKey): Step {
  return { portalPath, fieldLabel, explain, mistake, ...(value ? { value } : {}) };
}

const gross: Tri = ["Gross Total Income", "सकल कुल आय", "ಒಟ್ಟು ಆದಾಯ"];
function startITR(form: string) {
  return [
    step(["e-File > Income Tax Returns > File Income Tax Return", "ई-फाइल > आयकर रिटर्न > रिटर्न भरें", "ಇ-ಫೈಲ್ > ಆದಾಯ ತೆರಿಗೆ ರಿಟರ್ನ್ > ರಿಟರ್ನ್ ಸಲ್ಲಿಸಿ"], "Assessment Year",
      [`Choose AY 2026-27, Online, your status and ${form}.`, `AY 2026-27, ऑनलाइन, अपनी श्रेणी और ${form} चुनें।`, `AY 2026-27, ಆನ್‌ಲೈನ್, ನಿಮ್ಮ ವರ್ಗ ಮತ್ತು ${form} ಆರಿಸಿ.`],
      ["Don’t select the earning year instead of AY.", "AY की जगह कमाई का साल न चुनें।", "AY ಬದಲು ಗಳಿಕೆಯ ವರ್ಷ ಆರಿಸಬೇಡಿ."]),
    step([form + " > Personal Information", form + " > निजी जानकारी", form + " > ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ"], "Personal Information",
      ["Check PAN, bank account, filing section and regime.", "PAN, बैंक खाता, धारा और कर व्यवस्था जाँचें।", "PAN, ಬ್ಯಾಂಕ್ ಖಾತೆ, ಸೆಕ್ಷನ್ ಮತ್ತು ತೆರಿಗೆ ಪದ್ಧತಿ ನೋಡಿ."],
      ["Check the refund account is validated.", "रिफंड खाते का सत्यापन न भूलें।", "ರಿಫಂಡ್ ಖಾತೆಯ ದೃಢೀಕರಣ ಮರೆಯಬೇಡಿ."]),
    step([form + " > Gross Total Income", form + " > सकल कुल आय", form + " > ಒಟ್ಟು ಆದಾಯ"], "Gross Total Income",
      ["Match pre-filled income to AIS and your records. Compare TDS with Form 26AS.",
        "पहले से भरी आय AIS और बही से, TDS फॉर्म 26AS से मिलाएँ।", "ಮೊದಲೇ ತುಂಬಿದ ಆದಾಯವನ್ನು AIS ಮತ್ತು ಲೆಕ್ಕದೊಂದಿಗೆ, TDS ಅನ್ನು ಫಾರ್ಮ್ 26AS ಜೊತೆ ಹೋಲಿಸಿ."],
      ["Resolve differences before confirming.", "फर्क हो तो पहले जाँचें।", "ವ್ಯತ್ಯಾಸವಿದ್ದರೆ ಮೊದಲು ಪರಿಶೀಲಿಸಿ."]),
  ];
}
const interest = step(["Gross Total Income > Income from Other Sources", "सकल कुल आय > अन्य स्रोत", "ಒಟ್ಟು ಆದಾಯ > ಇತರ ಮೂಲಗಳು"], "Income from Other Sources",
  ["Match bank interest to certificates. Split savings and deposit interest in their own rows.",
    "बैंक प्रमाणपत्र से ब्याज मिलाएँ। बचत और जमा का ब्याज अलग भरें।", "ಬ್ಯಾಂಕ್ ಪ್ರಮಾಣಪತ್ರ ನೋಡಿ ಉಳಿತಾಯ ಮತ್ತು ಠೇವಣಿ ಬಡ್ಡಿಯನ್ನು ಪ್ರತ್ಯೇಕವಾಗಿ ತುಂಬಿ."],
  ["Don’t paste a combined amount in each row.", "हर पंक्ति में पूरा जोड़ न डालें।", "ಪ್ರತಿ ಸಾಲಿನಲ್ಲೂ ಒಟ್ಟು ಮೊತ್ತ ಹಾಕಬೇಡಿ."], "bankInterest");
const finishITR = [
  step(["Return Summary > Total Deductions", "रिटर्न सार > कुल कटौती", "ರಿಟರ್ನ್ ಸಾರಾಂಶ > ಒಟ್ಟು ಕಡಿತ"], "Total Deductions",
    ["Enter eligible deductions from your proofs.", "सबूत देखकर योग्य कटौती भरें।", "ದಾಖಲೆ ನೋಡಿ ಅರ್ಹ ಕಡಿತ ತುಂಬಿ."],
    ["Check what your regime allows.", "चुनी व्यवस्था में छूट जाँचें।", "ಆರಿಸಿದ ಪದ್ಧತಿಯಲ್ಲಿ ಸಿಗುವ ಕಡಿತ ನೋಡಿ."]),
  step(["Return Summary > Tax Paid", "रिटर्न सार > चुकाया कर", "ರಿಟರ್ನ್ ಸಾರಾಂಶ > ಪಾವತಿಸಿದ ತೆರಿಗೆ"], "Tax Paid",
    ["Match TDS and challans. Review the tax calculation and settle any balance before preview.",
      "TDS और चालान मिलाएँ। कर का हिसाब देखकर प्रीव्यू से पहले बकाया चुकाएँ।", "TDS ಮತ್ತು ಚಲನ್ ಹೋಲಿಸಿ. ತೆರಿಗೆ ಲೆಕ್ಕ ನೋಡಿ ಪೂರ್ವವೀಕ್ಷಣೆಗೂ ಮೊದಲು ಬಾಕಿ ಕಟ್ಟಿ."],
    ["Don’t add pre-filled challans twice.", "भरा चालान दोबारा न जोड़ें।", "ತುಂಬಿದ ಚಲನ್ ಮತ್ತೆ ಸೇರಿಸಬೇಡಿ."]),
  step(["Preview Return > Proceed to Validation", "रिटर्न देखें > जाँच करें", "ರಿಟರ್ನ್ ನೋಡಿ > ಪರಿಶೀಲಿಸಿ"], "Proceed to Validation",
    ["Review the declaration, validate and fix errors.", "घोषणा पढ़ें, जाँच चलाकर गलतियाँ सुधारें।", "ಘೋಷಣೆ ಓದಿ ಪರಿಶೀಲನೆ ನಡೆಸಿ ತಪ್ಪು ಸರಿಪಡಿಸಿ."],
    ["Preview alone does not submit.", "सिर्फ देखने से रिटर्न जमा नहीं होता।", "ನೋಡಿದರೆ ಮಾತ್ರ ಸಲ್ಲಿಕೆಯಾಗುವುದಿಲ್ಲ."]),
  step(["Proceed to Verification > e-Verify Now", "सत्यापन > अभी ई-सत्यापन", "ದೃಢೀಕರಣ > ಈಗಲೇ ಇ-ದೃಢೀಕರಿಸಿ"], "e-Verify Now",
    ["Choose an available method, complete submission and e-verification. Save the acknowledgement.",
      "उपलब्ध तरीका चुनकर जमा और ई-सत्यापन पूरा करें। रसीद रखें।", "ಲಭ್ಯ ವಿಧಾನ ಆರಿಸಿ ಸಲ್ಲಿಕೆ ಮತ್ತು ಇ-ದೃಢೀಕರಣ ಪೂರ್ಣಗೊಳಿಸಿ. ಸ್ವೀಕೃತಿ ಉಳಿಸಿ."],
    ["Check verification status before leaving.", "बंद करने से पहले सत्यापन की स्थिति देखें।", "ಮುಚ್ಚುವ ಮೊದಲು ದೃಢೀಕರಣ ಸ್ಥಿತಿ ನೋಡಿ."]),
];
const itrNote = "Check AY form eligibility, prefill, regime prompts, summary labels, validation and e-verification order. ";

const itr4: Guide = {
  ...income, id: "itr4", title: ["ITR-4 · Sugam", "ITR-4 · सुगम", "ITR-4 · ಸುಗಮ"],
  whoCanUse: ["Eligible small businesses (44AD) or specified professionals (44ADA) using presumptive income.",
    "अनुमानित आय वाले योग्य छोटे कारोबारी (44AD) या तय पेशों के लोग (44ADA)।", "ಅಂದಾಜು ಆದಾಯ ಬಳಸುವ ಅರ್ಹ ಸಣ್ಣ ವ್ಯಾಪಾರಿಗಳು (44AD) ಅಥವಾ ನಿರ್ದಿಷ್ಟ ವೃತ್ತಿಯವರು (44ADA)."],
  prerequisites: [login, eligibility, ["Bring books, AIS and 26AS. Confirm turnover ceilings, cash share, payment modes and receipt dates with a CA.",
    "बही, AIS और 26AS रखें। बिक्री सीमा, नकद हिस्सा, भुगतान के तरीके और तारीखें CA से जाँचें।",
    "ಲೆಕ್ಕ, AIS ಮತ್ತು 26AS ಇಟ್ಟುಕೊಳ್ಳಿ. ಮಾರಾಟ ಮಿತಿ, ನಗದು ಪಾಲು, ಪಾವತಿ ವಿಧಾನ ಮತ್ತು ದಿನಾಂಕಗಳನ್ನು CA ಬಳಿ ವಿಚಾರಿಸಿ."],
    // incometax.gov.in "How to file ITR-4" manual (read 15 Dec 2026): business income opts out of the default new regime only via Form 10-IEA.
    ["New regime is the default. To use the old regime with business income, file Form 10-IEA before the return due date and keep its acknowledgement number.",
      "नई कर व्यवस्था अपने आप लागू है। कारोबार की आय पर पुरानी व्यवस्था चाहिए तो रिटर्न की आखिरी तारीख से पहले फॉर्म 10-IEA भरें और उसकी पावती संख्या रखें।",
      "ಹೊಸ ತೆರಿಗೆ ಪದ್ಧತಿ ತಾನಾಗಿಯೇ ಅನ್ವಯಿಸುತ್ತದೆ. ವ್ಯಾಪಾರ ಆದಾಯಕ್ಕೆ ಹಳೆಯ ಪದ್ಧತಿ ಬೇಕಿದ್ದರೆ ರಿಟರ್ನ್ ಕೊನೆಯ ದಿನಾಂಕಕ್ಕೂ ಮೊದಲು ಫಾರ್ಮ್ 10-IEA ಸಲ್ಲಿಸಿ ಅದರ ಸ್ವೀಕೃತಿ ಸಂಖ್ಯೆ ಇಟ್ಟುಕೊಳ್ಳಿ."]],
  sourceNote: itrNote + "Check Schedule BP location, receipt buckets, rounding, higher declarations and financial particulars.",
  steps: [...startITR("ITR-4"),
    step(["Schedule BP > 44AD", "अनुसूची BP > 44AD", "ಅನುಸೂಚಿ BP > 44AD"], "Presumptive income under section 44AD",
      ["If applicable, split turnover by receipt mode. Compare the income total and declare higher income where applicable.",
        "लागू हो तो बिक्री भुगतान के तरीके से बाँटें। अनुमान मिलाएँ और लागू होने पर अधिक आय दिखाएँ।", "ಅನ್ವಯಿಸಿದರೆ ಪಾವತಿ ಪ್ರಕಾರ ಮಾರಾಟ ಹಂಚಿ. ಅಂದಾಜು ಹೋಲಿಸಿ ಅಗತ್ಯವಿದ್ದರೆ ಹೆಚ್ಚಿನ ಆದಾಯ ತೋರಿಸಿ."],
      ["Don’t enter profit as turnover.", "मुनाफे को बिक्री न लिखें।", "ಲಾಭವನ್ನು ಮಾರಾಟ ಎಂದು ತುಂಬಬೇಡಿ."], "presumptive44AD"),
    step(["Schedule BP > 44ADA", "अनुसूची BP > 44ADA", "ಅನುಸೂಚಿ BP > 44ADA"], "Presumptive income under section 44ADA",
      ["If applicable, enter gross fees and check presumptive income. Declare higher income if required.",
        "लागू हो तो पूरी फीस भरें और अनुमान जाँचें। ज़रूरत पर अधिक आय दिखाएँ।", "ಅನ್ವಯಿಸಿದರೆ ಒಟ್ಟು ಶುಲ್ಕ ತುಂಬಿ ಅಂದಾಜು ನೋಡಿ. ಅಗತ್ಯವಿದ್ದರೆ ಹೆಚ್ಚಿನ ಆದಾಯ ತೋರಿಸಿ."],
      ["Don’t deduct expenses from gross fees.", "पूरी फीस से खर्च न घटाएँ।", "ಒಟ್ಟು ಶುಲ್ಕದಿಂದ ಖರ್ಚು ಕಳೆಯಬೇಡಿ."], "presumptive44ADA"),
    step(["Schedule BP > Financial Particulars", "अनुसूची BP > वित्तीय विवरण", "ಅನುಸೂಚಿ BP > ಹಣಕಾಸು ವಿವರ"], "Financial Particulars",
      ["Fill required closing balances from books.", "बही से साल के अंत के ज़रूरी शेष भरें।", "ಲೆಕ್ಕದಿಂದ ವರ್ಷದ ಕೊನೆಯ ಅಗತ್ಯ ಶಿಲ್ಕು ತುಂಬಿ."],
      ["Use closing stock, not annual purchases.", "अंत का स्टॉक भरें, साल की खरीद नहीं।", "ವರ್ಷದ ಖರೀದಿ ಬದಲು ಕೊನೆಯ ದಾಸ್ತಾನು ತುಂಬಿ."]),
    interest, step(gross, "Gross Total Income",
      ["Enter remaining income under the right heads. Compare the total only if all applicable amounts are included.",
        "बाकी आय सही मद में भरें। सभी रकम शामिल हों तभी जोड़ मिलाएँ।", "ಉಳಿದ ಆದಾಯ ಸರಿಯಾದ ವಿಭಾಗದಲ್ಲಿ ತುಂಬಿ. ಎಲ್ಲ ಮೊತ್ತ ಸೇರಿದ್ದರೆ ಮಾತ್ರ ಒಟ್ಟು ಹೋಲಿಸಿ."],
      ["Higher declared profits change the total.", "अधिक मुनाफा दिखाने पर जोड़ बदलेगा।", "ಹೆಚ್ಚಿನ ಲಾಭ ತೋರಿಸಿದರೆ ಒಟ್ಟು ಬದಲಾಗುತ್ತದೆ."], "grossTotalIncome"),
    ...finishITR],
};

const itr1: Guide = {
  ...income, id: "itr1", title: ["ITR-1 · Sahaj", "ITR-1 · सहज", "ITR-1 · ಸಹಜ"],
  whoCanUse: ["Eligible residents with salary, interest or one house. For two houses confirm AY eligibility first.",
    "वेतन, ब्याज या एक मकान वाले पात्र निवासी। दो मकान हों तो पहले इस AY की पात्रता जाँचें।",
    "ಸಂಬಳ, ಬಡ್ಡಿ ಅಥವಾ ಒಂದು ಮನೆ ಇರುವ ಅರ್ಹ ನಿವಾಸಿಗಳು. ಎರಡು ಮನೆಗಳಿದ್ದರೆ ಮೊದಲು ಈ AY ಅರ್ಹತೆ ನೋಡಿ."],
  prerequisites: [login, eligibility, ["Keep Form 16, AIS, 26AS, rent and interest records ready.", "फॉर्म 16, AIS, 26AS, किराए और ब्याज का हिसाब रखें।", "ಫಾರ್ಮ್ 16, AIS, 26AS, ಬಾಡಿಗೆ ಮತ್ತು ಬಡ್ಡಿ ದಾಖಲೆ ಇಡಿ."]],
  sourceNote: itrNote + "Especially verify two-house eligibility, separate house rows and interest categories.",
  steps: [...startITR("ITR-1"),
    step(gross, "Income from Salary",
      ["Check each employer’s gross salary and allowances against Form 16.", "हर नौकरी का कुल वेतन और भत्ते फॉर्म 16 से मिलाएँ।", "ಪ್ರತಿ ಉದ್ಯೋಗದ ಒಟ್ಟು ಸಂಬಳ ಮತ್ತು ಭತ್ಯೆ ಫಾರ್ಮ್ 16 ಜೊತೆ ಹೋಲಿಸಿ."],
      ["Don’t use take-home pay.", "हाथ में आया वेतन न भरें।", "ಕೈಗೆ ಬಂದ ಸಂಬಳ ತುಂಬಬೇಡಿ."]),
    step(gross, "Income from House Property",
      ["Choose occupancy and enter applicable rent and loan interest for each permitted house.",
        "हर अनुमत मकान के लिए उपयोग चुनें और लागू किराया व कर्ज़ का ब्याज भरें।", "ಅನುಮತಿಸಿದ ಪ್ರತಿ ಮನೆಯ ಬಳಕೆ ಆರಿಸಿ ಅನ್ವಯಿಸುವ ಬಾಡಿಗೆ ಮತ್ತು ಸಾಲದ ಬಡ್ಡಿ ತುಂಬಿ."],
      ["Never combine two houses in one row.", "दो मकान एक पंक्ति में न जोड़ें।", "ಎರಡು ಮನೆಗಳನ್ನು ಒಂದೇ ಸಾಲಿನಲ್ಲಿ ಸೇರಿಸಬೇಡಿ."]),
    interest, ...finishITR],
};

const period = "FY 2026-27";
const dashboard: Tri = ["Services > Returns > Returns Dashboard", "सेवाएँ > रिटर्न > रिटर्न डैशबोर्ड", "ಸೇವೆಗಳು > ರಿಟರ್ನ್ > ರಿಟರ್ನ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್"];
const annual: Tri = ["Services > Returns > Annual Return", "सेवाएँ > रिटर्न > सालाना रिटर्न", "ಸೇವೆಗಳು > ರಿಟರ್ನ್ > ವಾರ್ಷಿಕ ರಿಟರ್ನ್"];
function openGST(form: string, yearly = false) {
  return [
    step(yearly ? annual : dashboard, "SEARCH",
      ["Select the financial year and period shown for your filing frequency. Search.",
        "वित्त वर्ष और अपने रिटर्न की अवधि चुनकर खोजें।", "ಹಣಕಾಸು ವರ್ಷ ಮತ್ತು ನಿಮ್ಮ ರಿಟರ್ನ್ ಅವಧಿ ಆರಿಸಿ ಹುಡುಕಿ."],
      ["Check the GSTIN first.", "पहले GSTIN जाँचें।", "ಮೊದಲು GSTIN ನೋಡಿ."]),
    step([(yearly ? annual : dashboard)[0] + " > " + form, (yearly ? annual : dashboard)[1] + " > " + form, (yearly ? annual : dashboard)[2] + " > " + form], "PREPARE ONLINE",
      [`Open ${form}. Check the period on the draft.`, `${form} खोलें। मसौदे की अवधि देखें।`, `${form} ತೆರೆಯಿರಿ. ಕರಡು ಅವಧಿ ನೋಡಿ.`],
      ["Don’t choose a nil return just because no cash is due.", "नकद बकाया शून्य होने पर ही निल रिटर्न न चुनें।", "ನಗದು ಬಾಕಿ ಇಲ್ಲವೆಂದಷ್ಟಕ್ಕೆ ಶೂನ್ಯ ರಿಟರ್ನ್ ಆರಿಸಬೇಡಿ."]),
  ];
}
function finishGST(form: string) {
  return step([form + " > File Return", form + " > रिटर्न भरें", form + " > ರಿಟರ್ನ್ ಸಲ್ಲಿಸಿ"], "Authorised Signatory",
    ["Review the declaration, select the signatory and file using the available DSC or EVC option. Save the ARN.",
      "घोषणा पढ़ें, हस्ताक्षरकर्ता चुनें और उपलब्ध DSC या EVC से भरें। ARN रखें।", "ಘೋಷಣೆ ಓದಿ ಸಹಿದಾರರನ್ನು ಆರಿಸಿ ಲಭ್ಯ DSC ಅಥವಾ EVC ಮೂಲಕ ಸಲ್ಲಿಸಿ. ARN ಉಳಿಸಿ."],
    ["Check filed status. Saving a draft is insufficient.", "जमा होने की स्थिति देखें। मसौदा सहेजना काफी नहीं।", "ಸಲ್ಲಿಕೆ ಸ್ಥಿತಿ ನೋಡಿ. ಕರಡು ಉಳಿಸಿದರೆ ಸಾಲದು."]);
}
const gstNote = "Confirm period selectors, tile and row labels, preview/payment sequence, declaration and signing options. ";
const regular: Tri = ["Regular GST filers with domestic sales.", "देश में बिक्री करने वाले नियमित GST करदाता।", "ದೇಶದಲ್ಲಿ ಮಾರಾಟ ಮಾಡುವ ಸಾಮಾನ್ಯ GST ತೆರಿಗೆದಾರರು."];
const bills: Tri = ["Keep sales bills, credit notes and GSTIN ready.", "बिक्री बिल, क्रेडिट नोट और GSTIN रखें।", "ಮಾರಾಟ ಬಿಲ್, ಕ್ರೆಡಿಟ್ ನೋಟ್ ಮತ್ತು GSTIN ಇಡಿ."];
const gstr3b: Guide = {
  ...gst, id: "gstr3b", appliesTo: period + " · Monthly / Quarterly",
  title: ["GSTR-3B · Tax summary", "GSTR-3B · कर सार", "GSTR-3B · ತೆರಿಗೆ ಸಾರಾಂಶ"],
  whoCanUse: regular, prerequisites: [login, bills, ["Bring GSTR-1, GSTR-2B and purchase bills.", "GSTR-1, GSTR-2B और खरीद बिल रखें।", "GSTR-1, GSTR-2B ಮತ್ತು ಖರೀದಿ ಬಿಲ್ ಇಡಿ."]],
  sourceNote: gstNote + "Check auto-filled fields, edit restrictions, table 4 reversals and actual credit offsets.",
  steps: [...openGST("GSTR-3B"),
    step(["GSTR-3B > 3.1(a)", "GSTR-3B > पंक्ति 3.1(a)", "GSTR-3B > ಸಾಲು 3.1(a)"], "Total Taxable Value",
      ["Match ordinary taxable sales with GSTR-1. Resolve mismatches at source.", "सामान्य कर योग्य बिक्री GSTR-1 से मिलाएँ। फर्क मूल रिकॉर्ड में सुधारें।", "ಸಾಮಾನ್ಯ ತೆರಿಗೆ ಮಾರಾಟ GSTR-1 ಜೊತೆ ಹೋಲಿಸಿ. ವ್ಯತ್ಯಾಸ ಮೂಲ ದಾಖಲೆಯಲ್ಲಿ ಸರಿಪಡಿಸಿ."],
      ["Exclude zero-rated, nil and exempt sales here.", "यहाँ जीरो रेटेड, निल और छूट वाली बिक्री न जोड़ें।", "ಇಲ್ಲಿ ಶೂನ್ಯ ದರ, ನಿಲ್ ಮತ್ತು ವಿನಾಯಿತಿ ಮಾರಾಟ ಸೇರಿಸಬೇಡಿ."], "taxableOutward"),
    step(["GSTR-3B > 3.1(a) > Tax", "GSTR-3B > 3.1(a) > कर", "GSTR-3B > 3.1(a) > ತೆರಿಗೆ"], "Integrated Tax",
      ["Compare IGST, central and state tax with separate bill totals.", "IGST, केंद्रीय और राज्य कर अलग-अलग बिलों के जोड़ से मिलाएँ।", "IGST, ಕೇಂದ್ರ ಮತ್ತು ರಾಜ್ಯ ತೆರಿಗೆಯನ್ನು ಬಿಲ್‌ಗಳ ಪ್ರತ್ಯೇಕ ಮೊತ್ತಕ್ಕೆ ಹೋಲಿಸಿ."],
      ["Never put all three in Integrated Tax.", "तीनों को IGST में न डालें।", "ಮೂರನ್ನೂ IGST ಅಡಿಯಲ್ಲಿ ಹಾಕಬೇಡಿ."], "outputTax"),
    step(["GSTR-3B > 4 > 4(C)", "GSTR-3B > तालिका 4 > 4(C)", "GSTR-3B > ಕೋಷ್ಟಕ 4 > 4(C)"], "Net ITC Available",
      ["Reconcile purchases with GSTR-2B. Check eligible credit after reversals for each head.",
        "खरीद GSTR-2B से मिलाएँ। वापसी घटाकर हर मद की योग्य ITC देखें।", "ಖರೀದಿಯನ್ನು GSTR-2B ಜೊತೆ ಹೋಲಿಸಿ. ಹಿಂಪಡೆದ ನಂತರ ಪ್ರತಿ ತೆರಿಗೆಯ ಅರ್ಹ ITC ನೋಡಿ."],
      ["Don’t claim every entry automatically.", "हर रकम अपने आप योग्य न मानें।", "ಎಲ್ಲ ಮೊತ್ತವೂ ಅರ್ಹ ಎಂದು ಭಾವಿಸಬೇಡಿ."], "eligibleCredit"),
    step(["GSTR-3B > 6.1", "GSTR-3B > तालिका 6.1", "GSTR-3B > ಕೋಷ್ಟಕ 6.1"], "Payment of Tax",
      ["Preview all tables. Check portal offsets, fees and cash due before paying and offsetting.",
        "सभी तालिकाएँ देखें। भुगतान और समायोजन से पहले पोर्टल पर ITC, शुल्क और बकाया देखें।", "ಎಲ್ಲ ಕೋಷ್ಟಕ ನೋಡಿ. ಪಾವತಿ ಮತ್ತು ಹೊಂದಾಣಿಕೆಗೂ ಮೊದಲು ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ITC, ಶುಲ್ಕ ಮತ್ತು ಬಾಕಿ ನೋಡಿ."],
      ["Don’t pay from these estimates. Cross-use of credit can change the balance.", "इन अनुमानों से भुगतान न करें। दूसरी मद की ITC से बकाया बदल सकता है।", "ಈ ಅಂದಾಜಿನಿಂದ ಪಾವತಿಸಬೇಡಿ. ಬೇರೆ ತೆರಿಗೆಯ ITC ಬಳಸಿದರೆ ಬಾಕಿ ಬದಲಾಗಬಹುದು."], "gstr3bTax"),
    finishGST("GSTR-3B")],
};

const gstr1: Guide = {
  ...gst, id: "gstr1", appliesTo: period + " · Monthly / QRMP",
  title: ["GSTR-1 · Sales bills", "GSTR-1 · बिक्री बिल", "GSTR-1 · ಮಾರಾಟ ಬಿಲ್"],
  whoCanUse: regular, prerequisites: [login, bills, ["Under QRMP check optional IFF bills for the first two months before quarterly filing.",
    "QRMP में तिमाही रिटर्न से पहले शुरुआती दो महीनों के वैकल्पिक IFF बिल देखें।", "QRMP ಅಡಿ ತ್ರೈಮಾಸಿಕ ಸಲ್ಲಿಕೆಗೂ ಮೊದಲು ಮೊದಲ ಎರಡು ತಿಂಗಳ ಐಚ್ಛಿಕ IFF ಬಿಲ್ ನೋಡಿ."]],
  sourceNote: gstNote + "Check IFF carry-in, B2C classification limits, HSN and document requirements and summary buttons.",
  steps: [...openGST("GSTR-1"),
    step(["GSTR-1 > B2B Invoices > Add Details", "GSTR-1 > B2B बिल > विवरण जोड़ें", "GSTR-1 > B2B ಬಿಲ್ > ವಿವರ ಸೇರಿಸಿ"], "Recipient GSTIN/UIN",
      ["For registered buyers check existing bills. Add missing buyer GSTIN, bill number, date, place of supply, value and rate.",
        "पंजीकृत ग्राहकों के बिल देखें। छूटे बिल का GSTIN, नंबर, तारीख, आपूर्ति स्थान, रकम और दर भरें।", "ನೋಂದಾಯಿತ ಗ್ರಾಹಕರ ಬಿಲ್ ನೋಡಿ. ಬಿಟ್ಟ ಬಿಲ್‌ಗೆ GSTIN, ಸಂಖ್ಯೆ, ದಿನಾಂಕ, ಪೂರೈಕೆ ಸ್ಥಳ, ಮೊತ್ತ ಮತ್ತು ದರ ತುಂಬಿ."],
      ["Don’t repeat IFF or imported e-invoices.", "IFF या पहले से आए ई-बिल न दोहराएँ।", "IFF ಅಥವಾ ಬಂದಿರುವ ಇ-ಬಿಲ್ ಮತ್ತೆ ಹಾಕಬೇಡಿ."]),
    step(["GSTR-1 > B2C (Others)", "GSTR-1 > B2C (अन्य)", "GSTR-1 > B2C (ಇತರೆ)"], "Taxable Value",
      ["Check current B2C Large rules first. Group remaining applicable consumer sales by place and rate.",
        "पहले B2C Large नियम देखें। बाकी लागू खुदरा बिक्री स्थान और दर से जोड़ें।", "ಮೊದಲು B2C Large ನಿಯಮ ನೋಡಿ. ಉಳಿದ ಅನ್ವಯಿಸುವ ಚಿಲ್ಲರೆ ಮಾರಾಟ ಸ್ಥಳ ಮತ್ತು ದರ ಪ್ರಕಾರ ಸೇರಿಸಿ."],
      ["Report qualifying large bills separately.", "बड़े योग्य बिल अलग दिखाएँ।", "ಅರ್ಹ ದೊಡ್ಡ ಬಿಲ್ ಪ್ರತ್ಯೇಕವಾಗಿ ತೋರಿಸಿ."]),
    step(["GSTR-1 > 9B", "GSTR-1 > तालिका 9B", "GSTR-1 > ಕೋಷ್ಟಕ 9B"], "Credit/Debit Notes (Registered)",
      ["Add applicable registered customer notes with date, number and tax.", "पंजीकृत ग्राहक के लागू नोट तारीख, नंबर और कर सहित भरें।", "ನೋಂದಾಯಿತ ಗ್ರಾಹಕರ ಅನ್ವಯಿಸುವ ನೋಟಿನ ದಿನಾಂಕ, ಸಂಖ್ಯೆ ಮತ್ತು ತೆರಿಗೆ ತುಂಬಿ."],
      ["Check credit versus debit.", "क्रेडिट और डेबिट न बदलें।", "ಕ್ರೆಡಿಟ್ ಮತ್ತು ಡೆಬಿಟ್ ಅದಲುಬದಲು ಮಾಡಬೇಡಿ."]),
    step(["GSTR-1 > 12", "GSTR-1 > तालिका 12", "GSTR-1 > ಕೋಷ್ಟಕ 12"], "HSN-wise summary of outward supplies",
      ["Match applicable HSN totals and complete document details in table 13.", "HSN का जोड़ मिलाएँ और तालिका 13 में दस्तावेज़ भरें।", "HSN ಮೊತ್ತ ಹೋಲಿಸಿ ಕೋಷ್ಟಕ 13ರಲ್ಲಿ ದಾಖಲೆ ವಿವರ ತುಂಬಿ."],
      ["Check cancelled bill counts too.", "रद्द बिलों की गिनती न भूलें।", "ರದ್ದಾದ ಬಿಲ್ ಎಣಿಕೆ ಮರೆಯಬೇಡಿ."]),
    step(["GSTR-1 > Summary", "GSTR-1 > सारांश", "GSTR-1 > ಸಾರಾಂಶ"], "GENERATE SUMMARY",
      ["Generate and review totals against sales books before filing.", "सार बनाकर जमा करने से पहले बिक्री बही से मिलाएँ।", "ಸಾರಾಂಶ ತಯಾರಿಸಿ ಸಲ್ಲಿಸುವ ಮೊದಲು ಮಾರಾಟ ಲೆಕ್ಕಕ್ಕೆ ಹೋಲಿಸಿ."],
      ["Refresh after edits.", "बदलाव के बाद फिर सार बनाएँ।", "ತಿದ್ದುಪಡಿ ನಂತರ ಮತ್ತೆ ಸಾರಾಂಶ ರಚಿಸಿ."]),
    finishGST("GSTR-1")],
};

const composition: Tri = ["GST composition taxpayers with one confirmed rate.", "एक तय दर वाले GST कंपोज़िशन करदाता।", "ಒಂದೇ ಖಚಿತ ದರದ GST ಕಾಂಪೊಸಿಷನ್ ತೆರಿಗೆದಾರರು."];
const rate: Tri = ["Confirm the applicable turnover base and combined rate with your CA.", "लागू बिक्री और कुल दर CA से जाँचें।", "ಅನ್ವಯಿಸುವ ಮಾರಾಟದ ಮೊತ್ತ ಮತ್ತು ಒಟ್ಟು ದರ CA ಬಳಿ ಖಚಿತಪಡಿಸಿ."];
const taxWarning: Tri = ["Compare only. Never paste combined tax into one tax head.",
  "सिर्फ मिलाएँ। पूरा कर किसी एक मद में न डालें।", "ಹೋಲಿಕೆಗೆ ಮಾತ್ರ. ಒಟ್ಟು ತೆರಿಗೆ ಒಂದೇ ವಿಭಾಗಕ್ಕೆ ಹಾಕಬೇಡಿ."];
const cmp08: Guide = {
  ...gst, id: "cmp08", appliesTo: period + " · Quarterly",
  title: ["CMP-08 · Quarterly payment", "CMP-08 · तिमाही भुगतान", "CMP-08 · ತ್ರೈಮಾಸಿಕ ಪಾವತಿ"],
  whoCanUse: composition, prerequisites: [login, bills, rate],
  sourceNote: gstNote + "Check table 3 sales base, separate tax columns, reverse charge and cash ledger controls.",
  steps: [...openGST("CMP-08"),
    step(["CMP-08 > 3 > 1", "CMP-08 > तालिका 3 > 1", "CMP-08 > ಕೋಷ್ಟಕ 3 > 1"], "Outward supplies (including exempt supplies)",
      ["Enter quarterly supplies per portal instructions. Compare tax across the separate columns.",
        "पोर्टल के अनुसार तिमाही बिक्री भरें। अलग कॉलम का कर जोड़कर मिलाएँ।", "ಪೋರ್ಟಲ್ ಸೂಚನೆಯಂತೆ ತ್ರೈಮಾಸಿಕ ಮಾರಾಟ ತುಂಬಿ. ಪ್ರತ್ಯೇಕ ಕಾಲಂ ತೆರಿಗೆ ಸೇರಿಸಿ ಹೋಲಿಸಿ."], taxWarning, "compositionTax"),
    step(["CMP-08 > 3 > 2", "CMP-08 > तालिका 3 > 2", "CMP-08 > ಕೋಷ್ಟಕ 3 > 2"], "Inward supplies attracting reverse charge including import of services",
      ["Check purchases liable to reverse charge and enter applicable tax separately.", "रिवर्स चार्ज वाली खरीद देखकर लागू कर अलग भरें।", "ರಿವರ್ಸ್ ಚಾರ್ಜ್ ಖರೀದಿ ನೋಡಿ ಅನ್ವಯಿಸುವ ತೆರಿಗೆ ಪ್ರತ್ಯೇಕವಾಗಿ ತುಂಬಿ."],
      ["Don’t apply the sales rate here.", "यहाँ बिक्री की दर न लगाएँ।", "ಇಲ್ಲಿ ಮಾರಾಟ ದರ ಬಳಸಬೇಡಿ."]),
    step(["CMP-08 > 3", "CMP-08 > तालिका 3", "CMP-08 > ಕೋಷ್ಟಕ 3"], "Tax and interest payable",
      ["Preview tax and interest. Check cash ledger funds and complete payment on the portal.", "कर और ब्याज देखें। नकद खाते का शेष जाँचकर पोर्टल पर भुगतान करें।", "ತೆರಿಗೆ ಮತ್ತು ಬಡ್ಡಿ ನೋಡಿ. ನಗದು ಖಾತೆ ಶಿಲ್ಕು ಪರಿಶೀಲಿಸಿ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಪಾವತಿಸಿ."],
      ["A challan alone does not file the statement.", "सिर्फ चालान से विवरण जमा नहीं होता।", "ಚಲನ್ ಮಾತ್ರದಿಂದ ವಿವರ ಸಲ್ಲಿಕೆಯಾಗುವುದಿಲ್ಲ."]),
    finishGST("CMP-08")],
};

const gstr4: Guide = {
  ...gst, id: "gstr4", appliesTo: period + " · Annual",
  title: ["GSTR-4 · Annual return", "GSTR-4 · सालाना रिटर्न", "GSTR-4 · ವಾರ್ಷಿಕ ರಿಟರ್ನ್"],
  whoCanUse: composition, prerequisites: [login, bills, rate, ["Keep quarterly CMP-08 statements and purchase bills.", "तिमाही CMP-08 और खरीद बिल रखें।", "ತ್ರೈಮಾಸಿಕ CMP-08 ಮತ್ತು ಖರೀದಿ ಬಿಲ್ ಇಡಿ."]],
  sourceNote: gstNote + "Verify annual route, table 4 categories, CMP-08 auto-fill in 5, table 6 rate rows and table 8 settlement.",
  steps: [...openGST("GSTR-4", true),
    step(["GSTR-4 > 4A", "GSTR-4 > तालिका 4A", "GSTR-4 > ಕೋಷ್ಟಕ 4A"], "GSTIN of supplier",
      ["Enter registered purchases without reverse charge by supplier. Review other purchase categories in table 4.",
        "बिना रिवर्स चार्ज की पंजीकृत खरीद सप्लायर के हिसाब से भरें। तालिका 4 में बाकी श्रेणियाँ देखें।", "ರಿವರ್ಸ್ ಚಾರ್ಜ್ ಇಲ್ಲದ ನೋಂದಾಯಿತ ಖರೀದಿ ಪೂರೈಕೆದಾರರ ಪ್ರಕಾರ ತುಂಬಿ. ಕೋಷ್ಟಕ 4ರಲ್ಲಿ ಉಳಿದ ವರ್ಗ ನೋಡಿ."],
      ["Keep reverse charge purchases separate.", "रिवर्स चार्ज वाली खरीद अलग रखें।", "ರಿವರ್ಸ್ ಚಾರ್ಜ್ ಖರೀದಿ ಪ್ರತ್ಯೇಕ ಇಡಿ."]),
    step(["GSTR-4 > 5", "GSTR-4 > तालिका 5", "GSTR-4 > ಕೋಷ್ಟಕ 5"], "Summary of self-assessed liability as per FORM GST CMP-08",
      ["Match each quarter with filed CMP-08 statements.", "हर तिमाही जमा CMP-08 से मिलाएँ।", "ಪ್ರತಿ ತ್ರೈಮಾಸಿಕ ಸಲ್ಲಿಸಿದ CMP-08 ಜೊತೆ ಹೋಲಿಸಿ."],
      ["Don’t add the quarterly totals again.", "तिमाही जोड़ फिर न डालें।", "ತ್ರೈಮಾಸಿಕ ಮೊತ್ತ ಮತ್ತೆ ಸೇರಿಸಬೇಡಿ."]),
    step(["GSTR-4 > 6", "GSTR-4 > तालिका 6", "GSTR-4 > ಕೋಷ್ಟಕ 6"], "Taxable value",
      ["Enter annual sales in applicable rate rows. Compare sales tax separately from reverse charge.",
        "सालाना बिक्री सही दर की पंक्ति में भरें। बिक्री कर रिवर्स चार्ज से अलग मिलाएँ।", "ವಾರ್ಷಿಕ ಮಾರಾಟ ಸರಿಯಾದ ದರದ ಸಾಲಿನಲ್ಲಿ ತುಂಬಿ. ಮಾರಾಟ ತೆರಿಗೆ ರಿವರ್ಸ್ ಚಾರ್ಜ್‌ನಿಂದ ಪ್ರತ್ಯೇಕವಾಗಿ ಹೋಲಿಸಿ."], taxWarning, "compositionTax"),
    step(["GSTR-4 > 8", "GSTR-4 > तालिका 8", "GSTR-4 > ಕೋಷ್ಟಕ 8"], "Tax, interest, late fee payable and paid",
      ["Preview the return. Reconcile previous payments, interest and fees before settling any balance.",
        "रिटर्न देखें। बकाया चुकाने से पहले पुराने भुगतान, ब्याज और शुल्क मिलाएँ।", "ರಿಟರ್ನ್ ನೋಡಿ. ಬಾಕಿ ಪಾವತಿಗೂ ಮೊದಲು ಹಿಂದಿನ ಪಾವತಿ, ಬಡ್ಡಿ ಮತ್ತು ಶುಲ್ಕ ಹೋಲಿಸಿ."],
      ["Don’t pay the full annual estimate again.", "साल का पूरा अनुमान फिर न चुकाएँ।", "ವಾರ್ಷಿಕ ಅಂದಾಜು ಮತ್ತೆ ಪಾವತಿಸಬೇಡಿ."]),
    finishGST("GSTR-4")],
};

export const guides: Guide[] = [itr4, itr1, gstr3b, gstr1, cmp08, gstr4];
