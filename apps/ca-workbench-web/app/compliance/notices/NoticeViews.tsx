"use client";

import { SharedPage } from "../../../components/app/SharedPage";
import { useWorkbenchLanguage } from "../../../lib/assistantContext";
import { NOTICE_TEXT } from "../../../lib/noticeText";
import type { NoticeType } from "../../../lib/notices/classify";
import { noticeGuidance } from "../../../lib/notices/guidance";
import { SHARED_PAGE_TEXT } from "../../../lib/sharedPageText";
import type { NoticeProgress } from "../../../lib/sharedPages";
import { useSharedResource } from "../../../lib/useSharedResource";
import { displayDate } from "../presentation";
import { NoticeAssistant } from "./NoticeAssistant";

type Summary = { id: number; type: NoticeType; dueDate: string | null; progress: NoticeProgress };

export function NoticeViews() {
  return <SharedPage owner={token => <OwnerNotices key={token} token={token} />} staff={token => <NoticeAssistant key={token} />} />;
}

function OwnerNotices({ token }: { token: string }) {
  const { lang } = useWorkbenchLanguage();
  const t = SHARED_PAGE_TEXT[lang], n = NOTICE_TEXT[lang];
  const { data, state, refresh } = useSharedResource<{ items: Summary[] }>("workspace/notice-summary", token);
  return <div className="notice-assistant" lang={lang}>
    <header className="page-heading"><h1>{t.notices}</h1></header>
    <section className="panel panel-body">
      {state === "loading" && <p role="status">{t.loading}</p>}
      {state === "failed" && <p role="status">{t.failed} <button onClick={refresh}>{t.retry}</button></p>}
      {data?.items.length === 0 && <p>{t.noNotices}</p>}
      {data?.items.map((notice, index) => {
        const guidance = noticeGuidance(notice.type, lang);
        return <article key={index}>
          <h2>#{notice.id} · {notice.type === "unknown" ? guidance.title : `${notice.type} · ${guidance.title}`}</h2>
          <p>{guidance.meaning}</p>
          <p>{n.dueDate} · {notice.dueDate ? displayDate(notice.dueDate, lang) : n.noDate}</p>
          <p><strong>{t.caProgress}</strong> · {t.progress[notice.progress]}</p>
        </article>;
      })}
    </section>
  </div>;
}
