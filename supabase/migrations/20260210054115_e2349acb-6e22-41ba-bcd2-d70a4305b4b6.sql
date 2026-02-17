
-- Sprints table
CREATE TABLE public.sprints (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  goal TEXT DEFAULT '',
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'planning', -- planning, active, completed
  planned_points NUMERIC DEFAULT 0,
  completed_points NUMERIC DEFAULT 0,
  velocity NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.sprints ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Project members can view sprints"
ON public.sprints FOR SELECT
USING (is_project_member(auth.uid(), project_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Non-client members can manage sprints"
ON public.sprints FOR ALL
USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]) OR
  (is_project_member(auth.uid(), project_id) AND NOT has_role(auth.uid(), 'client'::app_role)));

-- Add sprint_id to tasks
ALTER TABLE public.tasks ADD COLUMN sprint_id UUID REFERENCES public.sprints(id) ON DELETE SET NULL;
ALTER TABLE public.tasks ADD COLUMN story_points NUMERIC DEFAULT 0;

-- Sprint retrospectives
CREATE TABLE public.sprint_retrospectives (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sprint_id UUID NOT NULL REFERENCES public.sprints(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  content JSONB NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'draft', -- draft, approved
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.sprint_retrospectives ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Project members can view retrospectives"
ON public.sprint_retrospectives FOR SELECT
USING (is_project_member(auth.uid(), project_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Non-client members can manage retrospectives"
ON public.sprint_retrospectives FOR ALL
USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]) OR
  (is_project_member(auth.uid(), project_id) AND NOT has_role(auth.uid(), 'client'::app_role)));

-- Notifications table for in-app alerts
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info', -- info, warning, danger, budget_alert, ai_insight
  entity_type TEXT, -- project, sprint, etc
  entity_id TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications"
ON public.notifications FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
ON public.notifications FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "System can insert notifications"
ON public.notifications FOR INSERT
WITH CHECK (true);

-- Add AI settings to organization
ALTER TABLE public.organization ADD COLUMN IF NOT EXISTS ai_settings JSONB DEFAULT '{"retrospectives_enabled": true, "budget_predictions_enabled": true, "model": "google/gemini-3-flash-preview", "alert_thresholds": [5, 10, 20, 100]}';

-- Budget predictions log
CREATE TABLE public.budget_predictions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  predicted_final_cost NUMERIC NOT NULL DEFAULT 0,
  budget NUMERIC NOT NULL DEFAULT 0,
  overrun_percentage NUMERIC DEFAULT 0,
  overrun_likelihood TEXT DEFAULT 'low', -- low, medium, high, critical
  burn_rate_weekly NUMERIC DEFAULT 0,
  remaining_scope_hours NUMERIC DEFAULT 0,
  recommendations JSONB DEFAULT '[]',
  reason TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.budget_predictions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Project members can view predictions"
ON public.budget_predictions FOR SELECT
USING (is_project_member(auth.uid(), project_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "System can insert predictions"
ON public.budget_predictions FOR INSERT
WITH CHECK (true);

-- Triggers
CREATE TRIGGER update_sprints_updated_at BEFORE UPDATE ON public.sprints
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_retrospectives_updated_at BEFORE UPDATE ON public.sprint_retrospectives
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
