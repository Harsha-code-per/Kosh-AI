"use client";
import { useState } from "react";
import type { LandLang } from "../../lib/landingText";
import { economics } from "../../lib/costs";
import { PLANS, planFor, PRICING_TEXT, rupees } from "../../lib/pricing";

/** Landing pricing: owners free, CAs by client count, and a calculator so a CA sees their own price. */
export function Pricing({ lang }: { lang: LandLang }) {
  const t = PRICING_TEXT[lang], [clients, setClients] = useState(40), plan = planFor(clients), money = economics(clients), r = (n: number) => rupees(Math.round(n));
  return <section id="pricing" className="kw-pricing" aria-labelledby="kw-pricing-title">
    <div className="kw-wrap">
      <h2 id="kw-pricing-title">{t.title}</h2>
      <p className="kw-sub">{t.sub}</p>
      <ul className="kw-plans">{PLANS.map(p => <li key={p.id} className={p.id === "owner" ? "kw-plan kw-plan-owner" : "kw-plan"}>
        <h3>{t.plans[p.id].name}</h3>
        <p className="kw-plan-who">{t.plans[p.id].who}</p>
        <p className="kw-plan-price">{p.monthly ? <>{rupees(p.monthly)} <small>{t.perMonth}</small></> : t.free}</p>
        <p>{t.plans[p.id].note}</p>
      </li>)}</ul>
      <p className="kw-plans-all">{t.allFeatures}</p>
      <div className="kw-calc">
        <div className="kw-calc-main">
        <label htmlFor="kw-clients">{t.calcLabel}</label>
        <div className="kw-calc-row">
          <input id="kw-clients" type="range" min={1} max={200} value={clients} onChange={e => setClients(Number(e.target.value))} aria-valuetext={String(clients)} />
          <input type="number" min={1} max={2000} value={clients} aria-label={t.calcLabel} onChange={e => setClients(Math.max(1, Math.min(2000, Number(e.target.value) || 1)))} />
        </div>
        <p role="status" aria-live="polite">{plan.monthly ? t.calcResult(t.plans[plan.id].name, rupees(plan.monthly), rupees(Math.round(plan.monthly / clients))) : t.calcFree}</p>
        </div>
        <div className="kw-cost">
          <h3>{t.costTitle}</h3>
          {money.price ? <>
            {/* one bar: our running cost, then what is left, out of the price the CA pays */}
            <div className="kw-cost-bar" aria-hidden="true"><span className="kw-cost-run" style={{ flexBasis: `${100 - money.margin * 100}%` }} /><span className="kw-cost-left" /></div>
            <ul className="kw-cost-legend" aria-hidden="true"><li><span className="kw-cost-run" />{t.legendCost} {r(money.cost)}</li><li><span className="kw-cost-left" />{t.legendLeft} {r(money.left)}</li></ul>
            <p>{t.costLine(r(money.cost), rupees(money.price), r(money.left))}</p>
          </> : <p>{t.costFree(r(money.cost))}</p>}
          <p>{t.gsp}</p>
        </div>
      </div>
      <p className="kw-earn">{t.earn}</p>
      <p className="kw-note">{t.small}</p>
    </div>
  </section>;
}
