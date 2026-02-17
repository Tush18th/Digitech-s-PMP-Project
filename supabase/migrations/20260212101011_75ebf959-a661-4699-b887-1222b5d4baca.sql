
-- ============================================================
-- LEAVE MANAGEMENT ENGINE
-- ============================================================

-- Leave Types (Casual, Sick, Earned, Emergency, Maternity, etc.)
CREATE TABLE public.leave_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  description text DEFAULT '',
  is_paid boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  color text DEFAULT '#3B82F6',
  icon text DEFAULT 'calendar',
  allow_half_day boolean NOT NULL DEFAULT true,
  allow_hourly boolean NOT NULL DEFAULT false,
  max_consecutive_days integer DEFAULT NULL,
  min_days_notice integer DEFAULT 0,
  requires_document boolean NOT NULL DEFAULT false,
  document_after_days integer DEFAULT NULL,
  gender_restriction text DEFAULT NULL, -- 'male', 'female', null=all
  is_comp_off boolean NOT NULL DEFAULT false,
  is_restricted boolean NOT NULL DEFAULT false,
  sort_order integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.leave_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view leave types" ON public.leave_types
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins can manage leave types" ON public.leave_types
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- Leave Policies (configurable rules per leave type)
CREATE TABLE public.leave_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  leave_type_id uuid NOT NULL REFERENCES public.leave_types(id) ON DELETE CASCADE,
  is_active boolean NOT NULL DEFAULT true,
  effective_from date NOT NULL DEFAULT CURRENT_DATE,
  effective_to date DEFAULT NULL,
  
  -- Entitlement model
  entitlement_model text NOT NULL DEFAULT 'fixed', -- fixed, experience_based, grant_based, attendance_based
  annual_quota numeric NOT NULL DEFAULT 0,
  
  -- Experience-based rules
  experience_slabs jsonb DEFAULT '[]', -- [{min_years, max_years, quota}]
  
  -- Attendance-based rules  
  attendance_threshold_percent numeric DEFAULT NULL,
  attendance_bonus_days numeric DEFAULT 0,
  
  -- Allocation
  allocation_frequency text NOT NULL DEFAULT 'yearly', -- yearly, quarterly, monthly
  proration_enabled boolean NOT NULL DEFAULT true,
  proration_method text DEFAULT 'proportional', -- proportional, round_up, round_down
  
  -- Carry forward
  carry_forward_enabled boolean NOT NULL DEFAULT false,
  carry_forward_max numeric DEFAULT 0,
  carry_forward_expiry_months integer DEFAULT NULL,
  
  -- Encashment
  encashment_enabled boolean NOT NULL DEFAULT false,
  encashment_max_days numeric DEFAULT 0,
  encashment_min_balance numeric DEFAULT 0,
  
  -- Sandwich policy
  sandwich_enabled boolean NOT NULL DEFAULT false,
  sandwich_threshold_days integer DEFAULT 2,
  sandwich_include_weekends boolean DEFAULT true,
  sandwich_include_holidays boolean DEFAULT true,
  
  -- Restrictions
  max_applications_per_month integer DEFAULT NULL,
  min_gap_between_leaves integer DEFAULT 0,
  future_leave_window_days integer DEFAULT 365,
  clubbing_restricted_with uuid[] DEFAULT '{}', -- leave_type_ids
  
  -- Scope
  applicable_departments text[] DEFAULT '{}',
  applicable_locations text[] DEFAULT '{}',
  applicable_employment_types text[] DEFAULT '{}',
  
  created_by uuid DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.leave_policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view leave policies" ON public.leave_policies
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins can manage leave policies" ON public.leave_policies
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- Leave Balances (per employee per leave type per year)
CREATE TABLE public.leave_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  leave_type_id uuid NOT NULL REFERENCES public.leave_types(id),
  policy_id uuid REFERENCES public.leave_policies(id),
  year integer NOT NULL DEFAULT EXTRACT(YEAR FROM now()),
  
  entitled numeric NOT NULL DEFAULT 0,
  taken numeric NOT NULL DEFAULT 0,
  pending numeric NOT NULL DEFAULT 0,
  carried_forward numeric NOT NULL DEFAULT 0,
  adjustment numeric NOT NULL DEFAULT 0,
  encashed numeric NOT NULL DEFAULT 0,
  lapsed numeric NOT NULL DEFAULT 0,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  UNIQUE(employee_id, leave_type_id, year)
);

