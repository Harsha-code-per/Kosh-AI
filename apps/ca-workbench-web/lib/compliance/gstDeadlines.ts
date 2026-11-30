import { addMonths, dateMs, dateString } from "./dates.ts";
import { COMPLIANCE_RULES } from "./rules.ts";

export const FORMS = ["GSTR-1", "IFF", "GSTR-3B", "PMT-06", "GSTR-7", "GSTR-8", "GSTR-9", "TDS", "Advance tax"] as const;
export type ComplianceForm = typeof FORMS[number];
type QrmpGroup = keyof typeof COMPLIANCE_RULES.gst.gstr3bQuarterly;
export type TaxpayerProfile = (
  | { filing: "Monthly" }
  | { filing: "QRMP"; stateGroup: QrmpGroup; hasIff: boolean }
) & { hasGstr7?: boolean; hasGstr8?: boolean; hasGstr9?: boolean; hasTds?: boolean; hasAdvanceTax?: boolean };

export type DeadlineExtension = { form: ComplianceForm; standardDate: string; date: string; reference?: string };
export type Deadline = {
  form: ComplianceForm; date: string; standardDate: string; period: string;
  source: "standard" | "extension"; reference?: string; weekend: boolean; holiday?: string;
};
type StandardDeadline = Pick<Deadline, "form" | "date" | "period">;

function standardDeadlines(month: string, profile: TaxpayerProfile): StandardDeadline[] {
  const { gst, incomeTax, financialYear } = COMPLIANCE_RULES;
  const [year, current] = month.split("-").map(Number);
  const previous = addMonths(`${month}-01`, -1).slice(0, 7);
  const quarterEnded = Number(previous.slice(5)) % gst.quarterMonths === 0;
  const quarter = `${addMonths(`${month}-01`, -gst.quarterMonths).slice(0, 7)} – ${previous}`;
  const rows: StandardDeadline[] = [];
  const add = (form: ComplianceForm, day: number, period = previous) => rows.push({ form, date: dateString(year, current, day), period });

  if (profile.filing === "Monthly") {
    add("GSTR-1", gst.gstr1Monthly);
    add("GSTR-3B", gst.gstr3bMonthly);
  } else if (quarterEnded) {
    add("GSTR-1", gst.gstr1Quarterly, quarter);
    add("GSTR-3B", gst.gstr3bQuarterly[profile.stateGroup], quarter);
  } else {
    if (profile.hasIff) add("IFF", gst.iff);
    add("PMT-06", gst.pmt06);
  }

  if (profile.hasGstr7) add("GSTR-7", gst.gstr7);
  if (profile.hasGstr8) add("GSTR-8", gst.gstr8);
  if (profile.hasGstr9 && current === gst.gstr9.month) {
    add("GSTR-9", gst.gstr9.day, `FY ${year - 1}–${year}`);
  }
  if (profile.hasTds) add("TDS", current === financialYear.month + 1 ? incomeTax.tdsMarch : incomeTax.tds);
  const advanceTaxDay = incomeTax.advanceTax[current];
  if (profile.hasAdvanceTax && advanceTaxDay) add("Advance tax", advanceTaxDay, month);
  return rows;
}

/** Return obligations due in the selected YYYY-MM month, including dates moved into it. */
export function gstDeadlines(month: string, profile: TaxpayerProfile, {
  extensions = [], holidays = {},
}: { extensions?: readonly DeadlineExtension[]; holidays?: Readonly<Record<string, string>> } = {}): Deadline[] {
  dateMs(`${month}-01`);
  const months = new Set([month]);
  const overrides = new Map<string, DeadlineExtension>();
  for (const extension of extensions) {
    dateMs(extension.standardDate);
    dateMs(extension.date);
    if (extension.date < extension.standardDate) throw new RangeError("An extension cannot move a due date earlier");
    overrides.set(`${extension.form}/${extension.standardDate}`, extension);
    if (extension.date.startsWith(month)) months.add(extension.standardDate.slice(0, 7));
  }
  return [...months].flatMap(baseMonth => standardDeadlines(baseMonth, profile).flatMap(row => {
    const extension = overrides.get(`${row.form}/${row.date}`);
    const date = extension?.date ?? row.date;
    if (!date.startsWith(month)) return [];
    const weekday = new Date(dateMs(date)).getUTCDay();
    return [{ ...row, date, standardDate: row.date, source: extension ? "extension" : "standard",
      reference: extension?.reference, weekend: weekday === 0 || weekday === 6, holiday: holidays[date] } satisfies Deadline];
  })).sort((a, b) => a.date.localeCompare(b.date) || a.form.localeCompare(b.form));
}
