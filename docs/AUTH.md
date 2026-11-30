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

## Sign in

The workbench sends the username and password to `POST /api/v1/auth/login`. Account usernames are matched case-insensitively. The API verifies the password against its salted scrypt hash and issues the same eight-hour signed session token used by the demo, with the tenant ID, role, and display name. Unknown users, wrong passwords, and disabled accounts receive the same sign-in error.

Remove `TAXSETU_DEMO_LOGIN` from deployments serving real customers. Set it to `1` only for evaluation deployments using the shared demo tenant.

## Current limitations

Password reset, MFA or OTP sign-in, and self-signup are unavailable. Failed sign-in attempts are rate-limited in memory per serverless instance. Disabling an account blocks future sign-ins. An issued token remains valid until it expires.
