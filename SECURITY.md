# Security policy

Kosh AI handles tax and banking data, so we take reports seriously.

## Reporting a vulnerability

Please **do not open a public issue**. Use **Security > Report a vulnerability** on the GitHub repository to send a private advisory. If that button is not available, open an issue that says only "security report, please contact me" and a maintainer will reach you privately.

Include what you found, how to reproduce it, and what an attacker could do. We aim to reply within three working days.

## Scope

In scope: the API gateway (`apps/api-gateway`), the workbench (`apps/ca-workbench-web`), the Tally bridge (`apps/tally-bridge`), the database migrations and row-level security (`infra/`), and the hosted demo at kosh-ai-app.vercel.app (formerly taxsetu-workbench.vercel.app) and the API at taxsetu-ai.vercel.app.

Out of scope: the shared demo account (it is public by design and reaches only generated data), denial of service by volume, and findings that need a compromised device.

## What protects users today

* Tenant isolation with PostgreSQL `FORCE ROW LEVEL SECURITY` and a non-bypass application role.
* No code path can file a return or post to Tally without a person's approval, bound to the SHA-256 of the exact draft and a single-use OTP.
* Identifiers (GSTIN, PAN, Aadhaar, phone, e-mail, UPI, IFSC, account numbers) are replaced with tokens before hosted-model calls and restored only on the server. By default, a small built-in reader reads bill photos on our server and sends only masked text to the model provider. Operators can set `TAXSETU_PHOTOS=model` as a fallback to send photos to the provider.
* Optional or required two-step sign-in (TOTP) with encrypted secrets, single-use codes and recovery codes, and audited admin resets ([AUTH.md](docs/AUTH.md)).
* Signed, idempotent WhatsApp webhooks; scrypt-hashed passwords; per-tenant hourly limits on paid AI calls; a hash-chained audit log.
* Secrets come only from environment variables. Never commit `.env`; `.env.example` lists the names.

Details: [Security model](README.md#security-model).
