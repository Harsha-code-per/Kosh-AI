"use client";

import { SharedPage } from "../../components/app/SharedPage";
import { useWorkbenchLanguage } from "../../lib/assistantContext";
import { AUDIT_TEXT } from "../../lib/auditText";
import { SHARED_PAGE_TEXT } from "../../lib/sharedPageText";
import { useSharedResource } from "../../lib/useSharedResource";
import { AuditTrail } from "./AuditTrail";

type Activity = { sequence: number; ts: number; action: string; actor_role: string };

export function AuditViews() {
  return <SharedPage owner={token => <ActivityTrail key={token} token={token} owner />}
    staff={(token, role) => role === "CA" ? <AuditTrail key={token} /> : <ActivityTrail key={token} token={token} owner={false} />} />;
}

function ActivityTrail({ token, owner }: { token: string; owner: boolean }) {
  const { lang } = useWorkbenchLanguage();
  const t = SHARED_PAGE_TEXT[lang], a = AUDIT_TEXT[lang];
  const { data, state, refresh } = useSharedResource<{ events: Activity[] }>("audit/activity", token);
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" });
  return <div lang={lang}>
    <header className="page-heading"><div><h1>{owner ? t.audit : t.activity}</h1>
      {!owner && <p className="muted">{t.scope}</p>}</div></header>
    <section className="panel panel-body">
      {state === "loading" && <p role="status">{t.loading}</p>}
      {state === "failed" && <p role="status">{t.failed} <button onClick={refresh}>{t.retry}</button></p>}
      {data?.events.length === 0 && <p>{t.noActivity}</p>}
      {!!data?.events.length && <div className="table-region"><table>
        <thead><tr><th scope="col">{a.time}</th><th scope="col">{a.actor}</th><th scope="col">{a.action}</th></tr></thead>
        <tbody>{[...data.events].reverse().map(event => <tr key={event.sequence}>
          <td>{date.format(event.ts * 1000)}</td>
          <td>{t.actor[event.actor_role as keyof typeof t.actor] ?? event.actor_role}</td>
          <td><code>{event.action}</code></td>
        </tr>)}</tbody>
      </table></div>}
    </section>
  </div>;
}
