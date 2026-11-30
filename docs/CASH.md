# Cash forecast and invoice discounting

| Route | Page title |
| --- | --- |
| /cash/forecast | 13-week cash forecast |
| /cash/discounting | Invoice discounting estimator |

Both pages use generated Lakshmi Textiles data. The snapshot starts on 18 November 2026 and the default forecast first goes below zero in week 5. Applying a plan compares two forecast scenarios in the browser. It does not submit any transaction or financing request.

## Discount estimate

- Discount = invoice face value × annual bid rate × days from bid acceptance to contractual payment / 365.
- Fees = invoice face value × percentage fee + flat fee. GST = fees × GST rate on fees.
- Total cost = discount + fees + GST. Net proceeds = face value − total cost.
- Effective annualised cost = total cost / net proceeds × 365 / days × 100. This is a simple annualisation of the cost against cash received. The estimate leaves it blank for zero days or nonpositive proceeds.
- Amounts are integer paise. The discount, percentage fee, and GST are each rounded half up to the nearest paise. Rates accept up to two decimal places and the displayed effective annualised cost is rounded to two decimal places.
- Cash arrives one calendar day after bid acceptance in the model. The buyer pays the financier at maturity. An estimate with nonpositive proceeds or arrival on or after the payment date provides no modeled early cash.

For a ₹10,00,000 invoice at 9% for 60 days, the discount is ₹14,794.52. With a 0.5% fee, no flat fee and 18% GST on fees, fees are ₹5,000.00, GST is ₹900.00, and net proceeds are ₹9,79,305.48.

## Forecast and suggested plan

- The forecast has 13 consecutive seven-day periods. Opening cash plus dated inflows minus dated outflows gives the closing balance. The daily calculation includes the initial opening balance and nets cash on the same date. Weekly tables include each week's daily minimum. Total shortfall is the peak amount needed to reach zero across the horizon.
- Receivables use the entered date plus the collection delay, 0–60 extra calendar days in the UI. The engine also supports probability weighting in basis points, 100% by default. Advice treats the entered date as contractual maturity when pricing discounting. Earlier flows are included on day one and amounts due after week 13 are outside the view.
- Eligible supplier bills use the existing MSME compliance engine. The eligibility control assumes an Udyam-registered micro or small manufacturer or service supplier. The model applies 15 days from acceptance without a written agreement and caps a written credit term at 45 days. For the eligibility control, enter the invoice date if it represents acceptance. Other bills use the entered due date. GST and TDS dates come from the existing deadline engine for a monthly filer with TDS obligations. The UI lets users edit the amounts but uses the generated dates for taxes, wages and rent.
- Advice prices future invoices using the current bid assumptions and one-day settlement. It checks short days in order and greedily chooses the lowest cost per rupee of net cash that improves the day's balance, breaking ties by earliest maturity. An advance replaces the original receipt. The engine removes selections it can drop without worsening the gap to the buffer. If a gap is unavoidable or the greedy plan leaves it open, the UI reports the remaining amount.
- The late-payment comparison reserves fixed outflows, then pays supplier bills in due-date order when the full amount is available. An eligible bill paid after its due date or still unpaid at the horizon is flagged. The cash forecast itself shows scheduled outflows at their due dates so it exposes funding gaps. The standalone calculator compares late-payment risk when the selected demo receivable's face value and due date match the estimate.

## Defaults and uncertainties

- The 9% annual rate, 0.5% invoice fee, ₹0 flat fee and 18% GST on fees are illustrative. They are editable on both pages, with the forecast bid controls under **Forecast assumptions**. The 9% figure is an input example, not a market average. Check actual bid pricing, eligible invoices, platform fees and applicable GST.
- Settlement depends on platform and banking schedules, including weekends and holidays. Actual receipt dates, counterparty participation, bid availability and supplier prioritisation may differ. The forecast uses standard tax dates and does not include individual extensions, penalties or tax effects. A 43B(h) flag signals projected payment timing for review.
- Forecast changes are saved in the current tab's session storage when valid. Editing assumptions clears the applied scenario, and opening the standalone estimator starts with its own defaults.
- To change defaults in the repository, edit the bid and settlement constants in [discount.ts](../apps/ca-workbench-web/lib/cash/discount.ts) or the dated flows, opening cash and buffer in [demoData.ts](../apps/ca-workbench-web/lib/cash/demoData.ts). A new tab session uses the updated defaults.
