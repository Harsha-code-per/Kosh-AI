# Tech4Bharat prototype submission

**Kosh AI · Problem 3.1 · MSME Finance and Compliance**

Kosh AI reads supplier bill photos, checks the invoice fields and GST calculations, and prepares purchase drafts for review. CAs can reconcile purchases against GSTR-2B and draft supplier reminders. The owner approves a specific Tally batch content hash. The filing demo uses a simulated portal with an OTP bound to the draft.

## What to submit

- [Live app](https://kosh-ai-app.vercel.app) (one-click demo sign-in; the older taxsetu-workbench.vercel.app address still works) and [source repository](https://github.com/loktrishal-05/Kosh-AI)
- **Deck:** "Kosh AI - Tech4Bharat", 17 slides in the app's light theme, including the privacy slide (client data stays on our server). Its cover and closing slides carry clickable **Video Explanation** (the launch film below), live-app, source and screenshot buttons. [PDF on Drive](https://drive.google.com/file/d/1fHtxaJGoeyY0-IIi0cWmrJ19jxxrZlMJ/view?usp=sharing)
- **Video Explanation:** 94-second launch film recorded on the live app: the problem, then bill reading, privacy masking, Tally approval, GSTR-2B match, supplier reminder, WhatsApp and the owner view in English, Hindi and Kannada, narrated in an ElevenLabs Indian English voice with captions in the frame. [Watch on Drive](https://drive.google.com/file/d/1IvURcGzEn39LC_90PNz5x6MewT3-Sznk/view?usp=sharing) · the earlier 69-second cut stays in [assets/video-explanation.mp4](assets/video-explanation.mp4)
- Supporting material: [demo script](DEMO_SCRIPT.md), [AI evaluation](LIVE_CLAUDE.md), [WhatsApp run](WHATSAPP.md#live-phone-run-10-dec-2026), [language review](I18N_REVIEW.md)
- The release commit verified by CI and the production smoke check

## Prototype evidence

- **AI in production:** bill reading and Ask Kosh (English, Hindi, Kannada) run on a Lyzr Studio agent (Claude Sonnet 5.5) on the hosted deployment, with Groq and rules as fallbacks.
- **Bill reading:** since 14 December our server reads every bill photo and only masked text reaches the AI. On the 40 generated bills, 30 (75%) were accepted and correct, 10 asked a person to check a field, and none was accepted with a wrong field. When the photo itself was sent to the model (10 December), all 40 were accepted and correct. Of 10 public-format sample invoices, one was accepted and correct and nine were routed to review, with zero silent errors. Consented shop-bill accuracy remains unmeasured. [Details](LIVE_CLAUDE.md) · [Accuracy table](../README.md#privacy-what-reaches-the-ai)
- **Privacy:** GSTIN, PAN, Aadhaar, phone, e-mail, UPI, IFSC and bank account numbers are replaced with placeholders before any AI call and restored on our server afterwards, then the GSTIN checksum and totals are checked again. A photo our server cannot read is refused with nothing sent. Checked on production on 14 December 2026. [What reaches the AI](../README.md#privacy-what-reaches-the-ai)
- **WhatsApp:** the free Meta test number returned a checked card, and Approve staged exactly one batch through the local gateway and tunnel. The hosted webhook has verified with Meta. A phone-to-hosted-gateway run after the app-secret fix is pending. [Bill card](assets/whatsapp-bill-card.png) · [Approval](assets/whatsapp-approve.png) · [Hosting status](https://github.com/loktrishal-05/Kosh-AI/issues/4)
- **Quality:** release commit `917e383489e93496ffdc1d11aaf1e16346dd4f50` passed CI with 1,140 Python passes, six skips, 177 workbench passes, type checking and the production build; `npm audit` reports no vulnerabilities. On the same commit the production browser run passed all nine scenarios, including all 24 workbench routes at desktop and phone widths, and the uptime run passed all six checks. [Release CI](https://github.com/loktrishal-05/Kosh-AI/actions/runs/49494687870) · [Browser run](https://github.com/loktrishal-05/Kosh-AI/actions/runs/49499050704) · [Uptime run](https://github.com/loktrishal-05/Kosh-AI/actions/runs/49499083585)
- **Languages:** 16 Hindi and Kannada meaning errors fixed, and the 55 owner-screen lines in each language back-translated with their meaning intact. Native-speaker review is planned for the final.
- **Still for the final:** pilot timings with real shops and a CA firm, consented shop bills, native-speaker review, and Meta-approved supplier templates. [Pilot plan](PILOT_PLAN.md) · [Bill test kit](BILL_TEST_KIT.md)

## Submit as team lead

The Prototype Development deadline moved to 16 December 2026 (the HackCulture dashboard read 13 December on 6 December and 15 December on 10 December), so confirm the closing time on the dashboard before submitting. HackCulture allows the registered team leader to create and manage the entry. Submit the matching deck and evidence against the verified release commit, then retain the confirmation and commit SHA. [Official timeline](https://www.thegavshackathon.com/timeline) · [HackCulture event](https://hackculture.io/hackathons/tech4bharat-gavs-hackathon)
