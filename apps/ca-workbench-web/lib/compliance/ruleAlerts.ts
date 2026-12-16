import type { Client } from "../mock.ts";
import type { Lang } from "../ownerText.ts";
import { whatsAppLink } from "../ewbDriver.ts";
import { addMonths } from "./dates.ts";
import { GST_RULE_IDS, gstRuleAt, gstToday, type GstRuleId } from "./rules.ts";

type FilingRecord = Pick<Client, "filed" | "deadline">;
type Impact = keyof typeof impactText;
type Translation = Record<Lang, string>;

export const GST_RULE_TEXT: Record<GstRuleId, { title: Translation; before: Translation; changed: Translation }> = {
  rates: {
    title: { en: "GST rate rationalisation", hi: "GST दरों में बदलाव", kn: "GST ದರಗಳ ಪರಿಷ್ಕರಣೆ" },
    before: {
      en: "Use the GST rate schedule that applied on the bill date before the 2025 change.",
      hi: "2025 के बदलाव से पहले की बिल तारीख पर लागू GST दर सूची देखें।",
      kn: "2025ರ ಬದಲಾವಣೆಗೂ ಮುಂಚಿನ ಬಿಲ್ ದಿನಾಂಕಕ್ಕೆ ಅನ್ವಯಿಸಿದ GST ದರಪಟ್ಟಿಯನ್ನು ನೋಡಿ।",
    },
    changed: {
      en: "GST rates changed under Notification 9/2025-Central Tax (Rate), dated 17 September 2025. The schedule was amended later.",
      hi: "17 सितंबर 2025 की अधिसूचना 9/2025-केंद्रीय कर (दर) से GST दरें बदलीं। दर सूची में बाद में संशोधन हुआ।",
      kn: "17 ಸೆಪ್ಟೆಂಬರ್ 2025ರ ಅಧಿಸೂಚನೆ 9/2025-ಕೇಂದ್ರ ತೆರಿಗೆ (ದರ) ಅಡಿಯಲ್ಲಿ GST ದರಗಳು ಬದಲಾಗಿವೆ. ದರಪಟ್ಟಿಗೆ ನಂತರ ತಿದ್ದುಪಡಿಯಾಗಿದೆ.",
    },
  },
  einvoice: {
    title: { en: "E-invoice reporting deadline", hi: "ई-इनवॉइस रिपोर्ट करने की समय सीमा", kn: "ಇ-ಇನ್ವಾಯ್ಸ್ ವರದಿ ಮಾಡುವ ಗಡುವು" },
    before: {
      en: "The 30-day IRP reporting limit applied from Rs 100 crore in annual turnover.",
      hi: "IRP पर रिपोर्ट करने की 30 दिन की सीमा ₹100 करोड़ या उससे अधिक के सालाना कारोबार पर लागू थी।",
      kn: "ವಾರ್ಷಿಕ ವಹಿವಾಟು ₹100 ಕೋಟಿ ಅಥವಾ ಹೆಚ್ಚು ಇದ್ದವರಿಗೆ IRPಯಲ್ಲಿ ವರದಿ ಮಾಡಲು 30 ದಿನಗಳ ಮಿತಿ ಅನ್ವಯಿಸುತ್ತಿತ್ತು.",
    },
    changed: {
      en: "Businesses with annual turnover of Rs 10 crore or more cannot report e-invoices older than 30 days on the IRP. The limit previously applied from Rs 100 crore.",
      hi: "₹10 करोड़ या उससे अधिक के सालाना कारोबार वाले व्यवसाय IRP पर 30 दिन से पुराने ई-इनवॉइस रिपोर्ट नहीं कर सकते। पहले यह सीमा ₹100 करोड़ से लागू थी।",
      kn: "ವಾರ್ಷಿಕ ವಹಿವಾಟು ₹10 ಕೋಟಿ ಅಥವಾ ಹೆಚ್ಚು ಇರುವ ವ್ಯವಹಾರಗಳು 30 ದಿನಗಳಿಗಿಂತ ಹಳೆಯ ಇ-ಇನ್ವಾಯ್ಸ್‌ಗಳನ್ನು IRPಯಲ್ಲಿ ವರದಿ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ. ಈ ಮಿತಿ ಹಿಂದೆ ₹100 ಕೋಟಿಯಿಂದ ಅನ್ವಯಿಸುತ್ತಿತ್ತು.",
    },
  },
  returns: {
    title: { en: "Three-year GST return filing limit", hi: "GST रिटर्न दाखिल करने की तीन साल की सीमा", kn: "GST ರಿಟರ್ನ್ ಸಲ್ಲಿಸಲು ಮೂರು ವರ್ಷದ ಮಿತಿ" },
    before: {
      en: "The three-year filing limit under the Finance Act 2023 was not yet in force.",
      hi: "वित्त अधिनियम 2023 की तीन साल की दाखिला सीमा तब लागू नहीं थी।",
      kn: "ಹಣಕಾಸು ಕಾಯ್ದೆ 2023ರ ಮೂರು ವರ್ಷದ ಸಲ್ಲಿಕೆ ಮಿತಿ ಆಗ ಜಾರಿಯಲ್ಲಿರಲಿಲ್ಲ.",
    },
    changed: {
      en: "Under the Finance Act 2023, GST returns cannot be filed more than three years after their due date. The portal block was phased in later in 2025.",
      hi: "वित्त अधिनियम 2023 के तहत GST रिटर्न उसकी अंतिम तारीख के तीन साल बाद दाखिल नहीं किया जा सकता। पोर्टल पर रोक बाद में 2025 में चरणों में लागू हुई।",
      kn: "ಹಣಕಾಸು ಕಾಯ್ದೆ 2023ರ ಪ್ರಕಾರ, ಗಡುವು ಮುಗಿದು ಮೂರು ವರ್ಷ ಕಳೆದ ಮೇಲೆ GST ರಿಟರ್ನ್ ಸಲ್ಲಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ. ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಈ ನಿರ್ಬಂಧವನ್ನು ನಂತರ 2025ರಲ್ಲಿ ಹಂತ ಹಂತವಾಗಿ ಜಾರಿಗೆ ತರಲಾಯಿತು.",
    },
  },
};

