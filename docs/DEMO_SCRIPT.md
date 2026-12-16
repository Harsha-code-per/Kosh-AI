# Kosh AI demo script

Tech4Bharat · MSME Finance and Compliance · Problem 3.1

Use [slides 1–3](DECK.md) to introduce both people and the reason the CA buys. Start the walkthrough with the CA. Resume the deck at slide 4 after the owner’s GST filing simulation.

## Before the demo

- On a demo-enabled instance, open `/signin` in two browser profiles. Choose **Continue as CA** (`demo.ca`) in one and **Continue as business owner** (`demo.admin`) in the other. Both sign in to the shared demo tenant and can see the same staged batch. See [role permissions](AUTH.md).
- Use the generated **Lakshmi Textiles** example on both sides. The client detail is `/clients/ca-002`. The owner home currently displays that sample business. The Tally batch is a separate tenant record. Match the company name in rehearsal so the handoff is easy to follow.
- In the CA profile, choose **Connected** and enter **Lakshmi Textiles** under **Company name in Tally** at `/tally/setup`. At `/tally`, use **Have a supplier bill?** and **Read this bill** with a generated bill from the [bill test kit](BILL_TEST_KIT.md). For the text-entry backup, choose **Bought goods 50000 plus 18% GST from Gupta Traders** and click **Understand this**. In either flow, click **Add to my batch** once you have a balanced draft and leave it unstaged for the demo.
- Keep the [saved GSTR-3B OTP simulation](assets/storyline-3-human-gate.jpg) ready in a tab. The workbench has GST return figures and a filing guide, while OTP authorisation is an API sandbox flow. Use the capture for the filing beat.
- Rehearse in English on the CA side and switch to **हिंदी** on the owner side at presentation time. For an offline fallback, keep the [client reconciliation](assets/workbench-client-2b.jpg), [Hindi owner home](../apps/ca-workbench-web/public/deck/owner-mobile-hi.png), and [Tally approvals](assets/tally-approvals.jpg) captures handy. Use route labels below if older captures differ.

## Three-minute walkthrough

| Time | On screen | Say |
|---|---|---|
| 0:00–0:20 | **CA** · Open the client queue at `/clients`. Point to **Do today** and **Most credit at risk**. Find **Lakshmi Textiles** under **All clients** using the client search. | “This CA has a queue of GST work across clients. It shows where to start, including which businesses have input credit waiting on a supplier.” |
| 0:20–0:45 | Open **Lakshmi Textiles** at `/clients/ca-002`. In **Purchase register ↔ GSTR-2B**, select **Missing in 2B** and point to a row for **Kaveri Supplies & Sons**. | “Here’s a purchase in Lakshmi Textiles’ books that hasn’t appeared in GSTR-2B. The CA can see the supplier and the invoice to follow up on.” |
| 0:45–1:05 | Open vendor risk at `/vendors`. Find **Kaveri Supplies & Sons**, click **Chase**, and show the draft and **Copy reminder**. | “The CA reviews a reminder asking the supplier to check their GST filing. We’re showing the draft for review.” |
| 1:05–1:35 | Open `/tally/approvals`. In **Review and send**, show the prepared purchase entry and balanced totals. Click **Stage for approval**. Under **Approval and delivery**, point to the content hash and **Waiting for owner approval**. | “The CA also has a checked purchase entry ready for the books. They stage it for the owner and can see when its status changes.” |
| 1:35–2:00 | **Owner** · Switch to the owner profile at `/owner` and select **हिंदी**. Point to Lakshmi Textiles, GST payable, the hatched credit-at-risk line and the supplier list. | “Here’s the owner’s side of the same GST gap. In Hindi, the owner sees what they owe and how much less they could pay once the supplier files or corrects the bill.” |
| 2:00–2:30 | Open `/tally/approvals` as the owner. Under **आपकी मंज़ूरी के लिए बिल**, match the company, entry summary and content hash, then click **मंज़ूर करें**. Point to the updated status. | “The owner reviews the bill entry and approves this exact Tally batch. That approval is for the books.” |
| 2:30–3:00 | Show the [saved GSTR-3B OTP simulation](assets/storyline-3-human-gate.jpg). Point to the wrong OTP refusal, the accepted single-use OTP tied to the draft hash, and the simulated acknowledgement. | “GST filing is a separate decision. In this sandbox capture, the owner authorises the exact GSTR-3B draft with a single-use OTP. Here you can see the wrong OTP refused and the valid one accepted by the simulated portal.” |

