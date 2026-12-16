"use client";

import { useState, type FormEvent } from "react";
import { useWorkbenchLanguage } from "../../lib/assistantContext";
import { driverWhatsAppLink, formatEwbValidity, type EwbDraft } from "../../lib/ewbDriver";
import { EWB } from "../../lib/ewbText";
import { LANGS, type Lang } from "../../lib/ownerText";
import { currentSession, isDemoSession } from "../../lib/session";
import { ApiError, call } from "../../lib/tallyApi";
import { WORKBENCH } from "../../lib/workbenchText";
import "../compliance/compliance.css";
import "./ewb.css";

const defects = ["VEHICLE_TYPO", "PIN_ERROR_VALID_ADDRESS", "HSN_DIGITS_SAME_RATE", "EXPIRED_VALIDITY", "OTHER"] as const;
type Check = { required: boolean };
type Generation = { required: false } | { required: true; valid_until: string };
type Defense = { circular_64_38_applies: boolean; penalty: string; draft_reply: string };
type ErrorKey = "invalid" | "signIn" | "unavailable";

async function request<T>(body: Record<string, unknown>) {
  const session = currentSession();
  if (!session) throw new ApiError("", 401);
  return call<T>("ewb/generate-or-defend", { method: "POST", token: session.token, body, signal: AbortSignal.timeout(10000) });
}

function errorKey(error: unknown): ErrorKey {
  if (error instanceof ApiError && error.status === 401) return "signIn";
  if (error instanceof ApiError && (error.status === 400 || error.status === 422)) return "invalid";
  return "unavailable";
}

