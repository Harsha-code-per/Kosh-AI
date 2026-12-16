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
| POST | `/tally/batches/{batch_id}/approve` | OWNER | Approval is bound to the staged content hash |
| POST | `/tally/batches/{batch_id}/reject` | OWNER | Rejects a pending batch |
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
| POST | `/supplier-replies/links` | OWNER, CA, CLERK | Makes a signed 14-day link for one invoice; the supplier answers it without an account |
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
| GET | `/workspace/notice-summary` | OWNER | Shared notice types, deadlines and progress for the caller's tenant |
| GET | `/compliance/calendar` | OWNER, CA, CLERK | GST registrations for the caller's tenant |
| GET | `/bills/received` | OWNER, CA, CLERK | Bills the owner sent (WhatsApp photos), with GST figures, flags and 2B status |
| GET | `/bills/received/purchase-register.csv` | OWNER, CA, CLERK | The same bills as a purchase register for the 2B match |
| POST | `/bills/received/{invoice_id}/settle` | CA, CLERK | The CA enters a flagged bill's figures from the paper bill; audited as DRAFT_EDITED |
| POST | `/assistant/ask` | OWNER, CA, CLERK | Explains the figures on screen |
| GET | `/audit` | OWNER, CA | Audit events for the current tenant |
| GET | `/audit/verify` | OWNER, CA | Verify the current tenant's audit chain |
| GET | `/audit/activity` | OWNER, CA, CLERK | Event times, actions and actor roles for the current tenant |
| GET | `/firm-clients` | OWNER, CA | The signed-in firm's or business's invitations and links |
| GET | `/firm-clients/current` | CA | Business details, GST registrations and recent invoices for the selected client |
| POST | `/firm-clients` | OWNER, CA | Invite the counterpart named by `counterpart_id` |
| POST | `/firm-clients/{invitation_id}/{action}` | OWNER, CA | The recipient can accept. Either participant can revoke |

The owner approves or rejects batches staged for Tally. The owner authorises a filing with an OTP bound to the exact draft.

CA and CLERK can read and write raw notice workspace documents. Owners read the shared summary.

## CA firms and client businesses

Apply [migration 0016](../infra/migrations/0016_firm_clients.sql) by hand as the table owner. A CA's home tenant is their firm, and a new CA session includes its ID as `firm_id`. Existing sessions keep their home access and need a fresh sign-in to use client links.

An owner or CA can open **Client links**, share their own ID with their counterpart, and use the counterpart's ID to send an invitation. The recipient accepts it. Either party can revoke an invitation or an active link. Each change is recorded in the acting tenant's audit chain. For API clients, the invitation recipient posts to `/api/v1/firm-clients/{invitation_id}/accept`. Either party can post to the corresponding `/revoke` endpoint.

The CA switcher opens the selected business's client record. For API reads, send its UUID in `X-Client-Tenant`. The server checks the active link on each request and applies the route's existing role checks. Requests without the header use the signed-in tenant. A missing, pending or revoked link, a link check failure, or a header sent by an owner returns `403`. Requests with the header are read-only. The shared demo has a seeded link to a separate demo business. Sign in manually as `demo.owner` with the demo password to manage that link from the separate business. The one-click owner uses `demo.admin` in the shared tenant for the Tally approval handoff. While link storage is unavailable, demo sign-ins can still view the built-in samples.

## Sign in

The workbench sends the username and password to `POST /api/v1/auth/login`. Account usernames are matched case-insensitively. The API verifies the password against its salted scrypt hash and issues the same eight-hour signed session token used by the demo, with the tenant ID, role, and display name. Unknown users, wrong passwords, and disabled accounts receive the same sign-in error.

Remove `TAXSETU_DEMO_LOGIN` from deployments serving real customers. Set it to `1` only for evaluation deployments using the shared demo tenant.

## Two-step sign-in (TOTP)

Apply [migration 0014](../infra/migrations/0014_user_mfa.sql) to Neon by hand as the table owner, then set `TAXSETU_MFA_KEY` on the API as a **Sensitive** value of at least 32 random characters. The key encrypts each person's authenticator secret, and the database never sees it. Without it, enrolment and coded sign-in answer `503`. Never rotate this key while accounts are enrolled unless you reset them all afterwards.

- **Set up:** a signed-in person opens **Sign-in security** under their name in the sidebar (`/account/security`). They add the setup key, or open the link, in an authenticator app, then type one code. The page shows 8 recovery codes **once**. Only their scrypt hashes are stored, and each one works once.
- **Sign in:** after the password, `POST /api/v1/auth/login` returns `{"mfa_required": true, "mfa_token": …}` instead of a session. The workbench asks for the 6-digit code and sends it to `POST /api/v1/auth/login/mfa`. The challenge lasts 5 minutes and is signed with a separate derived key, so it can never be used as a session. A code is accepted only once, even across serverless instances, and wrong codes share the sign-in throttle.
- **Require it:** set `TAXSETU_MFA_REQUIRED=1` (do this on the pilot). OWNER and CA accounts that haven't enrolled get a set-up-only session that every other route refuses until they finish. Required accounts cannot turn it off.
- **Lost phone:** use a recovery code. If those are gone too, an administrator resets the account, and the person enrols again:

```sh
curl -X POST 'https://api.example.invalid/api/v1/auth/users/example.owner/mfa/reset' -H 'X-Admin-Key: <admin-key>'
```

The audit log records `MFA_ENROLLED`, `MFA_DISABLED`, `MFA_RESET` and `MFA_RECOVERY_USED`, never secrets or codes. The shared demo account cannot enrol.

## Current limitations

Password reset and self-signup are unavailable. Failed sign-in attempts are rate-limited in memory per serverless instance. Disabling an account blocks future sign-ins. An issued token remains valid until it expires.
