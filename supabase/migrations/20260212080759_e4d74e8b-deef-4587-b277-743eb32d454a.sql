
-- ==========================================
-- PHASE 2: Overtime, On-Duty, Regularization
-- ==========================================

-- Overtime Policies
CREATE TABLE public.overtime_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  daily_threshold numeric NOT NULL DEFAULT 8,
  daily_multiplier numeric NOT NULL DEFAULT 1.5,
  daily_cap numeric DEFAULT NULL,
  weekly_threshold numeric DEFAULT NULL,
  weekly_multiplier numeric NOT NULL DEFAULT 1.5,
  weekly_cap numeric DEFAULT NULL,
  monthly_threshold numeric DEFAULT NULL,
  monthly_multiplier numeric NOT NULL DEFAULT 1.5,
  monthly_cap numeric DEFAULT NULL,
  weekend_multiplier numeric NOT NULL DEFAULT 2.0,
  holiday_multiplier numeric NOT NULL DEFAULT 2.0,
  applicable_employment_types text[] DEFAULT '{}',
  applicable_departments text[] DEFAULT '{}',
  applicable_locations text[] DEFAULT '{}',
  priority_order integer NOT NULL DEFAULT 0,
  effective_from date NOT NULL DEFAULT CURRENT_DATE,
  version integer NOT NULL DEFAULT 1,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.overtime_policies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can manage overtime policies" ON public.overtime_policies FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Authenticated can view active overtime policies" ON public.overtime_policies FOR SELECT USING (auth.uid() IS NOT NULL);

-- Overtime Slabs (tiered rates)
CREATE TABLE public.overtime_slabs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_id uuid NOT NULL REFERENCES public.overtime_policies(id) ON DELETE CASCADE,
  slab_type text NOT NULL DEFAULT 'daily', -- daily, weekly, monthly
  from_hours numeric NOT NULL DEFAULT 0,
  to_hours numeric,
  multiplier numeric NOT NULL DEFAULT 1.5,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.overtime_slabs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can manage overtime slabs" ON public.overtime_slabs FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Authenticated can view overtime slabs" ON public.overtime_slabs FOR SELECT USING (auth.uid() IS NOT NULL);

-- Overtime Records (calculated per employee per period)
CREATE TABLE public.overtime_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  policy_id uuid REFERENCES public.overtime_policies(id),
  period_type text NOT NULL DEFAULT 'daily', -- daily, weekly, monthly
  period_date date NOT NULL,
  regular_hours numeric NOT NULL DEFAULT 0,
  overtime_hours numeric NOT NULL DEFAULT 0,
  multiplier_applied numeric NOT NULL DEFAULT 1.0,
  payout_type text NOT NULL DEFAULT 'hour_based', -- hour_based, comp_off
  is_locked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.overtime_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own overtime" ON public.overtime_records FOR SELECT USING (auth.uid() = employee_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Admins can manage overtime records" ON public.overtime_records FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- Overtime Alerts
CREATE TABLE public.overtime_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  alert_type text NOT NULL DEFAULT 'monthly_limit', -- monthly_limit, yearly_limit, rolling_avg, frequency
  threshold_value numeric NOT NULL,
  current_value numeric NOT NULL,
  message text NOT NULL,
  is_acknowledged boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.overtime_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own alerts" ON public.overtime_alerts FOR SELECT USING (auth.uid() = employee_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Admins can manage alerts" ON public.overtime_alerts FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Users can update own alerts" ON public.overtime_alerts FOR UPDATE USING (auth.uid() = employee_id);

-- On-Duty Types
CREATE TABLE public.on_duty_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  requires_document boolean NOT NULL DEFAULT false,
  allow_future_dates boolean NOT NULL DEFAULT true,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.on_duty_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can manage on-duty types" ON public.on_duty_types FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Authenticated can view on-duty types" ON public.on_duty_types FOR SELECT USING (auth.uid() IS NOT NULL);

