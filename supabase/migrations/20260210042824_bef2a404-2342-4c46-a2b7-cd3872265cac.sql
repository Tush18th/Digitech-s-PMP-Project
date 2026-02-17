
-- 1. Organization table (single-org model, one row)
CREATE TABLE public.organization (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'My Organization',
  logo_url text,
  primary_domain text,
  timezone text NOT NULL DEFAULT 'UTC',
  default_currency text NOT NULL DEFAULT 'USD',
  fiscal_year_start integer NOT NULL DEFAULT 1,
  default_working_hours numeric NOT NULL DEFAULT 8,
  default_hourly_rate numeric NOT NULL DEFAULT 0,
  password_policy jsonb DEFAULT '{}',
  attendance_rules jsonb DEFAULT '{}',
  holidays jsonb DEFAULT '[]',
  owner_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.organization ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage organization"
  ON public.organization FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated users can view organization"
  ON public.organization FOR SELECT
  USING (true);

-- Insert default org row
INSERT INTO public.organization (name) VALUES ('My Organization');

-- Trigger for updated_at
CREATE TRIGGER update_organization_updated_at
  BEFORE UPDATE ON public.organization
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- 2. Add financial fields to projects
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS billing_model text NOT NULL DEFAULT 'time_material',
  ADD COLUMN IF NOT EXISTS budget numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS currency text DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS require_task_approval boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS require_timelog_approval boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS require_worklog_correction_approval boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS lock_on_completion boolean NOT NULL DEFAULT false;

-- 3. Add is_billable to project_members
ALTER TABLE public.project_members
  ADD COLUMN IF NOT EXISTS is_billable boolean NOT NULL DEFAULT true;

-- 4. Attendance audit log
CREATE TABLE public.attendance_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attendance_id uuid NOT NULL REFERENCES public.attendance(id) ON DELETE CASCADE,
  edited_by uuid NOT NULL,
  original_check_in timestamptz,
  original_check_out timestamptz,
  original_total_hours numeric,
  new_check_in timestamptz,
  new_check_out timestamptz,
  new_total_hours numeric,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.attendance_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage attendance audit logs"
  ON public.attendance_audit_log FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can view attendance audit logs"
  ON public.attendance_audit_log FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 5. Allow admins to update any attendance record
CREATE POLICY "Admins can update any attendance"
  ON public.attendance FOR UPDATE
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 6. Allow admins to view all attendance
CREATE POLICY "Admins can view all attendance"
  ON public.attendance FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));
