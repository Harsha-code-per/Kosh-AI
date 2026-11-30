-- Apply this migration to Neon by hand as the table owner before deploying user sign-in.
BEGIN;

CREATE TABLE IF NOT EXISTS public.app_users (
  user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants,
  username TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('OWNER','CLERK','CA')),
  password_hash TEXT NOT NULL,
  disabled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS app_users_username_lower ON public.app_users (lower(username));

-- The table owner must bypass RLS inside the lookup because login starts without a tenant.
-- The app role can only access accounts through the two functions.
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON public.app_users;
CREATE POLICY tenant_isolation ON public.app_users
  USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
REVOKE ALL ON public.app_users FROM taxsetu_app, PUBLIC;

CREATE OR REPLACE FUNCTION public.auth_lookup_user(p_username TEXT)
RETURNS TABLE (user_id UUID, tenant_id UUID, display_name TEXT, role TEXT, password_hash TEXT, disabled BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT u.user_id, u.tenant_id, u.display_name, u.role, u.password_hash, u.disabled
  FROM public.app_users AS u
  WHERE lower(u.username) = lower(p_username);
$$;

CREATE OR REPLACE FUNCTION public.auth_create_user(p_tenant UUID, p_username TEXT, p_display TEXT, p_role TEXT, p_hash TEXT)
RETURNS UUID
LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  INSERT INTO public.app_users (tenant_id, username, display_name, role, password_hash)
  VALUES (p_tenant, p_username, p_display, p_role, p_hash)
  ON CONFLICT (lower(username)) DO NOTHING
  RETURNING user_id;
$$;

-- Revoke PostgreSQL's default PUBLIC EXECUTE in the same transaction as function creation.
REVOKE ALL ON FUNCTION public.auth_lookup_user(TEXT), public.auth_create_user(UUID, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.auth_lookup_user(TEXT), public.auth_create_user(UUID, TEXT, TEXT, TEXT, TEXT) TO taxsetu_app;

ALTER TABLE hitl_approvals_and_audit_log DROP CONSTRAINT IF EXISTS hitl_audit_action_type_check;
ALTER TABLE hitl_approvals_and_audit_log ADD CONSTRAINT hitl_audit_action_type_check CHECK (action_type IN
  ('RETSAVE','RETFILE_HITL','ITR_SUBMIT_HITL','IMS_ACTION','OTP_ISSUED','FILING_REJECTED','DRAFT_EDITED','RECON_COMPLETED',
   'TALLY_BATCH_STAGED','TALLY_BATCH_APPROVED','TALLY_BATCH_REJECTED','TALLY_BATCH_POSTED','TALLY_BATCH_FAILED',
   'BRIDGE_PAIRED','BRIDGE_REVOKED','ALIAS_LEARNED','TENANT_CREATED',
   'BOOK_CREATED','BOOK_SETUP_CHANGED','BOOK_ENTRIES_ADDED','BOOK_ENTRY_VOIDED','BOOK_CLOSED','BOOK_ROLLED_OVER','BOOK_TALLY_STAGED',
   'USER_CREATED'));

COMMIT;