const impactText = {
  rates: {
    en: "This may affect you because we don’t have the tax classification of what you sell. Check the current schedule for your goods or services.",
    hi: "इसका असर आप पर हो सकता है क्योंकि आपके सामान या सेवाओं का कर वर्ग हमारे पास नहीं है। अपने सामान या सेवाओं के लिए मौजूदा दर सूची देखें।",
    kn: "ನೀವು ಮಾರುವ ಸರಕು ಅಥವಾ ಸೇವೆಗಳ ತೆರಿಗೆ ವರ್ಗ ನಮ್ಮ ಬಳಿ ಇಲ್ಲದ ಕಾರಣ ಇದು ನಿಮಗೆ ಅನ್ವಯಿಸಬಹುದು. ನಿಮ್ಮ ಸರಕು ಅಥವಾ ಸೇವೆಗಳಿಗೆ ಈಗಿನ ದರಪಟ್ಟಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.",
  },
  einvoice: {
    en: "This may affect you because we don’t have your annual turnover. Check it with your CA. If the limit applies, report e-invoices within 30 days.",
    hi: "इसका असर आप पर हो सकता है क्योंकि आपके सालाना कारोबार की जानकारी हमारे पास नहीं है। अपने CA से कारोबार की रकम जाँचें। सीमा लागू हो तो 30 दिनों के भीतर ई-इनवॉइस रिपोर्ट करें।",
    kn: "ನಿಮ್ಮ ವಾರ್ಷಿಕ ವಹಿವಾಟಿನ ಮಾಹಿತಿ ನಮ್ಮ ಬಳಿ ಇಲ್ಲದ ಕಾರಣ ಇದು ನಿಮಗೆ ಅನ್ವಯಿಸಬಹುದು. ನಿಮ್ಮ CA ಜೊತೆ ವಹಿವಾಟಿನ ಮೊತ್ತವನ್ನು ಪರಿಶೀಲಿಸಿ. ಮಿತಿ ಅನ್ವಯಿಸಿದರೆ, 30 ದಿನಗಳ ಒಳಗೆ ಇ-ಇನ್ವಾಯ್ಸ್‌ಗಳನ್ನು ವರದಿ ಮಾಡಿ.",
  },
  returns: {
    en: "This may affect you because we don’t have your full filing history. Check the GST portal for unfiled returns and their due dates.",
    hi: "इसका असर आप पर हो सकता है क्योंकि आपके सभी रिटर्न का रिकॉर्ड हमारे पास नहीं है। GST पोर्टल पर बाकी रिटर्न और उनकी अंतिम तारीखें देखें।",
    kn: "ನಿಮ್ಮ ಎಲ್ಲ ರಿಟರ್ನ್‌ಗಳ ಸಲ್ಲಿಕೆ ಮಾಹಿತಿ ನಮ್ಮ ಬಳಿ ಇಲ್ಲದ ಕಾರಣ ಇದು ನಿಮಗೆ ಅನ್ವಯಿಸಬಹುದು. ಸಲ್ಲಿಸದ ರಿಟರ್ನ್‌ಗಳು ಮತ್ತು ಅವುಗಳ ಗಡುವನ್ನು GST ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ.",
  },
  open: {
    en: "This affects you because your record shows an unfiled return. Check its due date and file it before the three-year limit.",
    hi: "इसका असर आप पर है क्योंकि आपके रिकॉर्ड में एक रिटर्न बाकी है। उसकी अंतिम तारीख देखें और तीन साल की सीमा से पहले उसे दाखिल करें।",
    kn: "ನಿಮ್ಮ ದಾಖಲೆಯಲ್ಲಿ ಸಲ್ಲಿಸದ ರಿಟರ್ನ್ ಇರುವುದರಿಂದ ಇದು ನಿಮಗೆ ಅನ್ವಯಿಸುತ್ತದೆ. ಅದರ ಗಡುವನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಮೂರು ವರ್ಷದ ಮಿತಿ ಮುಗಿಯುವ ಮೊದಲು ಸಲ್ಲಿಸಿ.",
  },
  expired: {
    en: "This affects you because your record shows an unfiled return past the three-year limit. Ask your CA to verify its status and advise you.",
    hi: "इसका असर आप पर है क्योंकि आपके रिकॉर्ड में एक बाकी रिटर्न तीन साल की सीमा पार कर चुका है। अपने CA से उसकी स्थिति जाँचने और आगे की सलाह देने को कहें।",
    kn: "ನಿಮ್ಮ ದಾಖಲೆಯಲ್ಲಿ ಮೂರು ವರ್ಷದ ಮಿತಿ ಮೀರಿದ ಸಲ್ಲಿಸದ ರಿಟರ್ನ್ ಇರುವುದರಿಂದ ಇದು ನಿಮಗೆ ಅನ್ವಯಿಸುತ್ತದೆ. ಅದರ ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ ಸಲಹೆ ನೀಡಲು ನಿಮ್ಮ CA ಅವರನ್ನು ಕೇಳಿ.",
  },
} satisfies Record<string, Translation>;

