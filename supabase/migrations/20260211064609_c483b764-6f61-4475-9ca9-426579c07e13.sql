
-- ============================================================
-- 1. ROLE ENUM UPDATE: Add 'team_lead' role
-- ============================================================
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'team_lead';

-- ============================================================
-- 2. CLIENTS TABLE
-- ============================================================
CREATE TABLE public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  company_name text,
  contact_person text,
  email text,
  phone text,
  address text,
  billing_details jsonb DEFAULT '{}'::jsonb,
  portal_access boolean DEFAULT false,
  status text NOT NULL DEFAULT 'active',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins and managers can manage clients"
  ON public.clients FOR ALL
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Client users can view their linked clients"
  ON public.clients FOR SELECT
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE TRIGGER update_clients_updated_at
  BEFORE UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Link projects to clients
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS client_id uuid REFERENCES public.clients(id);

-- ============================================================
-- 3. TEAMS TABLE
-- ============================================================
CREATE TABLE public.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  lead_id uuid,
  created_by uuid,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins and managers can manage teams"
  ON public.teams FOR ALL
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Authenticated users can view teams"
  ON public.teams FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE TRIGGER update_teams_updated_at
  BEFORE UPDATE ON public.teams
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Team members junction table
CREATE TABLE public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text DEFAULT 'member',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(team_id, user_id)
);

ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins and managers can manage team members"
  ON public.team_members FOR ALL
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Authenticated users can view team members"
  ON public.team_members FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- ============================================================
-- 4. PROFILES: Reporting hierarchy & department
-- ============================================================
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS department text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS primary_reporting_manager uuid;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS secondary_reporting_manager uuid;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS joining_date date;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS status text DEFAULT 'active';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS assigned_clients uuid[] DEFAULT '{}';

-- ============================================================
-- 5. MILESTONES TABLE
-- ============================================================
CREATE TABLE public.milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text DEFAULT '',
  amount numeric DEFAULT 0,
  start_date date,
  end_date date,
  completion_percentage integer NOT NULL DEFAULT 0,
  approval_status text NOT NULL DEFAULT 'pending',
  approved_by uuid,
  approved_at timestamptz,
  status text NOT NULL DEFAULT 'active',
  sort_order integer DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins and managers can manage milestones"
  ON public.milestones FOR ALL
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Project members can view milestones"
  ON public.milestones FOR SELECT
  USING (is_project_member(auth.uid(), project_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_milestones_updated_at
  BEFORE UPDATE ON public.milestones
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Link tasks to milestones
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS milestone_id uuid REFERENCES public.milestones(id);

-- ============================================================
-- 6. INVOICES: Link to milestones (re-enable module)
-- ============================================================
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS milestone_id uuid REFERENCES public.milestones(id);
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS billing_type text DEFAULT 'hourly';

-- ============================================================
-- 7. PRIORITY ESCALATION FIELDS ON TASKS
-- ============================================================
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS auto_escalation_flag boolean DEFAULT false;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS escalation_date timestamptz;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS priority_modified_by uuid;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS priority_modified_at timestamptz;

-- ============================================================
-- 8. CHECKOUT VALIDATION LOG
-- ============================================================
CREATE TABLE public.checkout_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  attendance_id uuid REFERENCES public.attendance(id),
  pending_tasks jsonb DEFAULT '[]'::jsonb,
  comment text NOT NULL,
  notification_sent boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.checkout_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own checkout logs"
  ON public.checkout_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own checkout logs"
  ON public.checkout_logs FOR SELECT
  USING (auth.uid() = user_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- ============================================================
-- 9. ENABLE REALTIME for key tables
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.milestones;
ALTER PUBLICATION supabase_realtime ADD TABLE public.clients;
