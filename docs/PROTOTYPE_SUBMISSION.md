# Tech4Bharat prototype submission

**Kosh AI · Problem 3.1 · MSME Finance and Compliance**

Kosh AI reads supplier bill photos, checks the invoice fields and GST calculations, and prepares purchase drafts for review. CAs can reconcile purchases against GSTR-2B and draft supplier reminders. The owner approves a specific Tally batch content hash. The filing demo uses a simulated portal with an OTP bound to the draft.

## What to submit

- [Live app](https://kosh-ai-app.vercel.app) (one-click demo sign-in; the older taxsetu-workbench.vercel.app address still works) and [source repository](https://github.com/loktrishal-05/Kosh-AI)
- **Deck:** "Kosh AI - Tech4Bharat deck (light)", 16 slides in the app's light theme. Its cover and closing slides carry clickable **Video Explanation**, live-app, source and screenshot buttons. [PowerPoint](https://drive.google.com/file/d/1ObM8II_BwOcAhrxhrQZs7yFReFRoy7tP/view) · [PDF](https://drive.google.com/file/d/1NZrfudGQD6OSxLrCqI6FNCb6WYhFJus5/view) · [Drive folder](https://drive.google.com/drive/folders/17mkFXdVpMKH2FFvFz7usmJUT_GprdBE3)
- **Video Explanation:** 94-second launch film recorded on the live app: the problem, then bill reading, privacy masking, Tally approval, GSTR-2B match, supplier reminder, WhatsApp and the owner view in English, Hindi and Kannada, narrated in an ElevenLabs Indian English voice with captions in the frame. [Watch on Drive](https://drive.google.com/file/d/1IvURcGzEn39LC_90PNz5x6MewT3-Sznk/view?usp=sharing) · the earlier 69-second cut stays in [assets/video-explanation.mp4](assets/video-explanation.mp4)
- Supporting material: [demo script](DEMO_SCRIPT.md), [AI evaluation](LIVE_CLAUDE.md), [WhatsApp run](WHATSAPP.md#live-phone-run-10-dec-2026), [language review](I18N_REVIEW.md)
- The release commit verified by CI and the production smoke check

## Prototype evidence

- **AI in production:** bill reading and Ask Kosh (English, Hindi, Kannada) run on a Lyzr Studio agent (Claude Sonnet 5.5) on the hosted deployment, with Groq and rules as fallbacks.
- **Bill reading:** 40/40 generated bills were accepted and correct after deterministic validation. Of 10 public-format sample invoices, one was accepted and correct and nine were routed to review, with zero silent errors. Consented shop-bill accuracy remains unmeasured. [Details](LIVE_CLAUDE.md)
- **WhatsApp:** the free Meta test number returned a checked card, and Approve staged exactly one batch through the local gateway and tunnel. The hosted webhook has verified with Meta. A phone-to-hosted-gateway run after the app-secret fix is pending. [Bill card](assets/whatsapp-bill-card.png) · [Approval](assets/whatsapp-approve.png) · [Hosting status](https://github.com/loktrishal-05/Kosh-AI/issues/4)
- **Quality:** release commit `dc610dbd548617137bd96fbede0496aba0f552f4` passed CI with 1,110 Python passes, six skips, 177 workbench passes, type checking and the production build. The canonical workbench and hosted API passed all 46 production smoke checks and all nine browser scenarios, including navigation across 24 workbench routes at desktop and phone widths. [Release CI](https://github.com/loktrishal-05/Kosh-AI/actions/runs/48689444312)
- **Languages:** 16 Hindi and Kannada meaning errors fixed, and the 55 owner-screen lines in each language back-translated with their meaning intact. Native-speaker review is planned for the final.
- **Still for the final:** pilot timings with real shops and a CA firm, consented shop bills, native-speaker review, and Meta-approved supplier templates. [Pilot plan](PILOT_PLAN.md) · [Bill test kit](BILL_TEST_KIT.md)

## Submit as team lead

The registered HackCulture dashboard showed the Prototype Development phase closing on 15 December 2026 at 11:59 p.m. IST when checked on 10 December (it read 13 December on 6 December). HackCulture allows the registered team leader to create and manage the entry. Submit the matching deck and evidence against the verified release commit, then retain the confirmation and commit SHA. [Official timeline](https://www.thegavshackathon.com/timeline) · [HackCulture event](https://hackculture.io/hackathons/tech4bharat-gavs-hackathon)
