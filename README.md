<div align="center">

# Kosh AI

**GST compliance for micro-enterprises, done where the work already happens: on WhatsApp, in Tally and at the CA's desk.**

[![tests](https://github.com/loktrishal-05/Kosh-AI/actions/workflows/test.yml/badge.svg)](https://github.com/loktrishal-05/Kosh-AI/actions/workflows/test.yml)
![filing](https://img.shields.io/badge/filing-simulated-b60205)
![money](https://img.shields.io/badge/money-Decimal%20only-0b6b57)

**[Open the live app](https://kosh-ai-web.vercel.app)** · On the sign-in page, choose **Continue as CA** or **Continue as business owner**. To see bills matched with GSTR-2B, sign in as the CA and switch client to **Nandini Electricals & Hardware**.

> **WhatsApp during the hackathon:** bills go to Meta's WhatsApp test number **+1 555 635 6331**. Meta lets a test number
> exchange messages only with phones registered in our Meta app, and Kosh accepts bills only from registered owner phones.
> A message from any other phone gets no reply. To try it, ask the team to register your number, or watch the demo video.

</div>

![Kosh AI landing page](docs/assets/landing.jpg)

Tech4Bharat, problem statement **3.1: Micro enterprises lose time and profit to compliance paperwork.**

## The problem

A small trader pays ₹1,500–3,000 per GST filing and spends 15–20 hours a month on paperwork. Bills pile up in a bag or a
WhatsApp chat until the accountant collects them. Credit is lost when suppliers file badly, e-way bills are made at the last
minute, and notices arrive before anyone has noticed a problem. The owner often understands little of the return filed in
his name.

## What Kosh does

Other GST tools start once the data has reached the CA. Kosh brings in everyone whose actions decide a small business's GST
(the owner, the supplier, the transporter and the CA), each in their own language and channel. The CA receives work that is
already sorted.

| Problem statement | In Kosh |
|---|---|
| Bills pile up until the accountant collects them | The owner sends a photo or PDF on WhatsApp. Kosh reads it, checks the GSTIN, rate, totals and s.17(5) blocked credit, refuses duplicates and replies in seconds. The bill appears in the CA's view of that client. |
| Owners lose credit when suppliers file badly | The CA matches the bills against GSTR-2B in one click. Each difference is named in words, credit is split into *claim now*, *wait for the supplier* and *blocked*, and the supplier gets a reminder they can answer with one tap. |
| 15–20 hours of paperwork | Bills become Tally vouchers. Nothing reaches Tally until the owner approves the exact entry (content hash shown). The CA's queue shows which client needs attention today. |
| Consignments held at checkpoints | E-way bill preparation with the Rule 138E check, sent to the driver on WhatsApp, and a draft reply to a MOV-07 detention. |
| Notices arrive before anyone noticed | Before filing, Kosh runs the checks behind DRC-01B and DRC-01C. A deadline calendar covers GST, TDS and advance tax, with a late fee and interest calculator. |
| The owner does not understand the return | The owner's page explains the month in English, Hindi or Kannada and can read it aloud. **Ask Kosh** answers questions in all three. |
| Preparing and filing must stay apart | Kosh prepares. Filing is simulated and needs the owner's OTP, bound to the hash of the draft being filed. Every step is written to a hash-chained audit trail. |
| Rules keep changing | Rates, slabs and deadlines live in one deterministic engine with tests, never in a model's answer. A rule change shows which clients it affects. |

## How a bill moves

```
Owner (WhatsApp)  ──photo──▶  Kosh reads and checks  ──▶  Bill in the CA's client view
                                                              │
                         GSTR-2B match ◀──────────────────────┤
                         (claim now / wait / blocked,         │
                          one-tap supplier reminder)          ▼
                                                       Tally entry prepared
                                                              │
Owner approves the exact entry (hash) ◀───────────────────────┘
        │
        ▼
Tally connection posts it  ──▶  audit trail (hash chain)
```

## Screenshots

| | |
|---|---|
| **The CA's clients, ranked by what needs attention** | ![Clients](docs/assets/workbench-clients.jpg) |
| **A client's bills against GSTR-2B, each difference named** | ![GSTR-2B match](docs/assets/workbench-client-2b.jpg) |
| **The bill card on WhatsApp** (drawn from the bot's real replies; the pilot uses Meta's test number) | ![WhatsApp bill card](docs/assets/whatsapp-bill-card.png) |
| **The owner's month in plain words, read aloud in three languages** | ![Owner view](docs/assets/owner-phone.jpg) |
| **Tally approvals: approved by the owner, then posted by their paired Tally PC** | ![Tally approvals](docs/assets/tally-approvals.jpg) |
| **Audit trail you can verify** | ![Audit trail](docs/assets/audit-trail.jpg) |

## Built for trust

- **Numbers come from code, not a model.** GST, credit, 2B matching, late fees and Tally XML come from a deterministic
  engine using `Decimal` money. AI reads bills and writes plain-language explanations. If an answer introduces a number the
  engine did not produce, Kosh falls back to its rules.
- **Personal data is masked before any AI call.** PAN, Aadhaar, phone numbers, emails and bank details are removed from the
  text first ([privacy tests](tests/agents/test_privacy.py)).
- **Tenant isolation in the database.** Postgres row-level security on every tenant table. A CA reaches a client only through an
  accepted link, and inside a client the CA prepares work while approving and filing stay with the owner.
- **Human in the loop.** Tally posting needs the owner's approval of the exact content. Filing needs an OTP bound to the
  draft. Both are recorded in an append-only, hash-chained audit log.

## Architecture

| Part | Path | What it does |
|---|---|---|
| Workbench | `apps/ca-workbench-web` | Next.js app for the CA and the owner, in English, Hindi and Kannada |
| API | `apps/api-gateway` | FastAPI: sign-in and roles, WhatsApp webhook, bills, 2B match, Tally approvals, audit |
| Engine | `packages/deterministic-tax-engine` | GST, TDS, 2B reconciliation, e-way bill, Tally XML, deadlines |
| Agents | `packages/agents` | Bill reading, reconciliation and chase, logistics, explanation; masking before every model call |
| Tool servers | `packages/mcp-servers` | Portal, Tally and messaging tools behind one JSON-RPC interface |
| Database | `infra/migrations` | Postgres schema with row-level security and the audit chain |
| Ledger model | `ml/` | Optional small on-server model that files bank-statement rows under a ledger head, with no API key |

Production runs on Vercel (web and API) with Neon Postgres and the WhatsApp Cloud API.

## Run it locally

```bash
git clone https://github.com/loktrishal-05/Kosh-AI && cd Kosh-AI
python -m venv .venv && source .venv/bin/activate
pip install pytest httpx uvicorn fastapi "pydantic>=2" \
  -e packages/deterministic-tax-engine -e packages/mcp-servers -e packages/agents -e apps/api-gateway
uvicorn --factory taxsetu_api.main:create_app --port 8000

cd apps/ca-workbench-web && npm install && npm run build && npm run start   # http://localhost:3000
```

Settings are environment variables; see [`.env.example`](.env.example). For a shared environment, set a long random
`HITL_SIGNING_SECRET`. Postgres is optional locally: `docker compose -f infra/docker-compose.yml up -d postgres`, then set
`DATABASE_URL_APP`.

## Tests

```bash
pytest tests -q                                  # engine, agents, API, and Postgres isolation when a database is set
cd apps/ca-workbench-web && npm test             # workbench logic and type checks
```

CI runs both suites on every pull request, including a browser journey against Postgres.

## Documentation

| Topic | Document |
|---|---|
| Accounts, roles and every API route | [AUTH.md](docs/AUTH.md) |
| WhatsApp bill intake | [WHATSAPP.md](docs/WHATSAPP.md) |
| Tally entries, approvals and the Tally connection | [TALLY.md](docs/TALLY.md) |
| GSTR-2B import and matching | [IMPORT.md](docs/IMPORT.md) |
| Deadlines, notices and compliance checks | [COMPLIANCE.md](docs/COMPLIANCE.md), [NOTICES.md](docs/NOTICES.md) |
| Ask Kosh | [ASSISTANT.md](docs/ASSISTANT.md) |
| How bill reading was measured | [LIVE_CLAUDE.md](docs/LIVE_CLAUDE.md) |
| Pricing and the business model | [BUSINESS.md](docs/BUSINESS.md) |
| Running and monitoring production | [OPERATIONS.md](docs/OPERATIONS.md) |

## Limits

- Filing is simulated against a mock portal. Nothing in this repository can file a real return.
- WhatsApp runs on Meta's test number (+1 555 635 6331): only registered phones can send bills. A verified business number removes this limit.
- Hindi and Kannada text awaits review by native speakers.

## License

[MIT](LICENSE). See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).
