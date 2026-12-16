-- Apply by hand as the table owner. A pending invitation grants no client access.
BEGIN;

CREATE TABLE IF NOT EXISTS public.firm_clients (
  invitation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES public.tenants,
  client_tenant_id UUID NOT NULL REFERENCES public.tenants,
  invited_by TEXT NOT NULL CHECK (invited_by IN ('CA', 'OWNER')),
  added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS firm_clients_open_pair
  ON public.firm_clients (firm_id, client_tenant_id) WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS firm_clients_client_tenant ON public.firm_clients (client_tenant_id);

ALTER TABLE public.firm_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.firm_clients FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS participant ON public.firm_clients;
CREATE POLICY participant ON public.firm_clients
  USING (
    (current_setting('app.actor_role', true) = 'CA' AND firm_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
    OR (current_setting('app.actor_role', true) = 'OWNER' AND client_tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  );
DROP POLICY IF EXISTS invite_as_actor ON public.firm_clients;
CREATE POLICY invite_as_actor ON public.firm_clients AS RESTRICTIVE FOR INSERT
  WITH CHECK (invited_by = current_setting('app.actor_role', true));
GRANT SELECT ON public.firm_clients TO taxsetu_app;
GRANT INSERT (firm_id, client_tenant_id, invited_by), UPDATE (accepted_at, revoked_at)
  ON public.firm_clients TO taxsetu_app;

-- Extend the audit vocabulary without rewriting any entries.
ALTER TABLE public.hitl_approvals_and_audit_log DROP CONSTRAINT IF EXISTS hitl_audit_action_type_check;
ALTER TABLE public.hitl_approvals_and_audit_log ADD CONSTRAINT hitl_audit_action_type_check CHECK (action_type IN
  ('RETSAVE','RETFILE_HITL','ITR_SUBMIT_HITL','IMS_ACTION','OTP_ISSUED','FILING_REJECTED','DRAFT_EDITED','RECON_COMPLETED',
   'TALLY_BATCH_STAGED','TALLY_BATCH_APPROVED','TALLY_BATCH_REJECTED','TALLY_BATCH_POSTED','TALLY_BATCH_FAILED',
   'BRIDGE_PAIRED','BRIDGE_REVOKED','ALIAS_LEARNED','TENANT_CREATED',
   'BOOK_CREATED','BOOK_SETUP_CHANGED','BOOK_ENTRIES_ADDED','BOOK_ENTRY_VOIDED','BOOK_CLOSED','BOOK_ROLLED_OVER','BOOK_TALLY_STAGED',
   'USER_CREATED','WORKSPACE_DOC_SAVED','WORKSPACE_DOC_DELETED',
   'MFA_ENROLLED','MFA_DISABLED','MFA_RESET','MFA_RECOVERY_USED',
   'FIRM_CLIENT_INVITED','FIRM_CLIENT_ACCEPTED','FIRM_CLIENT_REVOKED',
   -- written by supplier_replies.py but missing from the earlier lists
   'SUPPLIER_LINK_CREATED','SUPPLIER_REPLIED'));

-- Preserve the shared sign-in tenant and link only a freshly seeded demo client.
SELECT set_config('app.tenant_id', '00000000-0000-4000-8000-0000000000a1', true);
SELECT set_config('app.actor_role', 'CA', true);
INSERT INTO public.tenants (tenant_id, legal_name, entity_type)
VALUES ('00000000-0000-4000-8000-0000000000a1', 'Demo business', 'PROPRIETORSHIP')
ON CONFLICT DO NOTHING;
DO $$ BEGIN
  PERFORM set_config('app.tenant_id', '00000000-0000-4000-8000-0000000000a2', true);
  INSERT INTO public.tenants (tenant_id, legal_name, entity_type)
  VALUES ('00000000-0000-4000-8000-0000000000a2', 'Demo client business', 'PROPRIETORSHIP')
  ON CONFLICT DO NOTHING;
  IF FOUND THEN
    PERFORM set_config('app.tenant_id', '00000000-0000-4000-8000-0000000000a1', true);
    INSERT INTO public.firm_clients (invitation_id, firm_id, client_tenant_id, invited_by, accepted_at)
    VALUES ('00000000-0000-4000-8000-000000000086',
            '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a2', 'CA', now());
  END IF;
END $$;

COMMIT;