ALTER TABLE public.leave_balances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own balances" ON public.leave_balances
  FOR SELECT USING (auth.uid() = employee_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Admins can manage balances" ON public.leave_balances
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- Leave Requests
CREATE TABLE public.leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  leave_type_id uuid NOT NULL REFERENCES public.leave_types(id),
  
  start_date date NOT NULL,
  end_date date NOT NULL,
  duration_type text NOT NULL DEFAULT 'full_day', -- full_day, first_half, second_half, hourly
  total_days numeric NOT NULL DEFAULT 1,
  
  -- Hourly leave
  start_time time DEFAULT NULL,
  end_time time DEFAULT NULL,
  total_hours numeric DEFAULT NULL,
  
  reason text NOT NULL DEFAULT '',
  document_url text DEFAULT NULL,
  
  status text NOT NULL DEFAULT 'pending', -- pending, approved, rejected, cancelled, revoked
  
  approved_by uuid DEFAULT NULL,
  approved_at timestamptz DEFAULT NULL,
  rejection_reason text DEFAULT NULL,
  
  cancellation_reason text DEFAULT NULL,
  cancelled_at timestamptz DEFAULT NULL,
  cancelled_by uuid DEFAULT NULL,
  
  -- Sandwich calculation
  sandwich_days numeric DEFAULT 0,
  original_days numeric DEFAULT 0,
  
  -- Comp off reference
  comp_off_id uuid DEFAULT NULL,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own requests" ON public.leave_requests
  FOR SELECT USING (auth.uid() = employee_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Users can insert own requests" ON public.leave_requests
  FOR INSERT WITH CHECK (auth.uid() = employee_id);
CREATE POLICY "Users can update own pending requests" ON public.leave_requests
  FOR UPDATE USING (auth.uid() = employee_id AND status = 'pending');
CREATE POLICY "Admins can manage all requests" ON public.leave_requests
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- Compensatory Off Records
CREATE TABLE public.comp_off_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  work_date date NOT NULL,
  work_type text NOT NULL DEFAULT 'weekend', -- weekend, holiday, non_working_day
  hours_worked numeric NOT NULL DEFAULT 0,
  
  status text NOT NULL DEFAULT 'pending', -- pending, approved, rejected, used, expired
  
  credit_days numeric NOT NULL DEFAULT 1,
  validity_days integer NOT NULL DEFAULT 30,
  expires_at date NOT NULL,
  
  approved_by uuid DEFAULT NULL,
  approved_at timestamptz DEFAULT NULL,
  
  used_in_leave_id uuid REFERENCES public.leave_requests(id) DEFAULT NULL,
  
  reason text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.comp_off_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own comp off" ON public.comp_off_records
  FOR SELECT USING (auth.uid() = employee_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Users can insert own comp off" ON public.comp_off_records
  FOR INSERT WITH CHECK (auth.uid() = employee_id);
CREATE POLICY "Admins can manage comp off" ON public.comp_off_records
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- Leave Cancellation Rules
CREATE TABLE public.leave_cancellation_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'Default',
  is_active boolean NOT NULL DEFAULT true,
  
  employee_can_cancel boolean NOT NULL DEFAULT true,
  manager_can_cancel boolean NOT NULL DEFAULT true,
  hr_can_cancel boolean NOT NULL DEFAULT true,
  
  allow_past_cancellation boolean NOT NULL DEFAULT false,
  past_cancellation_window_days integer DEFAULT 0,
  allow_partial_cancellation boolean NOT NULL DEFAULT false,
  requires_approval boolean NOT NULL DEFAULT false,
  mandatory_reason boolean NOT NULL DEFAULT true,
  trigger_payroll_recalc boolean NOT NULL DEFAULT true,
  
  applicable_leave_types uuid[] DEFAULT '{}',
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.leave_cancellation_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view cancellation rules" ON public.leave_cancellation_rules
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins can manage cancellation rules" ON public.leave_cancellation_rules
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- Bradford Score Tracking
CREATE TABLE public.bradford_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  absence_instances integer NOT NULL DEFAULT 0,
  total_days_absent numeric NOT NULL DEFAULT 0,
  score numeric NOT NULL DEFAULT 0, -- S² × D
  threshold_band text DEFAULT 'low', -- low, medium, high, critical
  created_at timestamptz NOT NULL DEFAULT now(),
  
  UNIQUE(employee_id, period_start, period_end)
);

ALTER TABLE public.bradford_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own scores" ON public.bradford_scores
  FOR SELECT USING (auth.uid() = employee_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Admins can manage scores" ON public.bradford_scores
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- Bradford Score Configuration
CREATE TABLE public.bradford_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  is_active boolean NOT NULL DEFAULT true,
  low_threshold numeric NOT NULL DEFAULT 50,
  medium_threshold numeric NOT NULL DEFAULT 200,
  high_threshold numeric NOT NULL DEFAULT 500,
  critical_threshold numeric NOT NULL DEFAULT 1000,
  calculation_period_months integer NOT NULL DEFAULT 12,
  alert_on_medium boolean NOT NULL DEFAULT true,
  alert_on_high boolean NOT NULL DEFAULT true,
  alert_on_critical boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.bradford_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view config" ON public.bradford_config
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins can manage config" ON public.bradford_config
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- ============================================================
-- WORK CALENDAR & HOLIDAY ENGINE
-- ============================================================

-- Work Calendars
CREATE TABLE public.work_calendars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  is_default boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  effective_from date NOT NULL DEFAULT CURRENT_DATE,
  effective_to date DEFAULT NULL,
  
  -- Year definition
  year_type text NOT NULL DEFAULT 'calendar', -- calendar, fiscal
  
  -- Week structure
  week_start_day integer NOT NULL DEFAULT 1, -- 1=Monday, 7=Sunday
  
  -- Weekend pattern
  weekend_type text NOT NULL DEFAULT 'fixed', -- fixed, alternate, custom_rotating
  fixed_weekends integer[] DEFAULT '{6,7}', -- day numbers
  alternate_pattern jsonb DEFAULT '{}', -- e.g., {"2nd_saturday": true, "4th_saturday": true}
  
  -- Half day
  half_day_enabled boolean NOT NULL DEFAULT false,
  half_day_weekday integer DEFAULT NULL,
  half_day_hours numeric DEFAULT 4,
  
  -- Scope
  applicable_locations text[] DEFAULT '{}',
  applicable_departments text[] DEFAULT '{}',
  
  created_by uuid DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.work_calendars ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view calendars" ON public.work_calendars
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins can manage calendars" ON public.work_calendars
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- Holidays (enhanced classification)
CREATE TABLE public.holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  date date NOT NULL,
  end_date date DEFAULT NULL, -- multi-day holidays
  
  classification text NOT NULL DEFAULT 'standard', -- standard, restricted, national
  is_optional boolean NOT NULL DEFAULT false,
  max_optional_per_year integer DEFAULT NULL,
  
  -- Effects
  affects_payroll_multiplier boolean NOT NULL DEFAULT false,
  payroll_multiplier numeric DEFAULT 1.0,
  affects_overtime boolean NOT NULL DEFAULT true,
  affects_comp_off boolean NOT NULL DEFAULT true,
  
  -- Scope
  calendar_id uuid REFERENCES public.work_calendars(id) DEFAULT NULL,
  applicable_locations text[] DEFAULT '{}',
  
  -- Reminder
  reminder_enabled boolean NOT NULL DEFAULT false,
  reminder_days_before integer DEFAULT 1,
  
  year integer NOT NULL DEFAULT EXTRACT(YEAR FROM now()),
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view holidays" ON public.holidays
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins can manage holidays" ON public.holidays
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- ============================================================
-- WORKFLOW & APPROVAL ENGINE
-- ============================================================

-- Workflow Definitions
CREATE TABLE public.workflow_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  entity_type text NOT NULL, -- leave_request, comp_off, regularization, on_duty, attendance_correction
  is_active boolean NOT NULL DEFAULT true,
  
  -- Trigger
  trigger_event text NOT NULL, -- submitted, status_changed, absence_detected
  trigger_conditions jsonb DEFAULT '{}',
  
  -- Approval chain
  approval_levels integer NOT NULL DEFAULT 1,
  approval_chain jsonb NOT NULL DEFAULT '[]', -- [{level, approver_type, approver_id, auto_approve_hours}]
  
  -- Actions
  actions jsonb NOT NULL DEFAULT '[]', -- [{type, config}] -- send_email, update_status, webhook, escalation
  
  -- Escalation
  escalation_enabled boolean NOT NULL DEFAULT false,
  escalation_hours integer DEFAULT 48,
  escalation_to text DEFAULT 'hr', -- hr, skip_level_manager, admin
  
  created_by uuid DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.workflow_definitions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view workflows" ON public.workflow_definitions
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins can manage workflows" ON public.workflow_definitions
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- Workflow Instances (tracking execution)
CREATE TABLE public.workflow_instances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id uuid NOT NULL REFERENCES public.workflow_definitions(id),
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  initiated_by uuid NOT NULL,
  
  current_level integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'pending', -- pending, in_progress, approved, rejected, escalated, cancelled
  
  approval_history jsonb NOT NULL DEFAULT '[]', -- [{level, approver_id, action, timestamp, comments}]
  
  escalated_at timestamptz DEFAULT NULL,
  completed_at timestamptz DEFAULT NULL,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.workflow_instances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own instances" ON public.workflow_instances
  FOR SELECT USING (auth.uid() = initiated_by OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Admins can manage instances" ON public.workflow_instances
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Users can insert instances" ON public.workflow_instances
  FOR INSERT WITH CHECK (auth.uid() = initiated_by);

-- ============================================================
-- CALENDAR INTEGRATION
-- ============================================================

CREATE TABLE public.calendar_integrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  provider text NOT NULL, -- google, microsoft
  is_active boolean NOT NULL DEFAULT true,
  
  access_token text DEFAULT NULL,
  refresh_token text DEFAULT NULL,
  token_expires_at timestamptz DEFAULT NULL,
  
  sync_config jsonb DEFAULT '{"event_naming": "{leave_type} - {employee_name}", "event_status": "busy", "sync_leaves": true, "sync_holidays": true}',
  
  last_synced_at timestamptz DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  UNIQUE(employee_id, provider)
);

ALTER TABLE public.calendar_integrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own integrations" ON public.calendar_integrations
  FOR ALL USING (auth.uid() = employee_id);
CREATE POLICY "Admins can view all integrations" ON public.calendar_integrations
  FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));

-- ============================================================
-- ENHANCED PAYROLL GOVERNANCE
-- ============================================================

-- Add leave-related fields to pay_periods
ALTER TABLE public.pay_periods
  ADD COLUMN IF NOT EXISTS include_weekends_payable boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS include_holidays_payable boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS lop_handling text NOT NULL DEFAULT 'same_period', -- same_period, carry_forward
  ADD COLUMN IF NOT EXISTS lock_attendance boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS lock_leave boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS lock_timesheet boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS prevent_retroactive_edits boolean NOT NULL DEFAULT true;

-- ============================================================
-- LEAVE ADJUSTMENT LOG (audit trail for balance changes)
-- ============================================================

CREATE TABLE public.leave_adjustment_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  leave_type_id uuid NOT NULL REFERENCES public.leave_types(id),
  adjustment_type text NOT NULL, -- credit, debit, carry_forward, encashment, lapse, sandwich
  days numeric NOT NULL,
  reason text NOT NULL,
  performed_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.leave_adjustment_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own adjustments" ON public.leave_adjustment_log
  FOR SELECT USING (auth.uid() = employee_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Admins can insert adjustments" ON public.leave_adjustment_log
  FOR INSERT WITH CHECK (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- ============================================================
-- TRIGGERS
-- ============================================================

CREATE TRIGGER update_leave_types_updated_at BEFORE UPDATE ON public.leave_types
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_leave_policies_updated_at BEFORE UPDATE ON public.leave_policies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_leave_balances_updated_at BEFORE UPDATE ON public.leave_balances
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_leave_requests_updated_at BEFORE UPDATE ON public.leave_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_comp_off_records_updated_at BEFORE UPDATE ON public.comp_off_records
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_work_calendars_updated_at BEFORE UPDATE ON public.work_calendars
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_holidays_updated_at BEFORE UPDATE ON public.holidays
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_workflow_definitions_updated_at BEFORE UPDATE ON public.workflow_definitions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_workflow_instances_updated_at BEFORE UPDATE ON public.workflow_instances
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_calendar_integrations_updated_at BEFORE UPDATE ON public.calendar_integrations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Insert default bradford config
INSERT INTO public.bradford_config (is_active, low_threshold, medium_threshold, high_threshold, critical_threshold)
VALUES (true, 50, 200, 500, 1000);

-- Insert default leave types
INSERT INTO public.leave_types (name, code, description, is_paid, allow_half_day, sort_order) VALUES
  ('Casual Leave', 'CL', 'For personal or casual reasons', true, true, 1),
  ('Sick Leave', 'SL', 'For medical reasons', true, true, 2),
  ('Earned Leave', 'EL', 'Earned/privilege leave', true, true, 3),
  ('Emergency Leave', 'EMGL', 'For emergency situations', true, false, 4),
  ('Maternity Leave', 'ML', 'For maternity', true, false, 5),
  ('Bereavement Leave', 'BL', 'For bereavement', true, false, 6),
  ('Compensatory Off', 'CO', 'For working on holidays/weekends', true, true, 7),
  ('Short Leave', 'SHL', 'Short duration leave', true, false, 8);

UPDATE public.leave_types SET is_comp_off = true WHERE code = 'CO';
UPDATE public.leave_types SET gender_restriction = 'female' WHERE code = 'ML';

-- Insert default work calendar
INSERT INTO public.work_calendars (name, is_default, is_active, week_start_day, weekend_type, fixed_weekends)
VALUES ('Default Calendar', true, true, 1, 'fixed', '{6,7}');
