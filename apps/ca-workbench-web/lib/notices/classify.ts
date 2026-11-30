import { noticeInput } from "./input.ts";

const keywords = {
  "ASMT-10": /scrutiny of (?:gst )?returns?|discrepanc(?:y|ies) (?:noticed|found) (?:on|after|during) scrutiny/i,
  "DRC-01": /summary of (?:the )?show cause notice|show cause[^.\n]{0,100}(?:tax demand|(?:section|u\/s)\s*74A?\b|(?:section|u\/s)\s*73\b)|proposed tax demand/i,
  "DRC-01A": /pre[- ]show[- ]cause|intimation of tax ascertained as being payable/i,
  "DRC-01B": /difference in (?:tax )?liability reported|GSTR[- ]?1[^.\n]{0,90}(?:GSTR[- ]?3B)[^.\n]{0,40}(?:mismatch|difference)/i,
  "DRC-01C": /difference in input tax credit|(?:ITC|GSTR[- ]?2B)[^.\n]{0,90}GSTR[- ]?3B[^.\n]{0,40}(?:mismatch|difference)|GSTR[- ]?3B[^.\n]{0,90}GSTR[- ]?2B/i,
  "REG-03": /(?:clarification|additional information|documents) (?:relating to|for|on) (?:your |the )?(?:GST )?registration|registration application[^.\n]{0,75}(?:clarification|deficienc)/i,
  "GSTR-3A": /(?:default|failure) in filing (?:gst )?returns?|notice to (?:a )?return defaulter|(?:non[- ]filing|failure to furnish)[^.\n]{0,60}returns?/i,
  "ADT-01": /notice (?:for|of) (?:conducting )?(?:a |an )?(?:GST )?audit|audit under section 65/i,
  "RFD-08": /(?:proposed rejection|show cause)[^.\n]{0,80}refund|refund[^.\n]{0,65}(?:liable to be rejected|show cause)/i,
  "CMP-05": /composition (?:levy|scheme)[^.\n]{0,75}(?:denial|ineligible)|(?:denial|ineligib\w+)[^.\n]{0,60}composition (?:levy|scheme)/i,
};
export const NOTICE_TYPES = [...Object.keys(keywords) as (keyof typeof keywords)[], "unknown"] as const;
export type NoticeType = typeof NOTICE_TYPES[number];

export type Classification = { type: NoticeType; confidence: "high" | "medium" | "low"; evidence: string[] };

const forms = new RegExp(`\\b(?:${Object.keys(keywords).map(form => form.replace("-", "[ \\t-]*")).join("|")})\\b`, "gi");

export function classifyNotice(text: string): Classification {
  const input = noticeInput(text);
  const matches = [...input.matchAll(forms)];
  const heading = matches.find(match => /^(?:[ \t]*(?:notice\s+in\s+)?(?:form[ \t]+)?(?:gst[ \t]+)?|\s*(?:form|notice)[ \t]*[:#-][ \t]*)$/i
    .test(input.slice(input.lastIndexOf("\n", match.index - 1) + 1, match.index)));
  const form = heading ?? matches[0];
  if (form) {
    const compact = form[0].toUpperCase().replace(/[\s-]/g, "");
    const type = NOTICE_TYPES.find(candidate => candidate.replace("-", "") === compact) ?? "unknown";
    const keyword = type === "unknown" ? undefined : keywords[type].exec(input)?.[0];
    return { type, confidence: "high", evidence: keyword ? [form[0], keyword] : [form[0]] };
  }

  const candidates = Object.entries(keywords).flatMap(([type, pattern]) => {
    const match = pattern.exec(input);
    return match ? [{ type: type as NoticeType, evidence: match[0], index: match.index }] : [];
  }).sort((a, b) => a.index - b.index || b.evidence.length - a.evidence.length);
  const candidate = candidates[0];
  return candidate ? { type: candidate.type, confidence: "medium", evidence: [candidate.evidence] }
    : { type: "unknown", confidence: "low", evidence: [] };
}
