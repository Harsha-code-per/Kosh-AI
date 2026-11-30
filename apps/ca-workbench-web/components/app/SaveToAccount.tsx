"use client";

import { useId } from "react";
import type { Lang } from "../../lib/ownerText";
import type { useWorkspace } from "../../lib/useWorkspace";
import { WORKSPACE_TEXT } from "../../lib/workspaceText";
import styles from "./save-to-account.module.css";

export function SaveToAccount({ lang, workspace }: { lang: Lang; workspace: ReturnType<typeof useWorkspace> }) {
  const t = WORKSPACE_TEXT[lang];
  const description = useId();
  const { enabled, signedIn, toggle, status, restored, loading, conflict, deleting, useSaved, keepTab, remove, retry } = workspace;
  const time = status.savedAt && new Date(status.savedAt);
  const errorTemplate = status.action === "load" ? t.loadFailed : status.action === "delete" ? t.deleteFailed : t.failed;
  const message = status.error ? errorTemplate.replace("{reason}", t[status.error])
    : loading ? t.loading : status.saving ? t.saving
      : time && Number.isFinite(time.getTime()) ? t.saved.replace("{time}", time.toLocaleTimeString(lang, {
        hour: "2-digit", minute: "2-digit", hour12: false,
      })) : t.notSaved;

  return <div className={`no-print ${styles.control}`}>
    <label className="check-field">
      <input type="checkbox" checked={enabled} disabled={!signedIn || deleting}
        aria-describedby={description} onChange={event => toggle(event.target.checked)} />
      {t.toggle}
    </label>
    <p id={description} className="footnote">{t.description}</p>
    <p className="muted" role="status">{message}{restored && <> · {t.restored}</>}{conflict && <> · {t.conflict}</>}</p>
    <div className={styles.actions}>
      {status.error && <button type="button" disabled={deleting} onClick={retry}>{t.retry}</button>}
      {conflict && <>
        <button type="button" disabled={deleting} onClick={useSaved}>{t.useSaved}</button>
        <button type="button" disabled={deleting} onClick={keepTab}>{t.keepTab}</button>
      </>}
      {signedIn && <button type="button" disabled={deleting} onClick={() => void remove()}>{t.delete}</button>}
    </div>
  </div>;
}
