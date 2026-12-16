# Workbench sign-in

Apply [migration 0008](../infra/migrations/0008_users.sql) to Neon by hand as the table owner before deploying this version. The API uses the `taxsetu_app` connection for Postgres. Without a configured database, tenant and user records live in memory for development and disappear when the process restarts.

## Create a user

Set `TAXSETU_ADMIN_KEY` on the API to a secret at least 24 characters long. Use an existing tenant ID from `POST /api/v1/auth/tenants`. The username must be globally unique, 3–40 characters, and contain only lowercase letters, digits, dots, underscores, or hyphens. Passwords must be 10–128 characters. The role can be `OWNER`, `CLERK`, or `CA`.

```sh
curl -X POST 'https://api.example.invalid/api/v1/auth/users' \
  -H 'X-Admin-Key: <admin-key>' \
  -H 'Content-Type: application/json' \
  --data '{
    "tenant_id": "<existing-tenant-uuid>",
    "username": "example.owner",
    "password": "<initial-password>",
    "display_name": "Example Owner",
    "role": "OWNER"
  }'
```

A successful request returns `201` and account metadata and records a `USER_CREATED` audit event. An unknown tenant returns `404`. A duplicate username returns `409`.

## Who can call what

The server decides access; hiding a page in the workbench is not access control. Every `/api/v1` route names its roles with `need(...)`. A route without them fails CI unless it is on the short public list in [`test_route_roles.py`](../tests/e2e-demo/test_route_roles.py). The same test compares this table with the code, so change both together. Paths are relative to `/api/v1`.

Accounts can be `OWNER`, `CA` or `CLERK`. `EMPLOYEE` exists only in development tokens. `BRIDGE` is the token of a paired Tally program.