export function EwayBill({ client: sampleClient }: { client?: { businessName: string; gstin: string } }) {
  const client = isDemoSession() ? sampleClient : undefined;
  const { lang } = useWorkbenchLanguage();
  const t = EWB[lang];
  const locale = `${lang}-IN`;
  const [interstate, setInterstate] = useState(true);
  const [required, setRequired] = useState<boolean>();
  const [draft, setDraft] = useState<EwbDraft>();
  const [invalidPhone, setInvalidPhone] = useState(false);
  const [generationError, setGenerationError] = useState<ErrorKey>();
  const [generating, setGenerating] = useState(false);
  const [defect, setDefect] = useState<(typeof defects)[number]>("OTHER");
  const [defense, setDefense] = useState<Defense>();
  const [defenseError, setDefenseError] = useState<ErrorKey>();
  const [defending, setDefending] = useState(false);

  async function checkOrGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (generating || draft) return;
    const fields = new FormData(event.currentTarget);
    const consignment = { consignment_value: String(fields.get("value")), interstate };
    setGenerating(true);
    setGenerationError(undefined);
    try {
      if (required) {
        const details = {
          ...consignment, gstin: String(fields.get("gstin")).trim().toUpperCase(),
          vehicle_no: String(fields.get("vehicle")).trim().toUpperCase(), distance_km: String(fields.get("distance")),
        };
        const result = await request<Generation>({ mode: "GENERATE_EWB", ...details });
        if (result.required) setDraft({ ...details, valid_until: result.valid_until });
        setRequired(result.required);
      } else {
        const result = await request<Check>({ mode: "CHECK_EWB", ...consignment });
        setRequired(result.required);
      }
    } catch (error) {
      setGenerationError(errorKey(error));
    } finally {
      setGenerating(false);
    }
  }

  function openWhatsApp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const url = driverWhatsAppLink(String(fields.get("phone")), draft, fields.get("driverLanguage") as Lang);
    if (!url) {
      setInvalidPhone(true);
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function prepareReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (defending) return;
    const fields = new FormData(event.currentTarget);
    setDefending(true);
    setDefense(undefined);
    setDefenseError(undefined);
    try {
      setDefense(await request<Defense>({
        mode: "DEFEND_MOV07", defect, tax_payable: fields.get("tax"), valid_invoice_on_file: fields.has("invoice"),
        declared_vehicle: fields.get("declared") ?? "", actual_vehicle: fields.get("actual") ?? "",
      }));
    } catch (error) {
      setDefenseError(errorKey(error));
    } finally {
      setDefending(false);
    }
  }

  return <div className="compliance ewb" lang={lang}>
    <header className="page-heading">
      <div><h1>{WORKBENCH[lang].ewb}</h1>{client && <p>{client.businessName}</p>}</div>
    </header>
    <p>{t.simulation}</p>
    <details className="panel ewb-held">
      <summary>{t.held}</summary>
      <form className="panel-body" onSubmit={prepareReply} onChange={() => {
        setDefense(undefined);
        setDefenseError(undefined);
      }}>
        <fieldset className="compliance-fields ewb-fields" disabled={defending}>
          <label>{t.defect}
            <select value={defect} onChange={event => setDefect(event.target.value as typeof defect)}>
              {defects.map(key => <option key={key} value={key}>{t[key]}</option>)}
            </select>
          </label>
          <label>{t.tax}<input name="tax" type="number" min="0" step="0.01" inputMode="decimal" required /></label>
          {defect === "VEHICLE_TYPO" && <>
            <label>{t.declared}<input name="declared" autoCapitalize="characters" required /></label>
            <label>{t.actual}<input name="actual" autoCapitalize="characters" required /></label>
          </>}
          <label className="check-field ewb-wide"><input type="checkbox" name="invoice" />{t.invoice}</label>
          <div className="ewb-wide"><button className="primary">{t.defend}</button></div>
        </fieldset>
        <div className="ewb-result" role="status">
          {defending && <p>{t.working}</p>}
          {defenseError && <p className="error-text">{t[defenseError]}</p>}
          {defense && <>
            <p>{t.show}</p>
            <p>“{defense.circular_64_38_applies ? t.sayRelief : t.sayReview}”</p>
            <p>{t.estimate} <strong>{Number(defense.penalty).toLocaleString(locale, { style: "currency", currency: "INR" })}</strong></p>
            <details><summary>{t.draft}</summary><p lang="en">{defense.draft_reply}</p></details>
          </>}
        </div>
      </form>
    </details>
    <section className="panel" aria-labelledby="ewb-consignment">
      <div className="panel-heading"><h2 id="ewb-consignment">{t.consignment}</h2></div>
      <form className="panel-body" onSubmit={checkOrGenerate} onChange={event => {
        if (["value", "movement"].includes((event.target as HTMLInputElement).name)) setRequired(undefined);
        setDraft(undefined);
        setInvalidPhone(false);
        setGenerationError(undefined);
      }}>
        <fieldset className="compliance-fields ewb-fields" disabled={generating}>
          <label>{t.value}<input name="value" type="number" min="0" step="0.01" inputMode="decimal" required /></label>
          <label>{t.movement}
            <select name="movement" value={interstate ? "interstate" : "intrastate"} onChange={event => setInterstate(event.target.value === "interstate")}>
              <option value="interstate">{t.interstate}</option>
              <option value="intrastate">{t.intrastate}</option>
            </select>
          </label>
          <p className="footnote ewb-wide">{interstate ? t.interstateCheck : t.stateCheck}</p>
          <div className="ewb-wide" role="status">
            {required !== undefined && <p><strong>{required ? t.required : t.notRequired}</strong></p>}
          </div>
          {required && <>
            <p className="footnote ewb-wide">{t.saleBill}</p>
            <label>{t.gstin}<input name="gstin" defaultValue={client?.gstin} autoCapitalize="characters" required /></label>
            <label>{t.vehicle}<input name="vehicle" autoCapitalize="characters" pattern={/.*\S.*/.source} required /></label>
            <label>{t.distance}<input name="distance" type="number" min="0" max="10000" step="0.0001" inputMode="decimal" required /></label>
          </>}
          <div className="ewb-wide"><button className="primary" disabled={!!draft}>{required ? t.generate : t.check}</button></div>
        </fieldset>
        <div className="ewb-result" role="status">
          {generating && <p>{t.working}</p>}
          {generationError && <p className="error-text">{t[generationError]}</p>}
          {draft && <>
            <p><strong>{t.staged}</strong></p>
            <p>{t.draftWarning}</p>
            <p>{t.validUntil} <strong><time dateTime={draft.valid_until}>{formatEwbValidity(draft.valid_until, lang)}</time></strong></p>
          </>}
        </div>
      </form>
      {draft && <form className="panel-body" onSubmit={openWhatsApp}>
        <fieldset className="compliance-fields ewb-fields">
          <p className="footnote ewb-wide">{t.shareNote}</p>
          <label>{t.driverPhone}
            <input name="phone" type="tel" autoComplete="off" required aria-invalid={invalidPhone}
              onChange={() => setInvalidPhone(false)} />
          </label>
          <label>{t.driverLanguage}
            <select name="driverLanguage" defaultValue={lang}>
              {LANGS.map(({ code, label }) => <option key={code} value={code} lang={code}>{label}</option>)}
            </select>
          </label>
          {invalidPhone && <p className="error-text ewb-wide" role="alert">{t.invalidPhone}</p>}
          <div className="ewb-wide"><button className="primary">{t.openWhatsApp}</button></div>
        </fieldset>
      </form>}
    </section>
  </div>;
}
