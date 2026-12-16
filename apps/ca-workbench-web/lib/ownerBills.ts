import { formatMoney } from "./money.ts";
import type { Lang } from "./ownerText.ts";

/** The fields of a received bill this summary needs (see components/ReceivedBills). */
export type OwnerBill = {
  supplier_name: string | null; taxable_value: string; cgst_amt: string; sgst_amt: string; igst_amt: string;
  itc_eligibility: string | null; gstr2b_match_status: string | null; review_flags: string[];
};

const paise = (value: string) => Math.round(Number(value) * 100);
const tax = (bill: OwnerBill) => paise(bill.cgst_amt) + paise(bill.sgst_amt) + paise(bill.igst_amt);
const sum = (bills: OwnerBill[], value: (bill: OwnerBill) => number) => bills.reduce((total, bill) => total + value(bill), 0);

/** Where the owner's GST money stands, from the bills they sent. Amounts in paise. */
export function billTotals(bills: OwnerBill[]) {
  const usable = bills.filter(bill => bill.itc_eligibility === "ELIGIBLE" && !bill.review_flags.length);
  const matched = usable.filter(bill => bill.gstr2b_match_status === "EXACT" || bill.gstr2b_match_status === "FUZZY");
  const held = usable.filter(bill => bill.gstr2b_match_status === "MISMATCH" || bill.gstr2b_match_status === "MISSING_2B");
  const lost = bills.filter(bill => bill.itc_eligibility === "BLOCKED_17_5" || bill.itc_eligibility === "INELIGIBLE");
  return {
    count: bills.length, taxable: sum(bills, bill => paise(bill.taxable_value)), gst: sum(bills, tax),
    ready: sum(matched, tax), held: sum(held, tax), unchecked: sum(usable.filter(bill => !bill.gstr2b_match_status), tax),
    lost: sum(lost, tax), toCheck: bills.filter(bill => bill.itc_eligibility === null).length,
    heldSuppliers: [...new Set(held.map(bill => bill.supplier_name || "a supplier"))],
  };
}

/** One short sentence per fact, in the owner's language; facts that are zero are left out. */
export function billSummary(bills: OwnerBill[], lang: Lang): string[] {
  const t = billTotals(bills), m = formatMoney, who = t.heldSuppliers.join(", ");
  const lines = {
    en: [
      `You sent ${t.count} bills worth ${m(t.taxable)} and paid ${m(t.gst)} GST on them.`,
      t.ready && `${m(t.ready)} of that GST comes back to you as credit. Your suppliers have filed these bills.`,
      t.held && `${m(t.held)} is on hold until ${who} file their bills correctly.`,
      t.unchecked && `${m(t.unchecked)} will be confirmed when your CA matches this month's GSTR-2B.`,
      t.lost && `${m(t.lost)} cannot be claimed back: the law blocks it, or the bill has no valid GST number.`,
      t.toCheck && `${t.toCheck} bill${t.toCheck === 1 ? " is" : "s are"} with your CA to check.`,
    ],
    hi: [
      `आपने ${t.count} बिल भेजे, कुल ${m(t.taxable)} के, और उन पर ${m(t.gst)} GST दिया।`,
      t.ready && `इसमें से ${m(t.ready)} GST आपको क्रेडिट के रूप में वापस मिलेगा। आपके सप्लायरों ने ये बिल फ़ाइल कर दिए हैं।`,
      t.held && `${m(t.held)} तब तक रुका है जब तक ${who} अपने बिल सही से फ़ाइल नहीं करते।`,
      t.unchecked && `${m(t.unchecked)} की पुष्टि तब होगी जब आपके CA इस महीने का GSTR-2B मिलाएँगे।`,
      t.lost && `${m(t.lost)} वापस नहीं मिल सकता: कानून इसे रोकता है, या बिल पर सही GST नंबर नहीं है।`,
      t.toCheck && `${t.toCheck} बिल आपके CA जाँच रहे हैं।`,
    ],
    kn: [
      `ನೀವು ${m(t.taxable)} ಮೌಲ್ಯದ ${t.count} ಬಿಲ್‌ಗಳನ್ನು ಕಳುಹಿಸಿದ್ದೀರಿ ಮತ್ತು ಅವುಗಳ ಮೇಲೆ ${m(t.gst)} GST ಪಾವತಿಸಿದ್ದೀರಿ.`,
      t.ready && `ಅದರಲ್ಲಿ ${m(t.ready)} GST ನಿಮಗೆ ಕ್ರೆಡಿಟ್ ಆಗಿ ಹಿಂತಿರುಗುತ್ತದೆ. ನಿಮ್ಮ ಸರಬರಾಜುದಾರರು ಈ ಬಿಲ್‌ಗಳನ್ನು ಫೈಲ್ ಮಾಡಿದ್ದಾರೆ.`,
      t.held && `${who} ತಮ್ಮ ಬಿಲ್‌ಗಳನ್ನು ಸರಿಯಾಗಿ ಫೈಲ್ ಮಾಡುವವರೆಗೆ ${m(t.held)} ತಡೆಹಿಡಿಯಲಾಗಿದೆ.`,
      t.unchecked && `ನಿಮ್ಮ CA ಈ ತಿಂಗಳ GSTR-2B ಹೋಲಿಸಿದಾಗ ${m(t.unchecked)} ಖಚಿತವಾಗುತ್ತದೆ.`,
      t.lost && `${m(t.lost)} ಹಿಂಪಡೆಯಲು ಸಾಧ್ಯವಿಲ್ಲ: ಕಾನೂನು ಅದನ್ನು ತಡೆಯುತ್ತದೆ, ಅಥವಾ ಬಿಲ್‌ನಲ್ಲಿ ಸರಿಯಾದ GST ಸಂಖ್ಯೆ ಇಲ್ಲ.`,
      t.toCheck && `${t.toCheck} ಬಿಲ್‌ಗಳನ್ನು ನಿಮ್ಮ CA ಪರಿಶೀಲಿಸುತ್ತಿದ್ದಾರೆ.`,
    ],
  } satisfies Record<Lang, (string | number)[]>;
  return lines[lang].filter((line): line is string => typeof line === "string" && line.length > 0);
}
