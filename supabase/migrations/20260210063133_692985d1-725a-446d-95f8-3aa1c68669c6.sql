
-- Fix 1: Restrict organization SELECT to hide sensitive fields from non-admins
-- Drop the overly permissive SELECT policy
DROP POLICY IF EXISTS "Authenticated users can view organization" ON public.organization;

-- Create a view for non-admin users that excludes sensitive fields
CREATE OR REPLACE VIEW public.organization_public AS
SELECT id, name, logo_url, timezone, default_currency, fiscal_year_start, default_working_hours, default_hourly_rate
FROM public.organization;

-- Re-create policy: only admins can SELECT the full organization table
CREATE POLICY "Only admins can view full organization"
ON public.organization
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Fix 2: Restrict audit_logs INSERT to service role only (remove direct user insert)
-- Users should not be able to insert arbitrary audit log entries
DROP POLICY IF EXISTS "Authenticated users can insert audit logs" ON public.audit_logs;

-- Create a SECURITY DEFINER function for inserting audit logs safely
CREATE OR REPLACE FUNCTION public.insert_audit_log(
  _user_id uuid,
  _action text,
  _entity_type text,
  _entity_id text DEFAULT NULL,
  _detail jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only allow inserting audit logs for the authenticated user
  IF auth.uid() IS NULL OR auth.uid() != _user_id THEN
    RAISE EXCEPTION 'Unauthorized: can only create audit logs for yourself';
  END IF;
  
  INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, detail)
  VALUES (_user_id, _action, _entity_type, _entity_id, _detail);
END;
$$;