## Seven-minute walkthrough

Use the same sequence. Keep the owner’s OTP simulation as the last demo beat.

| Time | Extend the main path |
|---|---|
| 0:00–0:45 | On `/clients`, show **Where every return is** and **Most credit at risk** before opening Lakshmi Textiles. Explain the reason to pay in terms of triaging client work and following up across the practice. |
| 0:45–1:50 | On `/clients/ca-002`, show the register and 2B side by side. After the missing row, show **Tax mismatch** if present. **Verify with server** is optional in a rehearsed session. Point to eligible and deferred input credit if the check succeeds. |
| 1:50–2:35 | On `/vendors`, expand the supplier’s details to see affected clients, then use **Chase**. Read the draft and show **Copy reminder**. |
| 2:35–3:50 | On `/tally/approvals`, open **Review entry** before staging. Compare the debit and credit totals, stage the batch and point to its hash and waiting status. |
| 3:50–4:55 | Switch to the owner’s `/owner` page, select **हिंदी**, and walk through the GST due, the credit at risk and the supplier list. Use read-aloud if a Hindi voice is available. |
| 4:55–6:00 | Approve the exact staged bill entry from the owner’s `/tally/approvals` view. Briefly use **Refresh batch status** in the CA profile to show how the CA sees the result. Return to the owner story for the close. |
| 6:00–7:00 | Show the saved GSTR-3B simulation. Explain that Kosh can prepare the figures, and the owner’s OTP authorises the specific GST draft in the sandbox. Close on the CA’s subscription and the free owner experience. |

## Judge questions

| Question | Answer |
|---|---|
| Why would a CA pay? | The CA can triage GST exceptions across clients, see the invoices behind a credit gap, prepare supplier follow-up and track the handoff to the owner for Tally approval. [Business case, 16 Dec 2026](BUSINESS.md#who-pays) |
| What does it cost? | Owners are free. CA Starter is free up to 5 clients, Practice is ₹999/month up to 30, and Firm is ₹2,499/month up to 100, before GST. [Pricing and optional add-on, 16 Dec 2026](BUSINESS.md#pricing-and-why-it-is-not-a-guess) |
| How does TaxOne compare? | TaxOne also has WhatsApp and Tally. In this demo, follow what the CA sees in the queue, what the owner sees in Hindi, and who makes each approval. [Competitor sources, 16 Dec 2026](BUSINESS.md#competitors) |
| What has been measured? | The repo records generated and public-format bill checks. Shop-bill accuracy, CA review time and willingness to pay are pilot questions. [Prototype evidence, 15 Dec 2026 repo revision](PROTOTYPE_SUBMISSION.md#prototype-evidence) |

## Route and rehearsal notes

Source check on 16 Dec 2026 against [role access](../apps/ca-workbench-web/lib/access.ts), the [client queue](../apps/ca-workbench-web/app/clients/page.tsx), [client detail](../apps/ca-workbench-web/components/ClientDetail.tsx), [vendor reminders](../apps/ca-workbench-web/app/vendors/VendorScorecard.tsx), [CA batch controls](../apps/ca-workbench-web/components/tally/TallyApprovals.tsx), [owner home](../apps/ca-workbench-web/app/owner/page.tsx) and [role-specific Tally approvals](../apps/ca-workbench-web/components/tally/ApprovalViews.tsx). The owner’s `/owner/approve` photo flow stages and approves its own batch. Use the owner’s `/tally/approvals` view to approve the batch staged by the CA. [Owner photo flow](../apps/ca-workbench-web/components/owner/OwnerBillApproval.tsx)

The **CA-to-owner demo handoff (#99)** scenario in `scripts/e2e_browser.mjs` uses the text-entry backup and checks that the owner approves the same content hash shown to the CA. Run the suite against the local demo-enabled workbench and API before the walkthrough. Use the saved capture for the separate OTP simulation.