export function gstRuleChanges(asOf = gstToday()) {
  return GST_RULE_IDS.flatMap(id => {
    const version = gstRuleAt(id, asOf);
    return version?.effective_from ? [{ id, date: version.effective_from, source: version.source }] : [];
  });
}

function impactFor(id: GstRuleId, client: FilingRecord | undefined, asOf: string): Impact {
  // The client record has one return, no sales tax codes or annual turnover.
  if (id !== "returns" || !client || client.filed || client.deadline >= asOf) return id;
  const years = gstRuleAt("returns", asOf)?.value.maximumYearsAfterDue;
  if (years == null) return id;
  return asOf > addMonths(client.deadline, years * 12) ? "expired" : "open";
}

export function affectedClients<T extends FilingRecord>(id: GstRuleId, clients: readonly T[], asOf = gstToday()) {
  const affected: T[] = [], possible: T[] = [];
  if (!gstRuleAt(id, asOf)?.effective_from) return { affected, possible };
  for (const client of clients) {
    const impact = impactFor(id, client, asOf);
    (impact === "open" || impact === "expired" ? affected : possible).push(client);
  }
  return { affected, possible };
}

export function ownerGstAlerts(client: FilingRecord | undefined, lang: Lang, asOf = gstToday()) {
  return gstRuleChanges(asOf).map(({ id, date }) => ({
    id: `${id}/${date}`, date, title: GST_RULE_TEXT[id].title[lang],
    message: `${GST_RULE_TEXT[id].changed[lang]} ${impactText[impactFor(id, client, asOf)][lang]}`,
  }));
}

export function ownerGstWhatsAppLink(id: GstRuleId, client: FilingRecord, lang: Lang, phone: string, asOf = gstToday()) {
  const alert = ownerGstAlerts(client, lang, asOf).find(alert => alert.id.startsWith(`${id}/`));
  return alert ? whatsAppLink(phone, alert.message) : null;
}
