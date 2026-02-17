
-- ========================================
-- SHIFT MANAGEMENT MODULE - Full Schema
-- ========================================

-- 1. Extend attendance_shifts with margins, core hours, color, weekend logic, allowance
ALTER TABLE public.attendance_shifts
  ADD COLUMN IF NOT EXISTS color VARCHAR(7) DEFAULT '#3b82f6',
  ADD COLUMN IF NOT EXISTS margin_before_minutes INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS margin_after_minutes INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS core_start_time TIME DEFAULT '09:00',
  ADD COLUMN IF NOT EXISTS core_end_time TIME DEFAULT '18:00',
  ADD COLUMN IF NOT EXISTS weekend_source VARCHAR(20) DEFAULT 'location' CHECK (weekend_source IN ('location','shift')),
  ADD COLUMN IF NOT EXISTS shift_weekends JSONB DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS provide_allowance BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS allowance_min_hours NUMERIC(4,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS eligibility_criteria JSONB DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS description TEXT;

-- 2. Shift Mapping Configuration (global permissions)
CREATE TABLE IF NOT EXISTS public.shift_mapping_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  view_by_manager BOOLEAN DEFAULT true,
  view_by_employee BOOLEAN DEFAULT true,
  edit_by_manager BOOLEAN DEFAULT true,
  edit_by_employee BOOLEAN DEFAULT false,
  edit_past_current_pay_period BOOLEAN DEFAULT false,
  edit_past_current_year BOOLEAN DEFAULT false,
  allow_dept_view BOOLEAN DEFAULT false,
  mandatory_reason_for_change BOOLEAN DEFAULT false,
  require_approval_for_change BOOLEAN DEFAULT false,
  notify_on_change_email BOOLEAN DEFAULT true,
  notify_on_change_feed BOOLEAN DEFAULT true,
  updated_at TIMESTAMPTZ DEFAULT now(),
  updated_by UUID
);

ALTER TABLE public.shift_mapping_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage shift mapping config"
  ON public.shift_mapping_config FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated users can view shift mapping config"
  ON public.shift_mapping_config FOR SELECT
  TO authenticated
  USING (true);

-- Seed default row
INSERT INTO public.shift_mapping_config (id) VALUES (gen_random_uuid())
  ON CONFLICT DO NOTHING;

-- 3. Employee Shift Mappings
CREATE TABLE IF NOT EXISTS public.employee_shift_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL,
  shift_id UUID NOT NULL REFERENCES public.attendance_shifts(id),
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  effective_to DATE,
  assigned_by UUID,
  change_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.employee_shift_mappings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage shift mappings"
  ON public.employee_shift_mappings FOR ALL
  TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Users view own shift mappings"
  ON public.employee_shift_mappings FOR SELECT
  TO authenticated
  USING (employee_id = auth.uid());

CREATE INDEX idx_shift_mappings_employee ON public.employee_shift_mappings(employee_id);
CREATE INDEX idx_shift_mappings_shift ON public.employee_shift_mappings(shift_id);

-- 4. Auto Shift Assignment Configuration
CREATE TABLE IF NOT EXISTS public.auto_shift_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enabled BOOLEAN DEFAULT false,
  assignment_strategy VARCHAR(30) DEFAULT 'closest' CHECK (assignment_strategy IN ('closest','first_eligible','strict_window')),
  applicable_to VARCHAR(20) DEFAULT 'all' CHECK (applicable_to IN ('all','specific')),
  applicable_users UUID[] DEFAULT '{}',
  applicable_criteria JSONB DEFAULT '[]',
  exception_users UUID[] DEFAULT '{}',
  exception_criteria JSONB DEFAULT '[]',
  notify_email BOOLEAN DEFAULT true,
  notify_feed BOOLEAN DEFAULT true,
  require_approval BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT now(),
  updated_by UUID
);

ALTER TABLE public.auto_shift_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage auto shift config"
  ON public.auto_shift_config FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated view auto shift config"
  ON public.auto_shift_config FOR SELECT
  TO authenticated
  USING (true);

-- Seed default row
INSERT INTO public.auto_shift_config (id) VALUES (gen_random_uuid())
  ON CONFLICT DO NOTHING;

-- 5. Shift Patterns
CREATE TABLE IF NOT EXISTS public.shift_patterns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  pattern_type VARCHAR(20) DEFAULT 'weekly' CHECK (pattern_type IN ('weekly','biweekly','monthly','custom')),
  cycle_days INT DEFAULT 7,
  pattern_definition JSONB NOT NULL DEFAULT '[]',
  max_consecutive_days INT,
  mandatory_rest_days INT DEFAULT 1,
  is_active BOOLEAN DEFAULT true,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.shift_patterns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage shift patterns"
  ON public.shift_patterns FOR ALL
  TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Authenticated view shift patterns"
  ON public.shift_patterns FOR SELECT
  TO authenticated
  USING (true);

-- 6. Pattern Assignments (map patterns to employees/departments/locations)
CREATE TABLE IF NOT EXISTS public.shift_pattern_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pattern_id UUID NOT NULL REFERENCES public.shift_patterns(id) ON DELETE CASCADE,
  assignment_type VARCHAR(20) NOT NULL CHECK (assignment_type IN ('employee','department','location','team')),
  assignment_value TEXT NOT NULL,
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  effective_to DATE,
  assigned_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.shift_pattern_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage pattern assignments"
  ON public.shift_pattern_assignments FOR ALL
  TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Authenticated view pattern assignments"
  ON public.shift_pattern_assignments FOR SELECT
  TO authenticated
  USING (true);

-- 7. Shift Change Audit Log
CREATE TABLE IF NOT EXISTS public.shift_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type VARCHAR(30) NOT NULL,
  entity_id UUID NOT NULL,
  action VARCHAR(30) NOT NULL,
  old_value JSONB,
  new_value JSONB,
  reason TEXT,
  performed_by UUID,
  performed_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.shift_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view shift audit"
  ON public.shift_audit_log FOR SELECT
  TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Authenticated insert shift audit"
  ON public.shift_audit_log FOR INSERT
  TO authenticated
  WITH CHECK (true);
