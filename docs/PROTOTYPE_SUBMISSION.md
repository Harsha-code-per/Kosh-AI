# Tech4Bharat prototype submission

**Kosh AI · Problem 3.1 · MSME Finance and Compliance**

Kosh AI is a GST workbench for chartered accountants and the small businesses they serve. The CA starts in a client queue, finds a purchase missing from GSTR-2B, reviews a supplier reminder and stages a checked Tally entry. The owner sees the GST credit at risk in Hindi and approves the exact batch. A saved GSTR-3B simulation shows the owner’s single-use filing OTP tied to the GST draft. The CA pays by client allowance. The owner uses Kosh free. [Demo and route check, 16 Dec 2026](DEMO_SCRIPT.md) · [Business case, 16 Dec 2026](BUSINESS.md)

## What to submit

- **Presentation.** [Paste-ready slide text](DECK.md) and [CA-first demo script](DEMO_SCRIPT.md). The opening slides introduce the CA, the owner and the reason to pay. The deck covers their roles, three competitors, the workflow, pricing and market size.
- **App and source.** [Live app](https://kosh-ai-web.vercel.app) and [source repository](https://github.com/loktrishal-05/Kosh-AI). The batch handoff uses CA and Owner accounts in the same test tenant.
- **Existing video evidence.** [Launch film](https://drive.google.com/file/d/1IvURcGzEn39LC_90PNz5x6MewT3-Sznk/view?usp=sharing) and [local cut](assets/video-explanation.mp4).
- **Supporting evidence.** [Saved GST filing simulation](assets/storyline-3-human-gate.jpg), [AI evaluation](LIVE_CLAUDE.md), [WhatsApp test-phone run](WHATSAPP.md#live-phone-run-10-dec-2026), [language review](I18N_REVIEW.md) and the CI evidence below.

## Prototype evidence

These results are from the prototype evidence recorded in the repo on 15 December 2026.

- **AI in production:** bill reading and Ask Kosh (English, Hindi, Kannada) run on a Lyzr Studio agent (Claude Sonnet 5.5) on the hosted deployment, with Groq and rules as fallbacks.
- **Bill reading:** since 14 December our server reads every bill photo and only masked text reaches the AI. On the 40 generated bills, 30 (75%) were accepted and correct, 10 asked a person to check a field, and none was accepted with a wrong field. When the photo itself was sent to the model (10 December), all 40 were accepted and correct. Of 10 public-format sample invoices, one was accepted and correct and nine were routed to review, with zero silent errors. Consented shop-bill accuracy remains unmeasured. [Details](LIVE_CLAUDE.md) · [Accuracy table](../README.md#privacy-what-reaches-the-ai)
- **Privacy:** GSTIN, PAN, Aadhaar, phone, e-mail, UPI, IFSC and bank account numbers are replaced with placeholders before any AI call and restored on our server afterwards, then the GSTIN checksum and totals are checked again. A photo our server cannot read is refused with nothing sent. Checked on production on 14 December 2026. [What reaches the AI](../README.md#privacy-what-reaches-the-ai)
- **WhatsApp:** the free Meta test number returned a checked card, and Approve staged exactly one batch through the local gateway and tunnel. The hosted webhook has verified with Meta. A phone-to-hosted-gateway run after the app-secret fix is pending. [Bill card](assets/whatsapp-bill-card.png) · [Approval](assets/whatsapp-approve.png) · [Hosting status](https://github.com/loktrishal-05/Kosh-AI/issues/4)
- **Quality:** release commit `917e383489e93496ffdc1d11aaf1e16346dd4f50` passed CI with 1,140 Python passes, six skips, 177 workbench passes, type checking and the production build; `npm audit` reports no vulnerabilities. On the same commit the production browser run passed all nine scenarios, including all 24 workbench routes at desktop and phone widths, and the uptime run passed all six checks. [Release CI](https://github.com/loktrishal-05/Kosh-AI/actions/runs/49494687870) · [Browser run](https://github.com/loktrishal-05/Kosh-AI/actions/runs/49499050704) · [Uptime run](https://github.com/loktrishal-05/Kosh-AI/actions/runs/49499083585)
- **Current main.** Commit `f736533` on `main` (16 Dec 2026): the `tests` and `e2e` CI runs passed. The counts above are from `917e383`, the release commit before it.
- **Languages.** The 10 December 2026 back-translation covered the owner-screen text in Hindi and Kannada. **TODO · Complete native-speaker review.** [Language review](I18N_REVIEW.md)
- **TODO · Record pilot timings, corrections and willingness to pay with real shops and a CA firm. Measure bill-reading accuracy on consented shop bills. Confirm Meta-approved supplier templates and phone-to-hosted-gateway delivery.** [Pilot plan](PILOT_PLAN.md) · [Bill test kit](BILL_TEST_KIT.md) · [WhatsApp status](WHATSAPP.md)

## Submit as team lead

The Prototype Development deadline moved to 16 December 2026 (the HackCulture dashboard read 13 December on 6 December and 15 December on 10 December), so confirm the closing time on the dashboard before submitting. HackCulture allows the registered team leader to create and manage the entry. Submit the matching deck and evidence against the verified release commit, then retain the confirmation and commit SHA. [Official timeline](https://www.thegavshackathon.com/timeline) · [HackCulture event](https://hackculture.io/hackathons/tech4bharat-gavs-hackathon)
