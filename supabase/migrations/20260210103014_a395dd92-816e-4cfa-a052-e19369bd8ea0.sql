
-- 1) Ensure profiles.user_id has a UNIQUE constraint for FK targeting
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_user_id_unique'
  ) THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_user_id_unique UNIQUE (user_id);
  END IF;
END $$;

-- 2) Add FK from project_members.user_id → profiles.user_id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'project_members_user_id_profiles_fkey'
  ) THEN
    ALTER TABLE public.project_members
    ADD CONSTRAINT project_members_user_id_profiles_fkey
    FOREIGN KEY (user_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE;
  END IF;
END $$;

-- 3) Create invitations table
CREATE TABLE IF NOT EXISTS public.invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  name text DEFAULT '',
  invited_by uuid NOT NULL,
  intended_system_role text NOT NULL DEFAULT 'developer',
  intended_project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  intended_project_role text DEFAULT 'developer',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz DEFAULT (now() + interval '30 days')
);

ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins and managers can manage invitations"
  ON public.invitations FOR ALL
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Admins and managers can view invitations"
  ON public.invitations FOR SELECT
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- 4) Create sow_comments table
CREATE TABLE IF NOT EXISTS public.sow_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sow_id uuid NOT NULL REFERENCES public.sows(id) ON DELETE CASCADE,
  version_id uuid REFERENCES public.sow_versions(id) ON DELETE SET NULL,
  section_key text,
  content text NOT NULL,
  user_id uuid NOT NULL,
  parent_id uuid REFERENCES public.sow_comments(id) ON DELETE CASCADE,
  is_resolved boolean NOT NULL DEFAULT false,
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sow_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Project members can view sow comments"
  ON public.sow_comments FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM sows s
    WHERE s.id = sow_comments.sow_id
    AND (is_project_member(auth.uid(), s.project_id) OR has_role(auth.uid(), 'admin'::app_role))
  ));

CREATE POLICY "Authenticated users can create sow comments"
  ON public.sow_comments FOR INSERT
  WITH CHECK (auth.uid() = user_id AND EXISTS (
    SELECT 1 FROM sows s
    WHERE s.id = sow_comments.sow_id
    AND (is_project_member(auth.uid(), s.project_id) OR has_role(auth.uid(), 'admin'::app_role))
  ));

CREATE POLICY "Comment authors can update own comments"
  ON public.sow_comments FOR UPDATE
  USING (auth.uid() = user_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Admins and managers can delete comments"
  ON public.sow_comments FOR DELETE
  USING (auth.uid() = user_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- 5) Update handle_new_user to process invitations
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inv RECORD;
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), NEW.email);

  -- Check for pending invitation
  SELECT * INTO inv FROM public.invitations
  WHERE email = NEW.email AND status = 'pending'
  ORDER BY created_at DESC LIMIT 1;

  IF inv.id IS NOT NULL THEN
    -- Apply intended system role
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, inv.intended_system_role::app_role);

    -- Add to project if specified
    IF inv.intended_project_id IS NOT NULL THEN
      INSERT INTO public.project_members (project_id, user_id, project_role)
      VALUES (inv.intended_project_id, NEW.id, COALESCE(inv.intended_project_role, 'developer'));
    END IF;

    -- Mark invitation accepted
    UPDATE public.invitations SET status = 'accepted' WHERE id = inv.id;
  ELSE
    -- Default role: developer (first user gets admin)
    IF (SELECT COUNT(*) FROM public.user_roles) = 0 THEN
      INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
    ELSE
      INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'developer');
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- 6) Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';
