"use client";

import { useState } from "react";
import Link from "next/link";
import { useWorkbenchLanguage } from "../../../lib/assistantContext";
import { affectedClients, GST_RULE_TEXT, ownerGstWhatsAppLink } from "../../../lib/compliance/ruleAlerts";
import { GST_RULE_IDS, gstRuleAt, gstToday } from "../../../lib/compliance/rules";
import { clients as sampleClients } from "../../../lib/mock";
import { LANGS, type Lang } from "../../../lib/ownerText";
import { isDemoSession } from "../../../lib/session";
import { WORKBENCH } from "../../../lib/workbenchText";

export default function GstRulesPage() {
  const { lang } = useWorkbenchLanguage();
  const [today] = useState(gstToday), [date, setDate] = useState(today);
  const clients = isDemoSession() ? sampleClients : [];
  return <div className="compliance">
    <header className="page-heading">
      <div><h1>{WORKBENCH[lang].gstRuleUpdates}</h1>
        {clients.length > 0 && <p className="muted">Client impact is based on the workbench’s sample records.</p>}</div>
      <label>Bill or return date <input type="date" value={date} max="9999-12-31" onChange={event => setDate(event.target.value)} /></label>
    </header>
    {GST_RULE_IDS.map(id => {
      const version = gstRuleAt(id, date || today);
      if (!version) return null;
      const { affected, possible } = affectedClients(id, clients, today);
      const groups = [{ label: "Affected clients", rows: affected }, { label: "May affect these clients", rows: possible }];
      return <section key={id} className="panel">
        <div className="panel-heading"><h2>{GST_RULE_TEXT[id].title[lang]}</h2></div>
        <div className="panel-body">
          <p>{GST_RULE_TEXT[id][version.effective_from ? "changed" : "before"][lang]}</p>
          <p>{version.effective_from ? <>Effective from <time dateTime={version.effective_from}>{version.effective_from}</time></> :
            <>In force before <time dateTime={version.effective_to!}>{version.effective_to}</time></>}
          {" · "}<a href={version.source}>Source</a></p>
          {version.effective_from && groups.map(({ label, rows }) => rows.length > 0 &&
            <details key={label}><summary>{label} ({rows.length})</summary>
              <ul className="client-list">{rows.map(client => <li key={client.id}>
                <Link href={`/clients/${client.id}`}>{client.businessName}</Link>
              </li>)}</ul>
            </details>)}
          {version.effective_from && possible.length > 0 && <p className="footnote">{
            id === "rates" ? "Sales tax classifications are missing." : id === "einvoice" ?
              "Annual turnover is missing." : "Only one return period is on record. Earlier filing history is missing."
          }</p>}
          {version.effective_from && clients.length > 0 && <form className="compliance-controls rule-whatsapp" onSubmit={event => {
            event.preventDefault();
            const form = event.currentTarget;
            const fields = new FormData(form);
            const client = clients.find(client => client.id === fields.get("client"));
            if (!client) return;
            const phone = form.elements.namedItem(`${id}-owner-phone`) as HTMLInputElement;
            const url = ownerGstWhatsAppLink(id, client, fields.get("language") as Lang, phone.value, today);
            if (url) window.open(url, "_blank", "noopener,noreferrer");
            else {
              phone.setCustomValidity("Enter an Indian mobile number or an international number starting with +.");
              phone.reportValidity();
            }
          }}>
            <label>Client <select name="client" defaultValue="" required>
              <option value="" disabled>Choose a client</option>
              {clients.map(client => <option key={client.id} value={client.id}>{client.businessName}</option>)}
            </select></label>
            <label>Message language <select name="language" defaultValue={lang}>
              {LANGS.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
            </select></label>
            {/* Omit the phone from native form submissions. */}
            <label>Owner’s WhatsApp number <input id={`${id}-owner-phone`} type="tel" autoComplete="off" required
              onInput={event => event.currentTarget.setCustomValidity("")} /></label>
            <button className="primary" type="submit">Open WhatsApp</button>
          </form>}
        </div>
      </section>;
    })}
  </div>;
}