-- On-Duty Requests
CREATE TABLE public.on_duty_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  on_duty_type_id uuid NOT NULL REFERENCES public.on_duty_types(id),
  date date NOT NULL,
  duration_type text NOT NULL DEFAULT 'full_day', -- full_day, half_day, quarter_day, hourly
  start_time time,
  end_time time,
  hours numeric,
  reason text NOT NULL,
  document_url text,
  status text NOT NULL DEFAULT 'pending', -- pending, approved, rejected, cancelled
  approved_by uuid,
  approved_at timestamptz,
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.on_duty_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own on-duty requests" ON public.on_duty_requests FOR SELECT USING (auth.uid() = employee_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Users can insert own on-duty requests" ON public.on_duty_requests FOR INSERT WITH CHECK (auth.uid() = employee_id);
CREATE POLICY "Admins can manage on-duty requests" ON public.on_duty_requests FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Users can update own pending requests" ON public.on_duty_requests FOR UPDATE USING (auth.uid() = employee_id AND status = 'pending');

-- Regularization Requests
CREATE TABLE public.regularization_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  attendance_record_id uuid REFERENCES public.attendance_records(id),
  date date NOT NULL,
  original_check_in timestamptz,
  original_check_out timestamptz,
  requested_check_in timestamptz NOT NULL,
  requested_check_out timestamptz NOT NULL,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending', -- pending, approved, rejected, cancelled
  approved_by uuid,
  approved_at timestamptz,
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.regularization_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own regularization" ON public.regularization_requests FOR SELECT USING (auth.uid() = employee_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Users can insert own regularization" ON public.regularization_requests FOR INSERT WITH CHECK (auth.uid() = employee_id);
CREATE POLICY "Admins can manage regularization" ON public.regularization_requests FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Users can update own pending regularization" ON public.regularization_requests FOR UPDATE USING (auth.uid() = employee_id AND status = 'pending');

-- ==========================================
-- PHASE 3: Automation & Payroll
-- ==========================================

-- Pay Periods
CREATE TABLE public.pay_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  cycle_type text NOT NULL DEFAULT 'monthly', -- monthly, biweekly, weekly
  start_day integer NOT NULL DEFAULT 1,
  end_day integer NOT NULL DEFAULT 31,
  processing_date integer NOT NULL DEFAULT 5,
  report_generation_date integer NOT NULL DEFAULT 3,
  auto_reject_pending boolean NOT NULL DEFAULT false,
  auto_convert_absence_to_leave boolean NOT NULL DEFAULT false,
  include_leave_encashment boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.pay_periods ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can manage pay periods" ON public.pay_periods FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Authenticated can view pay periods" ON public.pay_periods FOR SELECT USING (auth.uid() IS NOT NULL);

-- Payroll Locks
CREATE TABLE public.payroll_locks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pay_period_id uuid REFERENCES public.pay_periods(id),
  period_start date NOT NULL,
  period_end date NOT NULL,
  locked_at timestamptz NOT NULL DEFAULT now(),
  locked_by uuid NOT NULL,
  unlock_reason text,
  unlocked_at timestamptz,
  unlocked_by uuid,
  is_locked boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.payroll_locks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can manage payroll locks" ON public.payroll_locks FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Authenticated can view payroll locks" ON public.payroll_locks FOR SELECT USING (auth.uid() IS NOT NULL);

-- Absence Scheduler Config
CREATE TABLE public.absence_scheduler_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'Default Absence Scheduler',
  is_active boolean NOT NULL DEFAULT true,
  run_time time NOT NULL DEFAULT '23:00:00',
  process_same_day boolean NOT NULL DEFAULT false,
  auto_convert_to_leave boolean NOT NULL DEFAULT false,
  send_email_notification boolean NOT NULL DEFAULT true,
  applicable_departments text[] DEFAULT '{}',
  applicable_locations text[] DEFAULT '{}',
  applicable_employment_types text[] DEFAULT '{}',
  applicable_shifts text[] DEFAULT '{}',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.absence_scheduler_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can manage absence config" ON public.absence_scheduler_config FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Authenticated can view absence config" ON public.absence_scheduler_config FOR SELECT USING (auth.uid() IS NOT NULL);

