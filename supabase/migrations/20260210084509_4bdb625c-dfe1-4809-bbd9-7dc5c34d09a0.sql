
-- 1. Restrict permissions table SELECT to admins only
DROP POLICY IF EXISTS "Authenticated users can view permissions" ON public.permissions;
CREATE POLICY "Admins can view permissions"
  ON public.permissions FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 2. Restrict role_permissions table SELECT to admins only  
DROP POLICY IF EXISTS "Authenticated users can view role permissions" ON public.role_permissions;
CREATE POLICY "Admins can view role permissions"
  ON public.role_permissions FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 3. Restrict custom_roles table SELECT to admins only
DROP POLICY IF EXISTS "Authenticated users can view roles" ON public.custom_roles;
CREATE POLICY "Admins can view custom roles"
  ON public.custom_roles FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 4. Create a secure RPC so non-admin users can fetch their own permission keys
CREATE OR REPLACE FUNCTION public.get_my_permission_keys()
RETURNS text[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(array_agg(p.key), ARRAY[]::text[])
  FROM user_custom_roles ucr
  JOIN role_permissions rp ON rp.role_id = ucr.role_id
  JOIN permissions p ON p.id = rp.permission_id
  WHERE ucr.user_id = auth.uid()
$$;

-- 5. Add RLS policy on organization_public view for authenticated users only
ALTER VIEW public.organization_public SET (security_invoker = on);

-- Enable RLS on the underlying organization table already has RLS.
-- The view uses security_invoker so it respects the base table's RLS.
-- We need authenticated users to read org public data, so create a policy on organization for that:
CREATE POLICY "Authenticated users can view org public data"
  ON public.organization FOR SELECT TO authenticated
  USING (true);
