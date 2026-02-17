
-- Recreate organization_public view without sensitive hourly rate data
DROP VIEW IF EXISTS public.organization_public;

CREATE VIEW public.organization_public
WITH (security_invoker = on) AS
  SELECT id, name, logo_url, timezone, default_currency, fiscal_year_start, default_working_hours
  FROM public.organization;

ALTER VIEW public.organization_public SET (security_barrier = true);

-- Enable RLS on the view (requires treating it as a table for policy purposes)
-- Grant select to authenticated users only
GRANT SELECT ON public.organization_public TO authenticated;
REVOKE SELECT ON public.organization_public FROM anon;
