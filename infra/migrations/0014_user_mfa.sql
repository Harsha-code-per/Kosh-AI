-- Two-step sign-in (TOTP) for admin-created accounts. Apply to Neon by hand as the table owner, like 0008.
-- The app role still has no direct access to app_users: every read and change goes through these SECURITY DEFINER functions.
BEGIN;

ALTER TABLE public.app_users
  ADD COLUMN IF NOT EXISTS mfa_secret TEXT,                               -- Fernet-sealed TOTP secret (key: TAXSETU_MFA_KEY, never in the database)
  ADD COLUMN IF NOT EXISTS mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS mfa_last_step BIGINT NOT NULL DEFAULT 0,       -- last accepted 30-second step: a code is never accepted twice
  ADD COLUMN IF NOT EXISTS mfa_recovery TEXT[] NOT NULL DEFAULT '{}';     -- scrypt hashes of unused recovery codes

-- The return type changes, so the lookup must be dropped and recreated (and re-granted).
DROP FUNCTION IF EXISTS public.auth_lookup_user(TEXT);
CREATE FUNCTION public.auth_lookup_user(p_username TEXT)
RETURNS TABLE (user_id UUID, tenant_id UUID, display_name TEXT, role TEXT, password_hash TEXT, disabled BOOLEAN,
               mfa_secret TEXT, mfa_enabled BOOLEAN, mfa_last_step BIGINT, mfa_recovery TEXT[])
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT u.user_id, u.tenant_id, u.display_name, u.role, u.password_hash, u.disabled,
         u.mfa_secret, u.mfa_enabled, u.mfa_last_step, u.mfa_recovery
  FROM public.app_users AS u
  WHERE lower(u.username) = lower(p_username);
$$;

-- Store a new secret during enrolment. Refused once two-step sign-in is on (turn it off or reset first).
CREATE OR REPLACE FUNCTION public.auth_mfa_begin(p_username TEXT, p_secret TEXT)
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  WITH changed AS (
    UPDATE public.app_users SET mfa_secret = p_secret
    WHERE lower(username) = lower(p_username) AND NOT mfa_enabled
    RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM changed);
$$;

CREATE OR REPLACE FUNCTION public.auth_mfa_enable(p_username TEXT, p_step BIGINT, p_recovery TEXT[])
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  WITH changed AS (
    UPDATE public.app_users SET mfa_enabled = TRUE, mfa_last_step = p_step, mfa_recovery = p_recovery
    WHERE lower(username) = lower(p_username) AND NOT mfa_enabled AND mfa_secret IS NOT NULL
    RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM changed);
$$;

CREATE OR REPLACE FUNCTION public.auth_mfa_clear(p_username TEXT)
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  WITH changed AS (
    UPDATE public.app_users SET mfa_secret = NULL, mfa_enabled = FALSE, mfa_last_step = 0, mfa_recovery = '{}'
    WHERE lower(username) = lower(p_username)
    RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM changed);
$$;

-- Atomic across serverless instances: only one sign-in can claim a given time step.
CREATE OR REPLACE FUNCTION public.auth_mfa_mark_step(p_username TEXT, p_step BIGINT)
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  WITH changed AS (
    UPDATE public.app_users SET mfa_last_step = p_step
    WHERE lower(username) = lower(p_username) AND mfa_enabled AND mfa_last_step < p_step
    RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM changed);
$$;

-- Atomic: a recovery code hash is removed by exactly one caller.
CREATE OR REPLACE FUNCTION public.auth_mfa_use_recovery(p_username TEXT, p_hash TEXT)
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  WITH changed AS (
    UPDATE public.app_users SET mfa_recovery = array_remove(mfa_recovery, p_hash)
    WHERE lower(username) = lower(p_username) AND mfa_enabled AND p_hash = ANY (mfa_recovery)
    RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM changed);
$$;

REVOKE ALL ON FUNCTION public.auth_lookup_user(TEXT), public.auth_mfa_begin(TEXT, TEXT), public.auth_mfa_enable(TEXT, BIGINT, TEXT[]),
  public.auth_mfa_clear(TEXT), public.auth_mfa_mark_step(TEXT, BIGINT), public.auth_mfa_use_recovery(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.auth_lookup_user(TEXT), public.auth_mfa_begin(TEXT, TEXT), public.auth_mfa_enable(TEXT, BIGINT, TEXT[]),
  public.auth_mfa_clear(TEXT), public.auth_mfa_mark_step(TEXT, BIGINT), public.auth_mfa_use_recovery(TEXT, TEXT) TO taxsetu_app;

ALTER TABLE hitl_approvals_and_audit_log DROP CONSTRAINT IF EXISTS hitl_audit_action_type_check;
ALTER TABLE hitl_approvals_and_audit_log ADD CONSTRAINT hitl_audit_action_type_check CHECK (action_type IN
  ('RETSAVE','RETFILE_HITL','ITR_SUBMIT_HITL','IMS_ACTION','OTP_ISSUED','FILING_REJECTED','DRAFT_EDITED','RECON_COMPLETED',
   'TALLY_BATCH_STAGED','TALLY_BATCH_APPROVED','TALLY_BATCH_REJECTED','TALLY_BATCH_POSTED','TALLY_BATCH_FAILED',
   'BRIDGE_PAIRED','BRIDGE_REVOKED','ALIAS_LEARNED','TENANT_CREATED',
   'BOOK_CREATED','BOOK_SETUP_CHANGED','BOOK_ENTRIES_ADDED','BOOK_ENTRY_VOIDED','BOOK_CLOSED','BOOK_ROLLED_OVER','BOOK_TALLY_STAGED',
   'USER_CREATED','WORKSPACE_DOC_SAVED','WORKSPACE_DOC_DELETED',
   'MFA_ENROLLED','MFA_DISABLED','MFA_RESET','MFA_RECOVERY_USED'));

COMMIT;