-- Present by Default Groups
CREATE TABLE public.present_by_default_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  effective_from date NOT NULL DEFAULT CURRENT_DATE,
  effective_to date,
  apply_to_all boolean NOT NULL DEFAULT false,
  specific_employee_ids uuid[] DEFAULT '{}',
  reason text NOT NULL DEFAULT '',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.present_by_default_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can manage present-by-default" ON public.present_by_default_groups FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Authenticated can view present-by-default" ON public.present_by_default_groups FOR SELECT USING (auth.uid() IS NOT NULL);

-- Email Templates
CREATE TABLE public.email_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  form_context text NOT NULL DEFAULT 'general', -- general, on_duty, regularization, overtime, absence
  subject_template text NOT NULL DEFAULT '',
  body_template text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  version integer NOT NULL DEFAULT 1,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can manage email templates" ON public.email_templates FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Authenticated can view email templates" ON public.email_templates FOR SELECT USING (auth.uid() IS NOT NULL);

-- Email Alerts Configuration
CREATE TABLE public.email_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  template_id uuid REFERENCES public.email_templates(id),
  trigger_event text NOT NULL, -- on_duty_submitted, regularization_approved, overtime_exceeded, etc.
  recipient_type text NOT NULL DEFAULT 'employee', -- employee, manager, admin, custom
  custom_recipients uuid[] DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.email_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can manage email alerts" ON public.email_alerts FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Authenticated can view email alerts" ON public.email_alerts FOR SELECT USING (auth.uid() IS NOT NULL);

-- Indexes
CREATE INDEX idx_overtime_policies_active ON public.overtime_policies(is_active, effective_from);
CREATE INDEX idx_overtime_records_employee ON public.overtime_records(employee_id, period_date);
CREATE INDEX idx_overtime_alerts_employee ON public.overtime_alerts(employee_id, is_acknowledged);
CREATE INDEX idx_on_duty_requests_employee ON public.on_duty_requests(employee_id, date);
CREATE INDEX idx_on_duty_requests_status ON public.on_duty_requests(status);
CREATE INDEX idx_regularization_employee ON public.regularization_requests(employee_id, date);
CREATE INDEX idx_regularization_status ON public.regularization_requests(status);
CREATE INDEX idx_payroll_locks_period ON public.payroll_locks(period_start, period_end);

-- Seed default on-duty types
INSERT INTO public.on_duty_types (name, description) VALUES
  ('Work from Home', 'Working remotely from home'),
  ('Client Visit', 'On-site visit to client location'),
  ('Deployment', 'On-site deployment activities'),
  ('Outdoor Meeting', 'External business meeting');

-- Seed default email templates
INSERT INTO public.email_templates (name, form_context, subject_template, body_template) VALUES
  ('On Duty Submitted', 'on_duty', 'On Duty Request Submitted - {{employee_name}}', 'Dear {{approver_name}}, {{employee_name}} has submitted an on-duty request for {{date}}. Reason: {{reason}}. Please review.'),
  ('On Duty Approved', 'on_duty', 'Your On Duty Request Approved', 'Dear {{employee_name}}, your on-duty request for {{date}} has been approved.'),
  ('Regularization Submitted', 'regularization', 'Regularization Request - {{employee_name}}', 'Dear {{approver_name}}, {{employee_name}} has submitted a regularization request for {{date}}.'),
  ('Overtime Alert', 'overtime', 'Overtime Alert - {{employee_name}}', 'Dear {{recipient_name}}, {{employee_name}} has exceeded the overtime threshold. Current: {{current_hours}}h.'),
  ('Absence Detected', 'absence', 'Absence Detected - {{employee_name}}', 'Dear {{recipient_name}}, {{employee_name}} was absent on {{date}}. No attendance record found.');