| Method | Path | Roles | Reason |
|--------|------|-------|--------|
| POST | `/gst/{gstin}/reconcile-2b` | OWNER, CA | The CA runs the match; the owner's credit at risk uses the same figures |
| POST | `/ewb/generate-or-defend` | OWNER, CA, CLERK | Stages an e-way bill or drafts a reply; drivers have no login |
| POST | `/itr/{pan}/compute-and-stage` | OWNER, CA, EMPLOYEE | Income Tax, not GST: an individual can stage their own return |
| GET | `/refund-pathway` | OWNER, CA, EMPLOYEE | Income Tax refund lookup; stores nothing |
| POST | `/hitl/request-otp/{draft_id}` | OWNER, CA, EMPLOYEE | The CA may ask for the OTP; it goes to the taxpayer |
| POST | `/hitl/authorize-filing` | OWNER, EMPLOYEE | Only the taxpayer authorises a filing. A CA never signs for the client |
| GET | `/gsp/status` | OWNER, CA, EMPLOYEE | Whether live GST access is configured |
| POST | `/gsp/otp` | OWNER, CA | The portal texts the taxpayer, so either can start it |
| POST | `/gsp/session` | OWNER, CA | Needs the OTP the taxpayer received |
| POST | `/tally/entry` | OWNER, CA, CLERK, EMPLOYEE | Drafting only |
| POST | `/tally/bank-statement` | OWNER, CA, CLERK, EMPLOYEE | Drafting only |
| POST | `/tally/invoice` | OWNER, CA, CLERK, EMPLOYEE | Drafting only |
| POST | `/tally/batches` | OWNER, CA, CLERK, EMPLOYEE | Stages a batch; nothing posts until it is approved |
| POST | `/tally/setup` | OWNER, CA | Stages new ledgers in the client's Tally |
| GET | `/tally/batches` | OWNER, CA, CLERK, EMPLOYEE | People who draft can follow their batch |
| GET | `/tally/batches/{batch_id}` | OWNER, CA, CLERK, EMPLOYEE | People who draft can follow their batch |
| POST | `/tally/batches/{batch_id}/approve` | OWNER, CA | See the decision below |
| POST | `/tally/batches/{batch_id}/reject` | OWNER, CA | Same people as approve |
| POST | `/tally/aliases` | OWNER, CA, CLERK | Remembers which ledger a payee belongs to |
| GET | `/tally/ledgers` | OWNER, CA, CLERK, EMPLOYEE | Needed to draft |
| POST | `/tally/bridges` | OWNER, CA | Pairs a computer with the client's Tally |
| GET | `/tally/bridges` | OWNER, CA | Same people as pairing |
| DELETE | `/tally/bridges/{bridge_id}` | OWNER, CA | Same people as pairing |
| GET | `/tally/bridge/pending` | BRIDGE | The paired program only; no person's session is accepted |
| POST | `/tally/bridge/ack` | BRIDGE | The paired program only |
| POST | `/tally/bridge/ledgers` | BRIDGE | The paired program only |
| GET | `/whatsapp/supplier-reminders` | OWNER, CA | Reminder status |
| POST | `/whatsapp/supplier-reminders` | OWNER, CA | Sends a message outside Kosh AI |
| POST | `/books` | OWNER, CA, CLERK, EMPLOYEE | Record keeping |
| GET | `/books` | OWNER, CA, CLERK, EMPLOYEE | Record keeping |
| GET | `/books/{book_id}` | OWNER, CA, CLERK, EMPLOYEE | Record keeping |
| PUT | `/books/{book_id}/setup` | OWNER, CA | Changes opening figures |
| POST | `/books/{book_id}/entries` | OWNER, CA, CLERK, EMPLOYEE | Record keeping |
| GET | `/books/{book_id}/entries` | OWNER, CA, CLERK, EMPLOYEE | Record keeping |
| POST | `/books/{book_id}/entries/{entry_id}/void` | OWNER, CA | Cancels a recorded entry |
| GET | `/books/{book_id}/report` | OWNER, CA, CLERK, EMPLOYEE | Record keeping |
| POST | `/books/{book_id}/close` | OWNER, CA | Locks the year |
| POST | `/books/{book_id}/rollover` | OWNER, CA | Opens the next year |
| POST | `/books/{book_id}/tally` | OWNER, CA | Stages the books for Tally |
| GET | `/workspace/{kind}` | OWNER, CA, CLERK | Saved work in the caller's tenant |
| GET | `/workspace/{kind}/{doc_id}` | OWNER, CA, CLERK | Saved work in the caller's tenant |
| PUT | `/workspace/{kind}/{doc_id}` | OWNER, CA, CLERK | Saved work in the caller's tenant |
| DELETE | `/workspace/{kind}/{doc_id}` | OWNER, CA, CLERK | Saved work in the caller's tenant |
| POST | `/assistant/ask` | OWNER, CA, CLERK | Explains the figures on screen |
| GET | `/audit` | OWNER, CA | The caller's own tenant only |
| GET | `/audit/verify` | OWNER, CA | The caller's own tenant only |

**Who approves what.** The owner or the CA can approve a batch for Tally, because posting to the books is bookkeeping the CA already does for the client. Only the owner can authorise a filing, with an OTP bound to the exact draft, because the return is filed in the owner's name.

**CA and clients.** Every route reads one tenant, the one in the session token. A CA account therefore sees only the tenant it was created in. Linking a CA firm to several client tenants is [issue #86](https://github.com/loktrishal-05/Kosh-AI/issues/86); until it lands, no CA can read another tenant, linked or not.

## Sign in

The workbench sends the username and password to `POST /api/v1/auth/login`. Account usernames are matched case-insensitively. The API verifies the password against its salted scrypt hash and issues the same eight-hour signed session token used by the demo, with the tenant ID, role, and display name. Unknown users, wrong passwords, and disabled accounts receive the same sign-in error.

Remove `TAXSETU_DEMO_LOGIN` from deployments serving real customers. Set it to `1` only for evaluation deployments using the shared demo tenant.

## Current limitations

Password reset, MFA or OTP sign-in, and self-signup are unavailable. Failed sign-in attempts are rate-limited in memory per serverless instance. Disabling an account blocks future sign-ins. An issued token remains valid until it expires.
