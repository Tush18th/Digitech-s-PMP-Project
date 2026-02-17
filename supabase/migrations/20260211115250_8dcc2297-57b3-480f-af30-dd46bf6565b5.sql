
-- Fix 1: Restrict profiles SELECT to own profile, admins/managers, or project teammates
DROP POLICY IF EXISTS "Anyone authenticated can view profiles" ON public.profiles;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins and managers can view all profiles"
  ON public.profiles FOR SELECT
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Users can view project teammates"
  ON public.profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM project_members pm1
      JOIN project_members pm2 ON pm1.project_id = pm2.project_id
      WHERE pm1.user_id = auth.uid()
      AND pm2.user_id = profiles.user_id
    )
  );

-- Fix 2: Remove overpermissive organization SELECT policy that exposes sensitive business data
DROP POLICY IF EXISTS "Authenticated users can view org public data" ON public.organization;
