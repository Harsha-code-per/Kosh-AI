-- Apply this forward-only migration once to Neon as the table owner before deploying the workspace API.
BEGIN;

CREATE TABLE IF NOT EXISTS workspace_docs (
  tenant_id UUID NOT NULL REFERENCES tenants,
  kind TEXT NOT NULL CHECK (kind IN ('import_run','notice','cash_scenario','msme_invoice')),
  doc_id TEXT NOT NULL CHECK (doc_id ~ '^[A-Za-z0-9._:-]{1,64}$'),
  data JSONB NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes BETWEEN 2 AND 2097152),
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, kind, doc_id)
);

ALTER TABLE workspace_docs ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_docs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON workspace_docs;
CREATE POLICY tenant_isolation ON workspace_docs
  USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
GRANT SELECT, INSERT, UPDATE, DELETE ON workspace_docs TO taxsetu_app;

ALTER TABLE hitl_approvals_and_audit_log DROP CONSTRAINT IF EXISTS hitl_audit_action_type_check;
ALTER TABLE hitl_approvals_and_audit_log ADD CONSTRAINT hitl_audit_action_type_check CHECK (action_type IN
  ('RETSAVE','RETFILE_HITL','ITR_SUBMIT_HITL','IMS_ACTION','OTP_ISSUED','FILING_REJECTED','DRAFT_EDITED','RECON_COMPLETED',
   'TALLY_BATCH_STAGED','TALLY_BATCH_APPROVED','TALLY_BATCH_REJECTED','TALLY_BATCH_POSTED','TALLY_BATCH_FAILED',
   'BRIDGE_PAIRED','BRIDGE_REVOKED','ALIAS_LEARNED','TENANT_CREATED',
   'BOOK_CREATED','BOOK_SETUP_CHANGED','BOOK_ENTRIES_ADDED','BOOK_ENTRY_VOIDED','BOOK_CLOSED','BOOK_ROLLED_OVER','BOOK_TALLY_STAGED',
   'USER_CREATED','WORKSPACE_DOC_SAVED','WORKSPACE_DOC_DELETED'));

COMMIT;
