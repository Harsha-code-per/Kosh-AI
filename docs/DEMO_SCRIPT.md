# Kosh AI final demo script

GAVS Tech4Bharat · MSME Finance and Compliance · problem 3.1, Agentic AI  
Prototype due 15 December 2026 · On-site final 27 December 2026

## Before the demo

- Use a fresh browser profile and a fresh tab so saved sessions, language choices and cash assumptions start clean. Keep the workbench and the local fallback files ready. Sign out after rehearsing so judges see the one-click entry.
- Set the workbench to English for the clicks below. Check Hindi and Kannada on **Owner view**, then return to English. Rehearse **Ask Kosh**, **Send** and **Listen** on the presentation device. Check volume, mute, microphone permissions and available voices. Keep the question ready to type.
- Charge the laptop and phone, pack the charger, and have the hotspot ready. Keep the deck, screenshots and this script available locally.
- Use generated examples. For live audit verification, queue a separate profile with an admin-created owner or CA account in a prepared test tenant. With only Demo admin available, use the audit screenshot as described below.

## Five-minute main path

| Time | Click and point | Say |
|---|---|---|
| 0:00–0:30 | Open the [workbench](https://taxsetu-workbench.vercel.app). On **Sign in**, click **Demo admin: sign in with one click**. Wait for **Exception Matrix** and point to the client queue. | “Kosh AI helps a CA see which clients need attention first. You’re looking at generated demo data in the live workbench.” |
| 0:30–1:05 | Under **Overview → Clients**, click **Pending Vendor 2B Responses** and open the first business name. Point to an unmatched or missing row in the reconciliation. | “When a supplier fails to report an invoice, the buyer can lose access to input tax credit. The reconciliation gives the CA a specific invoice to follow up on.” |
| 1:05–1:55 | Under **Compliance → GST notices**, click **ASMT-10** under **Load a synthetic example**, then **Analyse notice**. Point to the extracted reply date and reply guidance. Click **MSME payments** and point to any flagged invoice and the CA caveat. | “The notice assistant pulls out the reply deadline and prepares a checklist for review. The payables tracker flags late micro and small supplier payments that can defer a buyer’s deduction under section 43B(h).” |
| 1:55–2:55 | Under **Cash and funding → Cash forecast**, point to the first shortfall, then click **Apply plan**. Point to the before-and-after cash balances and the plan cost. Click **Invoice discounting** and point to net proceeds and effective annualised cost. | “The 13-week forecast shows where cash runs short and compares what happens if an invoice is paid early through discounting. These rates are illustrative, and the comparison submits no financing request.” |
| 2:55–3:55 | Under **Insights → Owner view**, select **English** if needed. Click **Ask Kosh**, type “How much GST is due?” in **Your question**, then click **Send**. Point to the matching value on the owner card and **Figures used**. Click **Listen** if available. | “Ask Kosh explains the numbers already on the page in English, Hindi or Kannada, with typed or spoken questions and read-aloud answers. This answer comes from built-in rules, and the assistant cannot file, pay or edit anything.” |
| 3:55–4:30 | Under **Insights → Audit trail**, point to the owner or CA access requirement. In the prepared profile, click **Audit trail → Verify chain now** and point to **Chain status**. With just Demo admin, show the local human-gate screenshot. | “Neon isolates tenant rows and the hash chain detects changes to recorded entries. The screenshot shows the simulated approval path, where a human uses an OTP bound to the exact draft.” |
| 4:30–5:00 | Show the deck’s **Trust and evidence** and **Path to a venture** slides. Point to the test evidence and the prospective CA firm customer. | “We checked the books engine by hand, across 30 simulated shops, and ledger by ledger in real TallyPrime. Our first commercial hypothesis is selling CA firms a per-client subscription, which we’d test in a pilot.” |

## 90-second short path

| Time | Click and point | Say |
|---|---|---|
| 0:00–0:20 | Open the workbench and click **Demo admin: sign in with one click**. Point to the **Exception Matrix** and its vendor 2B filter. | “Kosh AI brings the CA’s client exceptions into one queue. These clients are generated for the demo.” |
| 0:20–0:40 | Click **Compliance → GST notices → ASMT-10 → Analyse notice**. Point to the reply date. | “A short reply window can turn a mismatch into an urgent job. This gives the CA a date and a checklist to check against the notice.” |
| 0:40–1:00 | Click **Cash and funding → Cash forecast → Apply plan**. Point to before and after. | “We model the cash gap and the cost of bringing an invoice forward. The rates are illustrative.” |
| 1:00–1:30 | Click **Insights → Owner view → Ask Kosh**. Type “How much GST is due?”, click **Send**, and point to **Figures used**. | “The owner can hear an explanation in English, Hindi or Kannada using the numbers on screen. We prepare the work for human review, and every filing in the demo is simulated.” |

## If the network, API or voice fails

Say “I’ll use saved captures and the documented examples.” Switch immediately on a failed login or disconnected page. If the workbench still navigates, continue with the notice example and cash forecast, and use the local fallback for Ask Kosh and audit verification. If speech fails, type the question or read the text answer aloud.

1. Open the local [sign-in capture](assets/signin-demo-button.png), [client matrix](assets/workbench-matrix.jpg) and [2B reconciliation](assets/workbench-2b-diff.jpg). Point to the one-click button, priority queue and mismatch. For the short path, show the matrix and move straight to the notice example.
2. Show [notice deadline order](NOTICES.md#deadline-order) and the ASMT-10 reply route, then [MSME and calendar rules](COMPLIANCE.md#rules-used-by-the-engines) and the [worked discount estimate](CASH.md#discount-estimate). Point to the printed date taking precedence and the distinction between invoice face value and early net cash.
3. Show the saved [owner view](../apps/ca-workbench-web/public/deck/owner-mobile-en.png), the [Ask Kosh example answer](ASSISTANT.md#contract) and the [human-gate capture](assets/storyline-3-human-gate.jpg). Point to the example’s supplied figure and `source: rules`, then the saved OTP and audit evidence. Identify these as saved examples.
4. For the technical close, show the [books verification notes](BOOKS.md#verification-see-the-readme-table) and the [Groq run](LIVE_CLAUDE.md#first-live-result-30-nov-2026-groq-openaigpt-oss-120b-not-claude). The [local deck](../apps/ca-workbench-web/public/deck/slides.html) uses bundled images.

## Judge Q&A

| Question | Answer |
|---|---|
| 1. Who would pay? | Start with CA and accounting firms serving micro-enterprises. They already handle the work and can test whether one queue reduces review time. We’re leaving market sizing out until we can substantiate it. |
| 2. What could you charge for? | Test a per-active-client monthly subscription against a firm plan with a fixed allowance. An onboarding fee is another option for assisted setup. These are pricing hypotheses. |
| 3. Why does the problem matter now? | Late micro and small supplier payments can defer the buyer’s deduction, while missing supplier filings can put ITC at risk. Overdue receivables add cash pressure, and Budget 2026–27’s TReDS mandate for CPSE buyers is market context. See MSMED Act s.15, Income-tax Act s.43B(h), GST DRC-01C and the Union Budget 2026–27. |
| 4. Why use this instead of a chatbot? | Five bounded agents prepare work around a deterministic engine. Ask Kosh explains the active screen’s facts, and the workflow produces checks, a review queue and an approval trail. |
| 5. How do you stop unsafe actions and invented numbers? | Ask Kosh refuses filing, payments and changes. A model answer with a number absent from the screen’s figures falls back to rules. The filing simulation requires a human OTP bound to the draft hash. |
| 6. How do you handle privacy? | Postgres row-level security scopes records to their tenant. Admin-created accounts use scrypt password hashes. Ask Kosh sends the question and relevant screen facts to the API and does not log them. If a model provider is enabled, it can receive those supplied facts. |
| 7. What’s real and what’s simulated? | The hosted workbench, API, Neon database and account sign-in are real. The demo workspace uses generated data and filing is simulated. Earlier TallyPrime verification used the real program, which has since been uninstalled. |
| 8. What technical evidence can you show? | About 1,009 Python tests, 142 workbench tests, green CI and a 40-step production smoke script. The books matched hand calculations, 30 simulated shops and real TallyPrime ledgers. Local-build Lighthouse mobile scores were 100 accessibility, best practices and SEO, and 65 performance. |
| 9. Has the AI been tested live? | The Groq open-source `gpt-oss-120b` run passed 32 of 33 synthetic text cases, including 25/25 ledger suggestions and 8/8 bill field cases. Claude has yet to run live. On the live site, Ask Kosh answers through that same Groq model (key held in Vercel) and falls back to the built-in rules if the model is unavailable or returns a number that is not on the screen. Claude itself has not been run. |
| 10. What would you build and measure next? | Review Hindi and Kannada with native speakers, run a pilot with CA firms, and measure time per review, corrections and willingness to pay. Pursue a real GSP sandbox run and assess ERI access separately. |

## Do not claim

- Live filing, live payment, live financing, a verified real GSP connection, or a built ERI integration. People approve the simulated filing workflow with their own OTP.
- Production Claude, validated photo reading, or real-world accuracy from the synthetic Groq run.
- Customer traction, measured savings or a pilot result. The impact numbers are a model. Label any figures from the hackathon brief “from the problem statement.”
- Universal Tally compatibility, a Tally run on demo day, or live tenant audit verification using Demo admin.
- Binding tax figures, quoted discount rates or native-reviewed translations. Statutory sources can differ, so say “verify with your CA.” Hindi and Kannada are first drafts, and browser voice quality varies by device.
