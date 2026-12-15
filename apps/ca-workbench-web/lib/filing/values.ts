import type { FilingInput, Tri } from "./types.ts";

function result(label: Tri, amountPaise: bigint, basis: Tri) {
  const fraction = amountPaise % 100n;
  const copyText = String(amountPaise / 100n) + (fraction ? "." + String(fraction).padStart(2, "0") : "");
  return { label, amountPaise, copyText, basis };
}

// ponytail: eligibility, turnover limits and receipt timing/mix are checked separately.
export function presumptive44AD({ turnoverDigitalPaise: digital, turnoverCashPaise: cash }: FilingInput) {
  if (digital == null || cash == null) return null;
  return result(["Business income", "कारोबार की आय", "ವ್ಯಾಪಾರದ ಆದಾಯ"],
    ((digital * 6n + cash * 8n + 5000n) / 10000n) * 100n,
    ["6% of qualifying digital sales plus 8% of cash sales, rounded to rupees.",
      "योग्य डिजिटल बिक्री का 6% और नकद का 8% जोड़कर नज़दीकी रुपये तक।",
      "ಅರ್ಹ ಡಿಜಿಟಲ್ ಮಾರಾಟದ 6% ಮತ್ತು ನಗದು ಮಾರಾಟದ 8% ಸೇರಿಸಿ ಹತ್ತಿರದ ರೂಪಾಯಿಗೆ."]);
}

export function presumptive44ADA({ professionReceiptsPaise: fees }: FilingInput) {
  if (fees == null) return null;
  return result(["Professional income", "पेशे की आय", "ವೃತ್ತಿಯ ಆದಾಯ"], (fees + 100n) / 200n * 100n,
    ["50% of gross fees, rounded to rupees.", "कुल फीस का 50%, नज़दीकी रुपये तक।", "ಒಟ್ಟು ಶುಲ್ಕದ 50%, ಹತ್ತಿರದ ರೂಪಾಯಿಗೆ."]);
}

export function grossTotalIncome(input: FilingInput) {
  const { bankInterestPaise: interest, otherIncomePaise: other } = input;
  const business = input.turnoverCashPaise != null || input.turnoverDigitalPaise != null;
  const profession = input.professionReceiptsPaise != null;
  const ad = business ? presumptive44AD(input)?.amountPaise : 0n;
  const ada = profession ? presumptive44ADA(input)?.amountPaise : 0n;
  if ((!business && !profession) || ad == null || ada == null || interest == null || other == null) return null;
  return result(["Gross total income", "सकल कुल आय", "ಒಟ್ಟು ಆದಾಯ"], ad + ada + interest + other,
    ["Entered presumptive income plus interest and other income, before deductions.",
      "दर्ज की गई अनुमानित आय, ब्याज और बाकी आय का जोड़, कटौती से पहले।",
      "ನಮೂದಿಸಿದ ಅಂದಾಜು ಆದಾಯ, ಬಡ್ಡಿ ಮತ್ತು ಇತರ ಆದಾಯದ ಮೊತ್ತ, ಕಡಿತಕ್ಕೂ ಮೊದಲು."]);
}

export function bankInterest({ bankInterestPaise: amount }: FilingInput) {
  return amount == null ? null : result(["Interest", "ब्याज", "ಬಡ್ಡಿ"], amount,
    ["Before TDS", "TDS से पहले", "TDS ಕಡಿತಕ್ಕೆ ಮೊದಲು"]);
}

export function taxableOutward({ taxableOutwardPaise: amount }: FilingInput) {
  return amount == null ? null : result(["Taxable sales", "कर योग्य बिक्री", "ತೆರಿಗೆಗೆ ಒಳಪಡುವ ಮಾರಾಟ"], amount,
    ["Excluding GST", "GST हटाकर", "GST ಹೊರತುಪಡಿಸಿ"]);
}

// ponytail: same-head comparison only. The portal determines credit utilisation.
export function gstr3bTax(input: FilingInput, head: "Igst" | "Cgst" | "Sgst" = "Igst",
  kind: "output" | "itc" | "net" = "net") {
  const output = input[`output${head}Paise` as const], credit = input[`itc${head}Paise` as const];
  const h = head.toUpperCase();
  if (kind === "output") return output == null ? null : result(
    [h + " output", h + " बिक्री कर", h + " ಮಾರಾಟ ತೆರಿಗೆ"], output,
    ["3.1(a) before ITC", "3.1(a) ITC से पहले", "3.1(a) ITC ಕಳೆಯುವ ಮೊದಲು"]);
  if (kind === "itc") return credit == null ? null : result(
    [h + " eligible ITC", h + " योग्य ITC", h + " ಅರ್ಹ ITC"], credit,
    ["After reversals", "वापस की गई ITC घटाकर", "ಹಿಂಪಡೆದ ITC ಕಳೆದು"]);
  if (output == null || credit == null) return null;
  return result([h + " estimate", h + " अनुमान", h + " ಅಂದಾಜು"], output > credit ? output - credit : 0n,
    ["Same head only. Check credit use and carry-forward on the portal before paying.",
      "सिर्फ इसी मद का हिसाब। भुगतान से पहले पोर्टल पर ITC का इस्तेमाल और आगे बची रकम जाँचें।",
      "ಇದೇ ತೆರಿಗೆಯ ಲೆಕ್ಕ ಮಾತ್ರ. ಪಾವತಿಗೂ ಮೊದಲು ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಬಳಸಿದ ಮತ್ತು ಮುಂದಕ್ಕೆ ಉಳಿದ ITC ನೋಡಿ."]);
}

export function outputTax(input: FilingInput, head: "Igst" | "Cgst" | "Sgst" = "Igst") {
  return gstr3bTax(input, head, "output");
}

export function eligibleCredit(input: FilingInput, head: "Igst" | "Cgst" | "Sgst" = "Igst") {
  return gstr3bTax(input, head, "itc");
}

export function compositionTax({ compositionTurnoverPaise: base, compositionRatePercent: rate }: FilingInput) {
  if (base == null || rate == null || !Number.isFinite(rate) || rate < 0 || rate > 100) return null;
  const [digits, power = "0"] = String(rate).split("e");
  const scale = 100n * 10n ** BigInt((digits.split(".")[1]?.length ?? 0) - Number(power));
  const tax = (base * BigInt(digits.replace(".", "")) + scale / 2n) / scale;
  return result(["Combined tax estimate", "कुल कर का अनुमान", "ಒಟ್ಟು ತೆರಿಗೆ ಅಂದಾಜು"], tax,
    ["Applicable turnover × your combined rate, rounded to paise.",
      "लागू बिक्री × आपकी कुल दर, नज़दीकी पैसे तक।", "ಅನ್ವಯಿಸುವ ಮಾರಾಟ × ನಿಮ್ಮ ಒಟ್ಟು ದರ, ಹತ್ತಿರದ ಪೈಸೆಗೆ."]);
}
