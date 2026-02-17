
-- SOW main entity
CREATE TABLE public.sows (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  client_name TEXT DEFAULT '',
  effective_date DATE,
  status TEXT NOT NULL DEFAULT 'draft',
  owner_id UUID,
  is_governing BOOLEAN NOT NULL DEFAULT false,
  current_version INTEGER NOT NULL DEFAULT 1,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.sows ENABLE ROW LEVEL SECURITY;

-- Project members can view SOWs
CREATE POLICY "Project members can view sows"
  ON public.sows FOR SELECT
  USING (is_project_member(auth.uid(), project_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Admins, managers, project admins can create SOWs
CREATE POLICY "Admins and managers can create sows"
  ON public.sows FOR INSERT
  WITH CHECK (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- Admins and managers can update SOWs
CREATE POLICY "Admins and managers can update sows"
  ON public.sows FOR UPDATE
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- Admins can delete SOWs
CREATE POLICY "Admins can delete sows"
  ON public.sows FOR DELETE
  USING (has_role(auth.uid(), 'admin'::app_role));

-- SOW Versions
CREATE TABLE public.sow_versions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sow_id UUID NOT NULL REFERENCES public.sows(id) ON DELETE CASCADE,
  version_number TEXT NOT NULL DEFAULT 'v1.0',
  version_int INTEGER NOT NULL DEFAULT 1,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  change_summary TEXT DEFAULT '',
  ai_impact_summary JSONB,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_locked BOOLEAN NOT NULL DEFAULT false
);

ALTER TABLE public.sow_versions ENABLE ROW LEVEL SECURITY;

-- View via SOW access
CREATE POLICY "Project members can view sow versions"
  ON public.sow_versions FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.sows s
    WHERE s.id = sow_versions.sow_id
    AND (is_project_member(auth.uid(), s.project_id) OR has_role(auth.uid(), 'admin'::app_role))
  ));

CREATE POLICY "Admins and managers can create sow versions"
  ON public.sow_versions FOR INSERT
  WITH CHECK (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Admins and managers can update sow versions"
  ON public.sow_versions FOR UPDATE
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- SOW Activity / Audit Trail
CREATE TABLE public.sow_activity (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sow_id UUID NOT NULL REFERENCES public.sows(id) ON DELETE CASCADE,
  version_id UUID REFERENCES public.sow_versions(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  detail TEXT DEFAULT '',
  user_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.sow_activity ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Project members can view sow activity"
  ON public.sow_activity FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.sows s
    WHERE s.id = sow_activity.sow_id
    AND (is_project_member(auth.uid(), s.project_id) OR has_role(auth.uid(), 'admin'::app_role))
  ));

CREATE POLICY "Authenticated can insert sow activity"
  ON public.sow_activity FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Triggers for updated_at
CREATE TRIGGER update_sows_updated_at
  BEFORE UPDATE ON public.sows
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Index for performance
CREATE INDEX idx_sows_project_id ON public.sows(project_id);
CREATE INDEX idx_sow_versions_sow_id ON public.sow_versions(sow_id);
CREATE INDEX idx_sow_activity_sow_id ON public.sow_activity(sow_id);
