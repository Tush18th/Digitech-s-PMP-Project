
-- ============================================
-- PHASE 1: Core Attendance System - Fresh Rebuild
-- ============================================

-- 1. Attendance Shifts
CREATE TABLE public.attendance_shifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  start_time time NOT NULL DEFAULT '09:00',
  end_time time NOT NULL DEFAULT '18:00',
  is_default boolean NOT NULL DEFAULT false,
  is_night_shift boolean NOT NULL DEFAULT false,
  late_night_start time DEFAULT '22:00',
  late_night_end time DEFAULT '06:00',
  late_night_multiplier numeric DEFAULT 1.0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.attendance_shifts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage shifts" ON public.attendance_shifts
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Authenticated can view shifts" ON public.attendance_shifts
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- 2. Attendance Policies
CREATE TABLE public.attendance_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'Default Policy',
  calculation_method text NOT NULL DEFAULT 'first_last'
    CHECK (calculation_method IN ('first_last', 'session_based')),
  strict_mode boolean NOT NULL DEFAULT true,
  full_day_hours numeric NOT NULL DEFAULT 8.0,
  half_day_hours numeric NOT NULL DEFAULT 4.0,
  rounding_rule text NOT NULL DEFAULT 'none'
    CHECK (rounding_rule IN ('none', 'nearest', 'up', 'down')),
  rounding_minutes int NOT NULL DEFAULT 15,
  grace_late_minutes int NOT NULL DEFAULT 10,
  grace_early_minutes int NOT NULL DEFAULT 10,
  max_daily_hours numeric NOT NULL DEFAULT 12.0,
  overtime_daily_cap numeric DEFAULT 4.0,
  effective_from date NOT NULL DEFAULT CURRENT_DATE,
  applicable_scope jsonb DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.attendance_policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage policies" ON public.attendance_policies
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Authenticated can view active policies" ON public.attendance_policies
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- 3. Break Types
CREATE TABLE public.break_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL DEFAULT 'personal'
    CHECK (category IN ('lunch', 'personal', 'official', 'other')),
  max_duration_minutes int NOT NULL DEFAULT 60,
  is_paid boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.break_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage break types" ON public.break_types
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Authenticated can view break types" ON public.break_types
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- 4. Geo-Fence Zones
CREATE TABLE public.geo_fence_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  latitude numeric NOT NULL,
  longitude numeric NOT NULL,
  radius_meters int NOT NULL DEFAULT 200,
  active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.geo_fence_zones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage geo zones" ON public.geo_fence_zones
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Authenticated can view geo zones" ON public.geo_fence_zones
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- 5. IP Whitelist
CREATE TABLE public.ip_whitelist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address text NOT NULL,
  label text DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ip_whitelist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage IP whitelist" ON public.ip_whitelist
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated can view IP whitelist" ON public.ip_whitelist
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- 6. Attendance Records (replaces old attendance concept)
CREATE TABLE public.attendance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  shift_id uuid REFERENCES public.attendance_shifts(id),
  policy_id uuid REFERENCES public.attendance_policies(id),
  status text NOT NULL DEFAULT 'present'
    CHECK (status IN ('present', 'half_day', 'absent', 'on_duty', 'holiday', 'weekly_off')),
  calculated_hours numeric DEFAULT 0,
  paid_hours numeric DEFAULT 0,
  overtime_hours numeric DEFAULT 0,
  late_flag boolean NOT NULL DEFAULT false,
  early_exit_flag boolean NOT NULL DEFAULT false,
  late_minutes int DEFAULT 0,
  early_minutes int DEFAULT 0,
  auto_generated boolean NOT NULL DEFAULT false,
  is_locked boolean NOT NULL DEFAULT false,
  correction_status text NOT NULL DEFAULT 'none'
    CHECK (correction_status IN ('none', 'pending', 'approved', 'rejected')),
  correction_reason text,
  approved_by uuid,
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(employee_id, date)
);

ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own records" ON public.attendance_records
  FOR SELECT USING (auth.uid() = employee_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Users can insert own records" ON public.attendance_records
  FOR INSERT WITH CHECK (auth.uid() = employee_id);

CREATE POLICY "Users can update own records" ON public.attendance_records
  FOR UPDATE USING (auth.uid() = employee_id AND is_locked = false);

CREATE POLICY "Admins can manage all records" ON public.attendance_records
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- 7. Attendance Punches (each check-in/out event)
CREATE TABLE public.attendance_punches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid NOT NULL REFERENCES public.attendance_records(id) ON DELETE CASCADE,
  punch_type text NOT NULL CHECK (punch_type IN ('check_in', 'check_out')),
  punch_time timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'web'
    CHECK (source IN ('web', 'mobile', 'kiosk', 'admin_override')),
  ip_address text,
  geo_location jsonb,
  geo_verified boolean DEFAULT false,
  geo_fence_id uuid REFERENCES public.geo_fence_zones(id),
  photo_url text,
  facial_verified boolean DEFAULT false,
  device_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.attendance_punches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own punches" ON public.attendance_punches
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.attendance_records ar WHERE ar.id = record_id AND (ar.employee_id = auth.uid() OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role])))
  );

