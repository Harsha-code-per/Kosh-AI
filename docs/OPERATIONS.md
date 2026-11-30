# Operations guide

This guide covers database migrations, rollback and backup procedures, HTTP security headers, and automated uptime monitoring for Kosh AI.

## Database migrations (`scripts/migrate.py`)

`scripts/migrate.py` applies SQL files from [`infra/migrations/`](../infra/migrations/) in lexical filename order and tracks applied checksums in `schema_migrations(filename text primary key, applied_at timestamptz default now(), checksum text)`.

It reads the owner connection string from `DATABASE_URL_UNPOOLED` first, then `DATABASE_URL` (never from `TAXSETU_APP_PASSWORD` / `taxsetu_app`, and it never prints the connection URL).

### One-time GitHub Actions secret setup

Before running [`.github/workflows/migrate.yml`](../.github/workflows/migrate.yml):

1. Open your Neon console and copy the **direct / unpooled** owner Postgres URL (not the `-pooler` connection string, and not the restricted `taxsetu_app` role).
2. In your GitHub repository, go to **Settings → Secrets and variables → Actions → New repository secret**.
3. Create a repository secret named `DATABASE_URL_UNPOOLED` with that unpooled owner connection string.

`.github/workflows/migrate.yml` is configured with `workflow_dispatch` only (no automatic `push` or `pull_request` trigger), so migrations only run when you explicitly dispatch the workflow.

### Baseline production once

Production Neon was previously migrated by hand through `0008_users.sql`. Record those existing migrations once without re-running their SQL:

```bash
export DATABASE_URL_UNPOOLED="postgresql://..."
python scripts/migrate.py --baseline 0008_users.sql
```

Or run the **migrate** workflow manually in GitHub Actions (**Actions → migrate → Run workflow**) with `baseline` set to `0008_users.sql` (optionally check `dry_run` first to preview).

Verify the recorded state afterward:

```bash
python scripts/migrate.py --status
```

### Applying pending migrations

Preview pending files without modifying the database:

```bash
python scripts/migrate.py --dry-run
```

Apply all pending migrations locally:

```bash
python scripts/migrate.py
```

Or dispatch `.github/workflows/migrate.yml` in GitHub Actions with `baseline` left blank and `dry_run` unchecked.

### Adding a new migration

1. Add a file under [`infra/migrations/`](../infra/migrations/) with the next numeric prefix so lexical order matches execution order (for example, `0009_<short_description>.sql` after `0008_users.sql`).
2. For any new tenant-owned table, follow the repository's row-level security pattern: enable and `FORCE ROW LEVEL SECURITY`, define the `tenant_isolation` policy on `nullif(current_setting('app.tenant_id', true), '')::uuid`, and grant only the required privileges to `taxsetu_app`.
3. Note that `scripts/migrate.py` executes each file whole inside a single transaction and strips a standalone leading `BEGIN;` and trailing `COMMIT;` if present (`DO $$ BEGIN ... END $$;` blocks are preserved).
4. **Never edit an already-applied migration file.** `migrate.py` checks SHA-256 checksums of all previously applied files and aborts if any checksum differs from `schema_migrations`.

### Rollback policy

Migrations are **forward-only**:

- Do not edit or delete an already-applied file in `infra/migrations/`, and do not manually remove rows from `schema_migrations`.
- To undo or adjust a previous migration, create a new forward migration (for example `0010_<revert_or_fix>.sql`) and apply it normally.
- If a pending migration fails during execution, its single Postgres transaction rolls back automatically and nothing is recorded in `schema_migrations`.

### Backups and Neon point-in-time restore

Neon supports point-in-time restore (instant branch/history restore) from the Neon console:

1. Open your Kosh AI project in the **Neon Console**.
2. Go to **Branches** (or the **Restore** page on your production branch) and use **Time Travel** / **Restore** to inspect or restore the database state to an earlier timestamp within your project's configured history retention window.
3. Prefer restoring into a new branch first to inspect data before replacing or promoting the production branch.

*(History retention length depends on your Neon project plan; verify the available restore window directly in the Neon Console.)*

---

## Security headers

### Workbench (`apps/ca-workbench-web/next.config.ts`)

Every route (`/:path*`) sets:

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY` (the deck at `public/deck/slides.html` uses static screenshots only and does not embed the app)
- `Permissions-Policy: microphone=(self), camera=(), geolocation=(), payment=(), usb=()` (allows same-origin microphone access for Ask Kosh speech input while denying other hardware/sensor permissions)
- `Strict-Transport-Security: max-age=63072000; includeSubDomains`
- `Cross-Origin-Opener-Policy: same-origin`
- `Content-Security-Policy-Report-Only`:
  ```text
  default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'
  ```

**Why `Content-Security-Policy-Report-Only`:**
- `next/font/google` self-hosts the workbench fonts under `/_next/static/`, and `/api/...` calls proxy through Next.js rewrites on the same origin, so `font-src 'self'` and `connect-src 'self'` cover them.
- Next.js hydration scripts and inline `<style>` tags currently rely on `'unsafe-inline'`.
- Shipping as `Report-Only` lets you inspect any unexpected violations in browser DevTools Console (or after adding a `report-to` / `report-uri` collector) across all workbench flows before deciding to switch to an enforcing `Content-Security-Policy` header.

### FastAPI gateway (`apps/api-gateway/taxsetu_api/security_headers.py`)

`SecurityHeadersMiddleware` sets on all HTTP responses:

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: no-referrer`
- `Strict-Transport-Security: max-age=63072000; includeSubDomains`
- `Cache-Control: no-store` **only** on `/api/` requests that carry a non-empty `Authorization` header, so authenticated tenant data is not cached while public sandbox GET routes keep their default caching semantics.

---

## Uptime monitoring (`scripts/uptime_check.py`)

`.github/workflows/uptime.yml` runs `python scripts/uptime_check.py` every hour (`cron: "0 * * * *"`) and via manual `workflow_dispatch`. It requires no secrets or sign-in and verifies:

- `GET https://taxsetu-ai.vercel.app/health` returns `200` with `ok: true`, `store: "postgres"`, and `bypass_rls: false`.
- Public workbench pages (`/welcome`, `/signin`, `/signup`, `/deck/slides.html`) return `200`.
- `GET https://taxsetu-ai.vercel.app/api/v1/books` without credentials refuses with `401` or `403`.

Any failure exits `1` and fails the GitHub Actions run so GitHub notifies the repository owner.
