-- Guard firm-client link transitions (#143). RLS checks who takes part in a link; this trigger checks the
-- row's previous state: a revoked link never changes again, and only the invited side accepts a pending invitation.
-- The API sets app.actor_role in the same transaction (firm_clients.py).
CREATE OR REPLACE FUNCTION public.guard_firm_client_transition() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.revoked_at IS NOT NULL THEN
    RAISE EXCEPTION 'Revoked client links cannot change' USING ERRCODE = '42501';
  END IF;
  IF NEW.accepted_at IS DISTINCT FROM OLD.accepted_at AND (
    OLD.accepted_at IS NOT NULL OR NEW.accepted_at IS NULL OR NEW.revoked_at IS NOT NULL OR
    current_setting('app.actor_role', true) IS DISTINCT FROM
      (CASE OLD.invited_by WHEN 'CA' THEN 'OWNER' ELSE 'CA' END)
  ) THEN
    RAISE EXCEPTION 'Only the recipient can accept a pending invitation' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS guard_firm_client_transition ON public.firm_clients;
CREATE TRIGGER guard_firm_client_transition BEFORE UPDATE ON public.firm_clients
  FOR EACH ROW EXECUTE FUNCTION public.guard_firm_client_transition();
