import { useCallback, useState } from "react";
import { fillCompliance } from "../../../lib/complianceText";
import { decimalPaise } from "../../../lib/money";
import { NOTICE_TEXT } from "../../../lib/noticeText";
import { parseNoticeAmount, parseNoticeDate, parseResponseWindow, validGstin, type NoticeDetails } from "../../../lib/notices/extract";
import { MAX_NOTICE_LENGTH, normalizeDigits } from "../../../lib/notices/input";
import type { Lang } from "../../../lib/ownerText";
import { rupees } from "../../../lib/tallyFlow";
import { displayDate } from "../presentation";

const fields = [
  "gstin", "reference", "noticeDate", "taxPeriod", "financialYear", "section", "amounts", "explicitDueDate", "responseWindow",
] as const;
export type DetailField = typeof fields[number];
type Edits = Partial<Record<DetailField, true>>;

function detailEdit(details: NoticeDetails, field: DetailField, value: string): NoticeDetails | undefined {
  const input = value.trim();
  if (!input) return { ...details, [field]: undefined };
  switch (field) {
    case "gstin": {
      const gstin = normalizeDigits(input.toUpperCase());
      return validGstin(gstin) ? { ...details, gstin } : undefined;
    }
    case "noticeDate":
    case "explicitDueDate": {
      const date = parseNoticeDate(input);
      return date ? { ...details, [field]: date } : undefined;
    }
    case "responseWindow": {
      const responseWindow = parseResponseWindow(input);
      return responseWindow ? { ...details, responseWindow, unparsedDeadline: undefined } : undefined;
    }
    case "amounts": {
      const amounts = input.split("|").map(parseNoticeAmount);
      return amounts.every(amount => amount !== undefined) ? { ...details, amounts } : undefined;
    }
    default:
      return { ...details, [field]: input };
  }
}

export function NoticeDetailsTable({ original, details, lang, edited, onEdit }: {
  original: NoticeDetails; details: NoticeDetails; lang: Lang; edited: Edits;
  onEdit: (field: DetailField, next: NoticeDetails) => void;
}) {
  const t = NOTICE_TEXT[lang];
  const [editing, setEditing] = useState<DetailField>();
  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [returnFocus, setReturnFocus] = useState<DetailField>();
  const focusButton = useCallback((node: HTMLButtonElement | null) => { node?.focus(); }, []);

  function close(field: DetailField) {
    setReturnFocus(field);
    setEditing(undefined);
  }

  return <div className="table-region notice-table">
    <table>
      <caption>{t.details}</caption>
      <tbody>{fields.map(field => {
        const value = details[field];
        let shown = typeof value === "string" ? value : "";
        let initial = shown;
        let hint: string | undefined;
        if (field === "amounts") {
          shown = details.amounts?.map(rupees).join(" · ") ?? "";
          initial = details.amounts?.map(decimalPaise).join(" | ") ?? "";
          hint = t.editMoney;
        } else if (field === "responseWindow") {
          const window = details.responseWindow;
          if (window) {
            shown = fillCompliance(window.workingDays ? t.workingDays : t.calendarDays, { days: window.days });
            initial = `${window.days} ${window.workingDays ? "working " : ""}days`;
          }
          hint = t.editWindow;
        } else if (field === "noticeDate" || field === "explicitDueDate") {
          if (shown) shown = displayDate(shown, lang);
          hint = t.editDate;
        }
        const label = fillCompliance(t.editField, { field: t[field] });
        return <tr key={field}>
          <th scope="row">{t[field]}</th>
          <td>
            {shown || "—"}
            <small>{original[field] === undefined ? t.missing : t.found}{edited[field] ? ` · ${t.corrected}` : ""}</small>
            {editing === field
              ? <form className="notice-edit" onSubmit={event => {
                event.preventDefault();
                const next = detailEdit(details, field, draft);
                if (!next) { setInvalid(true); return; }
                onEdit(field, next);
                close(field);
              }}>
                <input aria-label={label} aria-invalid={invalid} aria-describedby={invalid ? "notice-edit-error" : hint ? "notice-edit-hint" : undefined}
                  autoFocus value={draft} maxLength={MAX_NOTICE_LENGTH}
                  onChange={event => { setDraft(event.target.value); setInvalid(false); }}
                  onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); close(field); } }} />
                {hint && <small id="notice-edit-hint">{hint}</small>}
                {invalid && <small id="notice-edit-error" className="error-text" role="alert">{t.invalid}</small>}
                <div className="notice-actions">
                  <button type="submit" className="primary">{t.save}</button>
                  <button type="button" onClick={() => close(field)}>{t.cancel}</button>
                </div>
              </form>
              : <button type="button" aria-label={label}
                ref={returnFocus === field ? focusButton : undefined}
                onClick={() => { setDraft(initial); setInvalid(false); setReturnFocus(undefined); setEditing(field); }}>{t.edit}</button>}
          </td>
        </tr>;
      })}</tbody>
    </table>
  </div>;
}
