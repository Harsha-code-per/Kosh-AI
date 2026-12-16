# Kosh AI · Tech4Bharat pitch deck

Paste each numbered heading and its body into one slide. Keep the source lines in small type. Use the [demo script](DEMO_SCRIPT.md) for click cues and narration.

## 1. One missing supplier bill, two people who need to act

**Kosh AI · GST for small businesses and their chartered accountants**

The CA needs to find which client’s purchase is missing from GSTR-2B and follow up with the supplier. The shop owner needs to know what that gap means for their GST bill and what they need to approve.

*Source · [Prototype submission](PROTOTYPE_SUBMISSION.md), 15 Dec 2026 evidence notes.*

## 2. The CA starts with the client queue

The CA opens Lakshmi Textiles from the client queue and finds a purchase missing from GSTR-2B. They review a reminder for the supplier, then stage a checked purchase entry for Tally and see that it is waiting for owner approval.

**Why the CA pays**

One queue shows where to spend review time across clients. The CA can go from a GST credit exception to supplier follow-up and track the Tally handoff in the same workbench.

*Source · [Business case](BUSINESS.md#who-pays) and [demo route check](DEMO_SCRIPT.md), 16 Dec 2026. Generated example.*

## 3. The owner sees what the gap means in Hindi

The owner of Lakshmi Textiles opens their GST home in Hindi. They see how much less GST they could pay once suppliers file or correct their bills. They review and approve the staged purchase entry.

**The owner uses Kosh free. The CA pays for the practice workspace.**

*Source · [Business case](BUSINESS.md#who-pays) and [demo route check](DEMO_SCRIPT.md), 16 Dec 2026. Generated example.*

## 4. Who does what

| The CA prepares and follows up | The owner decides |
|---|---|
| Checks purchases against GSTR-2B and reviews supplier reminders | Sees GST due and credit at risk in their language |
| Stages the Tally batch and tracks its status | Approves the exact staged Tally batch |
| Prepares GST return figures | Authorises the exact GST draft with a single-use OTP in the filing simulation |

**Demo exit point**

After the Tally approval, show the saved simulated GSTR-3B filing. The portal rejects the wrong OTP and accepts a valid single-use OTP tied to the draft.

*Source · [Role permissions](AUTH.md), 16 Dec 2026 repo revision. [Saved GST filing simulation](assets/storyline-3-human-gate.jpg), recorded in the repo 7 Nov 2026.*

## 5. Three competitors a GST practice could consider

| Competitor | Where it overlaps | Published pricing in the repo |
|---|---|---|
| GST Co-pilot | GST reconciliation for CA firms | Starter ₹499/month for 15 GSTINs. Professional ₹1,499/month for 50. Both before GST. |
| Vyapar TaxOne (formerly Suvit) | CA document collection, GST reconciliation, WhatsApp and Tally | Price behind sign-up. Listings say about ₹10,000 a year (unverified) |
| ClearTax GST | GST filing and GSTR-2B reconciliation | Public price unavailable in the repo’s check |

*Source · [Competitor notes](BUSINESS.md#competitors), 16 Dec 2026. [TaxOne pricing](https://taxone.vyapar.com/pricing) says every plan has Tally and WhatsApp; its [home page](https://taxone.vyapar.com/) marks WhatsApp automation “coming soon” (checked 16 Dec 2026).*

## 6. What only Kosh does

1. Puts GST exceptions across clients in a CA queue and explains their impact on the owner’s GST bill.
2. Gives the CA a supplier reminder to review when a purchase is missing from GSTR-2B.
3. Lets the CA stage the Tally batch and track its status while the owner approves the exact batch.
4. Gives the owner a GST home in English, Hindi or Kannada, with a separate OTP step for the exact GST draft in the filing simulation.

*Source · [Business case](BUSINESS.md#what-only-kosh-does-the-slide) and [demo route check](DEMO_SCRIPT.md), 16 Dec 2026. These four points describe Kosh’s workflow as a whole.*

## 7. The CA pays by client count

| Plan | Price | Client allowance |
|---|---|---|
| Business owner | Free | Covered by the CA plan |
| CA Starter | Free | Up to 5 clients |
| Practice | ₹999/month or ₹9,990/year | Up to 30 clients |
| Firm | ₹2,499/month | Up to 100 clients, then ₹25 per additional client per month |

Prices exclude 18% GST. Optional automatic GSTR-2B fetch is priced at ₹99 per client per month. The base plans use manual GSTR-2B import.

Kosh’s model earns from CA subscriptions and the optional CA add-on. At the monthly Practice price with 30 clients, the price is about ₹33 per client. The pilot will test willingness to pay.

*Source · [Kosh pricing and model](BUSINESS.md#pricing-and-why-it-is-not-a-guess), 16 Dec 2026. [Pilot plan](PILOT_PLAN.md), 14 Dec 2026 repo revision.*

## 8. Market size starts with the paying practice

**About 1.55–1.6 lakh practising CAs in India**

India had 1.67 crore active GST taxpayers on 30 June 2026, 13.6 lakh of them composition. Kosh’s first buyer is the CA practice serving the small ones; that group is not yet sized.

*Source · [GSTN, 9 Years of GST](https://tutorial.gst.gov.in/offlineutilities/gst_statistics/9YearsReport.pdf), page 3. ICAI Annual Report 2024–25, via [Market size](BUSINESS.md#market-size).*

## 9. What the prototype shows

- The CA can find a GSTR-2B gap in a generated client record, prepare the reminder and stage a Tally batch.
- The owner can see the GST impact in Hindi and approve the exact batch.
- The saved GST filing simulation shows a draft-bound OTP check.

**Next evidence**

Measure CA review time, bill corrections and willingness to pay in the pilot. Measure bill-reading accuracy on consented shop bills.

*Source · [Prototype evidence](PROTOTYPE_SUBMISSION.md#prototype-evidence), 15 Dec 2026 repo revision. [Pilot plan](PILOT_PLAN.md), 14 Dec 2026 repo revision.*
