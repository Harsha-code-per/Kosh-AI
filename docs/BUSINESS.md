# Business case

Kosh AI is a prototype. Nothing below is traction or revenue. Prices are set from published costs (below); the pilot ([PILOT_PLAN.md](PILOT_PLAN.md)) checks the usage assumptions and whether CAs choose them. Competitor prices were re-checked on 16 Dec 2026 on each vendor's own page; where a vendor publishes no price, the row says so and marks any listing figure *Unverified*.

## Who pays

| User | What they get | Who pays |
|---|---|---|
| Shop owner (micro-enterprise) | Photograph a bill, approve it in their language, hear what is due | Free. The owner is how data gets in, not the buyer. |
| CA or accounting firm | One exception queue across clients, 2B reconciliation, bill drafts that arrive already checked, Tally posting with approval | **Pays a plan by number of clients** |

Why the CA: the CA already does this work for many micro-businesses, already bills them, and feels the cost of chasing bills and suppliers. One CA brings 30 to 200 owners. Selling to owners one by one is slow and expensive.

## Pricing, and why it is not a guess

Prices are on the landing page (`lib/pricing.ts`). The cost model behind them is code (`lib/costs.ts`), and `lib/costs.test.ts` fails if a paid plan stops covering its running cost with at least 35% left, if an extra client costs more than it pays, or if the 2B add-on stops covering the GSP. Change a rate below and the tests say whether the price still works.

| Plan | Price (before 18% GST) | Per client at full load |
|---|---|---|
| Business owner | Free | n/a. Their CA's plan covers them. |
| CA Starter | Free, up to 5 clients | We pay about ₹66 a month per free CA, as the cost of a CA trying Kosh |
| Practice | ₹999 a month (₹9,990 a year), up to 30 clients | ₹33 |
| Firm | ₹2,499 a month, up to 100 clients, then ₹25 each | ₹25 |
| Automatic 2B fetch (add-on) | ₹99 per client a month | Optional. Without it, the CA downloads 2B from the GST portal (free) and drops the file in. |

### What one client costs us a month (heavy use on purpose)

Assumed usage per client a month: 30 WhatsApp messages from Kosh, 60 bill photos read by hosted AI, 30 questions to the assistant, photos kept for 72 months.

