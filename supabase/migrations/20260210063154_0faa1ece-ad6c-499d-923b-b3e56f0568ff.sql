
-- Fix the view to use security_invoker instead of security_definer
DROP VIEW IF EXISTS public.organization_public;

CREATE VIEW public.organization_public
WITH (security_invoker=on) AS
SELECT id, name, logo_url, timezone, default_currency, fiscal_year_start, default_working_hours, default_hourly_rate
FROM public.organization;
