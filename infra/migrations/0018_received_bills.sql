-- Bills received from the owner (WhatsApp photos) are kept as purchase invoices so the linked CA sees them.
-- Who sent the bill and what the reader flagged travel with the row; the 2B status is written back after a match.
BEGIN;

ALTER TABLE public.invoices_inward_outward
  ADD COLUMN IF NOT EXISTS supplier_name TEXT,
  ADD COLUMN IF NOT EXISTS review_flags JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS received_via TEXT CHECK (received_via IN ('WHATSAPP', 'WORKBENCH', 'IMPORT')),
  ADD COLUMN IF NOT EXISTS received_at TIMESTAMPTZ NOT NULL DEFAULT now();

COMMIT;