| Line | Rate (source) | ₹ a month |
|---|---|---|
| WhatsApp | Utility message to an Indian number ₹0.115 + 18% GST. Messages the owner sends, and our replies within 24 hours, are free. ([Meta pricing](https://developers.facebook.com/docs/whatsapp/pricing), [Interakt summary of the INR card](https://www.interakt.shop/whatsapp-business-api/whatsapp-business-api-pricing/)) | 4.07 |
| AI | Claude Haiku 5.5: $0.10 per million input tokens, $0.50 per million output ([Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing)). About 1,600 tokens in and 400 out per bill; 6,000 in and 600 out per question. By default the small on-server model reads bills at no per-call cost, so this is the worst case. | 4.37 |
| Storage | Object storage about $0.025 per GB-month (assumption). 0.5 MB a photo, kept 72 months as CGST Act s.36 asks, at steady state. | 4.75 |
| **Per client** | | **13.19** |

Per paying CA, we also count **support, ₹150 a month** (assumption: one support person at ₹30,000 a month for 200 CA accounts) and the **payment gateway fee, 2% + GST** (assumption, typical Indian gateway rate).

Fixed a month: hosting about $79 (web host $20, Postgres $25, API server $24, backups and monitoring $10; [Vercel Pro](https://vercel.com/pricing), [Supabase Pro](https://neon.com/guides/neon-launch-plan-vs-supabase-pro-plan)) = ₹7,110, at ₹90 to the dollar. The team: ₹2,00,000 a month (assumption: three people).

### What a CA pays against what it costs us (from `economics()`)

| CA size | Pays | Costs us | Left | Share left |
|---|---|---|---|---|
| 5 clients (Starter) | ₹0 | ₹66 | −₹66 | n/a |
| 20 clients (Practice) | ₹999 | ₹437 | ₹562 | 56% |
| 30 clients (Practice, full) | ₹999 | ₹569 | ₹430 | 43% |
| 100 clients (Firm, full) | ₹2,499 | ₹1,528 | ₹971 | 39% |
| 150 clients (Firm) | ₹3,749 | ₹2,217 | ₹1,532 | 41% |

**Break-even:** hosting plus the team (₹2,07,110 a month) is covered by about **370 Practice CAs with 20 clients each**, or about **215 Firm CAs with 100**. India has about 1.55 to 1.6 lakh CAs in practice ([ICAI annual report 2024-25, via JurisHour](https://www.jurishour.in/?p=1448116); [Careers360](https://finance.careers360.com/articles/icai-student-and-member-report-2025)), so break-even is about 0.25% of them. There are about 1.5 crore active GST taxpayers ([iPleaders, secondary](https://blog.ipleaders.in/did-gst-create-a-lot-of-new-jobs-in-tax-and-compliance-sector/)).

### Why 2B fetch is an add-on

Fetching 2B and filing through a GST Suvidha Provider costs about ₹60 + GST per GSTIN a month ([SahiGST estimate](https://sahigst.freshdesk.com/support/solutions/articles/31000131736-understanding-gsp-charges)); another provider charges ₹5 a call ([GSTZen](https://gstzen.in/pricing-tax-practitioner)). That is ₹71 per client, more than a Practice CA pays per client. Putting it in every plan would mean either a loss or a price the mentor review already called too high. So the plans use the free 2B download from the portal, and automatic fetch is ₹99 per client for CAs who want it (GSTBrew charges ₹199 per GSTIN for its plan: [GSTBrew](https://gstbrew-staging.pages.dev/pricing)).

### Is it worth it to the CA?

CAs charge a small business about ₹500 to ₹2,500 a month for GSTR-1 and GSTR-3B, more with reconciliation ([IndiaFilings](https://www.indiafilings.com/gst-return-filing/charges), [Patron Accounting](https://www.patronaccounting.com/blog/ca-charges-for-monthly-accounting-india), [TaxGarden](https://taxgarden.in/blog/gst-filing-cost-small-business-india-2026)). Kosh costs a full Practice CA ₹33 per client, which is 1.3% to 6.6% of that fee. CA-side tools cost ₹1,499 a month (GST Copilot) and about ₹20,000 a year (Suvit); see below.

### "What are you trying to get out of it?"

We earn from CA subscriptions, and only from them. The owner never pays, there are no ads, and we never sell taxpayer data. The CA pays because Kosh does the work that eats their month: chasing bills, matching 2B, catching notice-triggering gaps before filing. The owner gets it free because the owner is how the bills get in on time. Each plan keeps 39% to 56% after running costs, and that pays the people who build and run Kosh. At about 370 paying CAs, Kosh pays for itself.

**Still assumptions, to be checked in the pilot:** the usage figures, the support load per CA, the storage rate, the payment gateway rate, the dollar rate, the team cost, and whether CAs choose these plans ([PILOT_PLAN.md](PILOT_PLAN.md), `price_choice`).

## Market size

About **1.55 to 1.6 lakh CAs are in practice** in India (ICAI annual report 2024-25, via the secondary sources above). That is every practising CA; the buyer is the narrower group that serves small GST-registered businesses. On 30 June 2026 India had 1,67,14,646 active GST taxpayers: 1,48,70,332 normal and 13,55,180 composition ([GSTN, 9 Years of GST](https://tutorial.gst.gov.in/offlineutilities/gst_statistics/9YearsReport.pdf), page 3; other registration types make up the rest). The group Kosh sells to, small businesses and the practices serving them, is not yet sized; the pilot should ask each CA how many such clients they carry.

## Competitors

| Product | What it does well | Published price (vendor page, date) | What it does not do that Kosh does |
|---|---|---|---|
| **TallyPrime** | The books most CAs already use | Silver: ₹22,500 + GST one-time (includes one year of updates), or ₹750 a month rental ([Tally](https://tallysolutions.com/buy-tally)) | No phone bill capture by the owner, no multi-client exception queue. Kosh **posts into Tally** rather than replacing it. |
| **Zoho Books** | Cloud accounting with GST | Standard about ₹749 to ₹899 per organisation per month billed yearly, before GST (sources differ: [Zoho India pricing](https://www.zoho.com/in/books/pricing/), [Patron Accounting](https://www.patronaccounting.com/tools/zoho-books-pricing-calculator)) | Per-business, not built around a CA's queue of many micro-clients. English-first. |
| **ClearTax GST** | GST filing and 2B reconciliation at scale | No published price. Its old pricing page is gone (HTTP 410, checked 16 Dec 2026); listings say quote on request ([ProductGrowth](https://productgrowth.in/tools/payments/cleartax/)). *Unverified.* | Aimed at larger filers and firms; no owner-side capture in Hindi/Kannada; no notebook-to-books conversion. |
| **Vyapar / myBillBook** | Billing and invoicing for small shops | Vyapar from about ₹399 to ₹3,399 a year depending on plan; myBillBook about ₹3,490 to ₹3,990 a year (sources differ: [Capterra](https://www.capterra.com/p/180579/Vyapar/pricing/), [myBillBook](https://mybillbook.in/s/mybillbook-vs-vyapar/)) | Sales-side billing; they do not check purchase bills against GSTR-2B or prepare work for a CA. |
| **Khatabook** | Free credit ledger for shops | Free with paid extras ([comparison](https://accountune.com/vyapar-vs-accountune-vs-mybillbook)) | A ledger, not GST compliance. |
| **GST Co-pilot** (gstcopilot.in) | Reconciliation, e-invoice and e-way bills for CA firms | **Vendor page, 16 Dec 2026** ([gstcopilot.in/pricing](https://gstcopilot.in/pricing)), all + 18% GST: Free (1 GSTIN, 3 recon runs a month); Starter ₹499 a month or ₹4,990 a year (15 client GSTINs); Professional ₹1,499 a month or ₹14,990 a year (50 GSTINs); Agency ₹3,999 a month or ₹39,990 a year (unlimited). | Starts from data the CA already has; the owner is not in the loop, so missing bills stay missing. |
| **Vyapar TaxOne** (formerly Suvit) | Data entry automation, document collection, GST reconciliation for CAs | Price hidden behind sign-up on the vendor page ([taxone.vyapar.com/pricing](https://taxone.vyapar.com/pricing), 16 Dec 2026); 7-day free trial. Listings say about ₹10,000 a year ([Capterra](https://www.capterra.com/p/10031523/Suvit/)). *Unverified.* | Same: CA-side only; no owner app, no supplier follow-up. |
| **AI Accountant** | AI bookkeeping on Tally and Zoho for CA firms | No published price: "Our pricing scales with your company" ([aiaccountant.com](https://www.aiaccountant.com/), 16 Dec 2026). *Quote only.* | Bookkeeping-first; no owner app in Hindi/Kannada, no supplier reply loop. |

Checked 16 Dec 2026: TaxOne's [pricing page](https://taxone.vyapar.com/pricing) says every plan includes Tally integration and WhatsApp automation, while its [home page](https://taxone.vyapar.com/) marks WhatsApp automation "coming soon". Treat neither as Kosh's selling point.

**Trial results, 16 Dec 2026 (in progress, not a conclusion).**
- **Vyapar TaxOne:** account created. Data entry is gated behind a Tally company set-up that needs a Windows Tally connector, so the bill-photo upload was not tested. Not run on Linux.
- **GST Co-pilot:** account created. The GST reconciliation module opens. A synthetic purchase register uploaded through the column-mapping step, but the totals stayed at ₹0 afterwards, so the match was not run successfully. The 2B upload was not confirmed. Its purchase upload takes registers, not bill photos, so it cannot test bill reading.
- Next: retry the GST Co-pilot upload and record the match counts, then test TaxOne's bill upload once the connector question is settled. Screenshots not yet taken.

**Where Kosh sits.** The only CA tool with a verified public price is GST Co-pilot: ₹499 for 15 clients, ₹1,499 for 50. Kosh Practice is ₹999 for 30 clients, between the two, and Firm is ₹2,499 for 100. CA Starter is free up to 5 clients, as GST Co-pilot's free tier is for 1. So the price is in the range CAs already pay (the mentor's ₹2,000 to ₹3,000 included), and the owner side, which no competitor has, is free.

Prices marked *Unverified* come from listings, not the vendor. Tally's buy page refuses automated reads (HTTP 403), so the TallyPrime figure above is from the 2 Dec check.

## What only Kosh does (the slide)

1. **The owner and the CA in one loop.** The owner photographs a bill in their own language; the CA sees it already checked in a multi-client queue.
2. **Agents prepare, people approve.** Agents have no filing tool at all. Every post or filing needs a person's approval bound to the SHA-256 of the exact draft. No misread bill reached the books in our photo baseline (0 silent errors in 40 synthetic bills; see [LIVE_CLAUDE.md](LIVE_CLAUDE.md)).
3. **Notebook to double-entry books**, matched ledger by ledger against real TallyPrime with 0 mismatches.
4. **Works with Tally instead of replacing it**, so the CA does not have to switch.
5. **English, Hindi and Kannada with read-aloud** for the owner.

## Risks we should say out loud

- GST data access needs a licensed GSP partner; filing stays with the owner or CA.
- Bill-photo accuracy on real bills is not measured yet (pilot in progress).
- Price sensitivity of micro-businesses is high; that is why the CA pays and the owner is free.
- Hindi and Kannada text still needs native review.