CREATE POLICY "Users can insert own punches" ON public.attendance_punches
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.attendance_records ar WHERE ar.id = record_id AND ar.employee_id = auth.uid())
  );

CREATE POLICY "Admins can manage all punches" ON public.attendance_punches
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- 8. Break Records
CREATE TABLE public.break_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid NOT NULL REFERENCES public.attendance_records(id) ON DELETE CASCADE,
  break_type_id uuid REFERENCES public.break_types(id),
  start_time timestamptz NOT NULL DEFAULT now(),
  end_time timestamptz,
  duration_minutes numeric DEFAULT 0,
  is_paid boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.break_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own breaks" ON public.break_records
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.attendance_records ar WHERE ar.id = record_id AND (ar.employee_id = auth.uid() OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role])))
  );

CREATE POLICY "Users can manage own breaks" ON public.break_records
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.attendance_records ar WHERE ar.id = record_id AND ar.employee_id = auth.uid())
  );

CREATE POLICY "Admins can manage all breaks" ON public.break_records
  FOR ALL USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- 9. Attendance Feature Toggles
CREATE TABLE public.attendance_feature_toggles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_key text NOT NULL UNIQUE,
  label text NOT NULL,
  enabled boolean NOT NULL DEFAULT false,
  config jsonb DEFAULT '{}'::jsonb,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.attendance_feature_toggles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage toggles" ON public.attendance_feature_toggles
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated can view toggles" ON public.attendance_feature_toggles
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- Seed default feature toggles
INSERT INTO public.attendance_feature_toggles (feature_key, label, enabled) VALUES
  ('regularization', 'Regularization', true),
  ('on_duty', 'On Duty', true),
  ('hourly_permission', 'Hourly Permission', false),
  ('break_management', 'Break Management', true),
  ('kiosk_mode', 'Kiosk Mode', false),
  ('office_remote_toggle', 'Office In & Remote In', true),
  ('geo_fencing', 'Geo-Fencing', false),
  ('ip_validation', 'IP-Based Validation', false),
  ('photo_capture', 'Photo Capture at Punch', false),
  ('facial_recognition', 'Facial Recognition', false),
  ('location_tracking', 'Location Tracking', false);

-- Seed default shift
INSERT INTO public.attendance_shifts (name, start_time, end_time, is_default) VALUES
  ('General Shift', '09:00', '18:00', true);

-- Seed default policy
INSERT INTO public.attendance_policies (name, calculation_method, strict_mode, full_day_hours, half_day_hours, rounding_rule, rounding_minutes, grace_late_minutes, grace_early_minutes, max_daily_hours) VALUES
  ('Default Policy', 'first_last', true, 8.0, 4.0, 'none', 15, 10, 10, 12.0);

-- Seed default break types
INSERT INTO public.break_types (name, category, max_duration_minutes, is_paid) VALUES
  ('Lunch Break', 'lunch', 60, false),
  ('Tea Break', 'personal', 15, true),
  ('Official Meeting', 'official', 120, true);

-- Create indexes for performance
CREATE INDEX idx_attendance_records_employee_date ON public.attendance_records(employee_id, date);
CREATE INDEX idx_attendance_punches_record ON public.attendance_punches(record_id);
CREATE INDEX idx_break_records_record ON public.break_records(record_id);

-- Enable realtime for attendance records
ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance_records;
ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance_punches;
