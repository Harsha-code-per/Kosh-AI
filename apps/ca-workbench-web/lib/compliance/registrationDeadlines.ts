import { gstDeadlines, type Deadline, type TaxpayerProfile } from "./gstDeadlines.ts";

export type Registration = { gstin: string; state_code: string; filing_frequency: "MONTHLY" | "QRMP" };
type CalendarRegistration = { id: string; filing: TaxpayerProfile["filing"] };
export type CalendarEntry = Deadline & { registrations: CalendarRegistration[] };

// GST Portal QRMP advisory, section E.28.
const earlierStates = new Set(["22", "23", "24", "25", "26", "27", "28", "29", "30", "31", "32", "33", "34", "35", "36", "37"]);

export function registrationDeadlines(month: string, registrations: Registration[]): CalendarEntry[] {
  const entries = new Map<string, CalendarEntry>();
  for (const registration of registrations) {
    const profile: TaxpayerProfile = registration.filing_frequency === "MONTHLY" ? { filing: "Monthly" } : {
      filing: "QRMP", stateGroup: earlierStates.has(registration.state_code) ? "22nd" : "24th", hasIff: false,
    };
    for (const row of gstDeadlines(month, profile)) {
      const key = `${row.date}/${row.form}/${row.period}`;
      const visible = { id: registration.gstin, filing: profile.filing };
      const entry = entries.get(key);
      if (entry) entry.registrations.push(visible);
      else entries.set(key, { ...row, registrations: [visible] });
    }
  }
  return [...entries.values()].sort((a, b) => a.date.localeCompare(b.date) || a.form.localeCompare(b.form));
}
