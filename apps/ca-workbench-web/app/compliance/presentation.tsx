import { dateMs } from "../../lib/compliance/dates";
import { COMPLIANCE } from "../../lib/complianceText";
import type { Lang } from "../../lib/ownerText";

const locale = { en: "en-IN", hi: "hi-IN", kn: "kn-IN" };

export function displayDate(date: string, lang: Lang, weekday = false) {
  return new Intl.DateTimeFormat(locale[lang], {
    year: "numeric", month: "short", day: "numeric", timeZone: "UTC", ...(weekday ? { weekday: "short" } : {}),
  }).format(dateMs(date));
}

const statuses = {
  overdue: ["warning", "!"], dueSoon: ["warning", "◷"], dueToday: ["warning", "◷"],
  upcoming: ["neutral", "○"], notApplicable: ["neutral", "−"], paidOnTime: ["success", "✓"], paidLate: ["warning", "!"],
} as const;

export function StatusChip({ lang, status }: { lang: Lang; status: keyof typeof statuses }) {
  const [color, icon] = statuses[status];
  return <span className={`chip ${color}`}><span aria-hidden="true">{icon} </span>{COMPLIANCE[lang][status]}</span>;
}
