
-- Add project branding fields
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS project_code text,
  ADD COLUMN IF NOT EXISTS icon text DEFAULT '📁',
  ADD COLUMN IF NOT EXISTS color text DEFAULT '#3B82F6';

-- Create custom board statuses per project
CREATE TABLE public.project_statuses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  key text NOT NULL,
  label text NOT NULL,
  color text DEFAULT '#6B7280',
  sort_order integer DEFAULT 0,
  wip_limit integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(project_id, key)
);

ALTER TABLE public.project_statuses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Project members can view statuses"
  ON public.project_statuses FOR SELECT
  USING (is_project_member(auth.uid(), project_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins and managers can manage statuses"
  ON public.project_statuses FOR ALL
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- Create project risks table
CREATE TABLE public.project_risks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text DEFAULT '',
  impact text DEFAULT 'medium' CHECK (impact IN ('low', 'medium', 'high')),
  probability text DEFAULT 'medium' CHECK (probability IN ('low', 'medium', 'high')),
  mitigation_plan text DEFAULT '',
  owner_id uuid,
  status text DEFAULT 'open' CHECK (status IN ('open', 'mitigated', 'closed')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.project_risks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Project members can view risks"
  ON public.project_risks FOR SELECT
  USING (is_project_member(auth.uid(), project_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins and managers can manage risks"
  ON public.project_risks FOR ALL
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE TRIGGER update_project_risks_updated_at
  BEFORE UPDATE ON public.project_risks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
