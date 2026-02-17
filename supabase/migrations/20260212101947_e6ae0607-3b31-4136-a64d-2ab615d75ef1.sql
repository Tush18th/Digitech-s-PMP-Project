
-- Create holiday_calendars table
CREATE TABLE public.holiday_calendars (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM now()),
  start_date DATE,
  end_date DATE,
  locations TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.holiday_calendars ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Authenticated users can view holiday calendars"
ON public.holiday_calendars FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Admins can manage holiday calendars"
ON public.holiday_calendars FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- Add missing columns to holidays
ALTER TABLE public.holidays ADD COLUMN IF NOT EXISTS is_paid BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.holidays ADD COLUMN IF NOT EXISTS is_half_day BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.holidays ADD COLUMN IF NOT EXISTS half_day_part TEXT DEFAULT 'first_half' CHECK (half_day_part IN ('first_half', 'second_half'));
ALTER TABLE public.holidays ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.holidays ADD COLUMN IF NOT EXISTS updated_by UUID;

-- Drop old FK to work_calendars and add new FK to holiday_calendars
ALTER TABLE public.holidays DROP CONSTRAINT IF EXISTS holidays_calendar_id_fkey;
ALTER TABLE public.holidays ADD CONSTRAINT holidays_calendar_id_fkey
  FOREIGN KEY (calendar_id) REFERENCES public.holiday_calendars(id) ON DELETE SET NULL;

-- Create holiday_audit_log table for version history
CREATE TABLE public.holiday_audit_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  entity_type TEXT NOT NULL, -- 'holiday' or 'holiday_calendar'
  entity_id UUID NOT NULL,
  action TEXT NOT NULL, -- 'create', 'update', 'delete', 'deactivate'
  old_value JSONB,
  new_value JSONB,
  performed_by UUID,
  performed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.holiday_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view holiday audit logs"
ON public.holiday_audit_log FOR SELECT TO authenticated
USING (public.has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Admins can insert holiday audit logs"
ON public.holiday_audit_log FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- Updated_at trigger for holiday_calendars
CREATE TRIGGER update_holiday_calendars_updated_at
  BEFORE UPDATE ON public.holiday_calendars
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Seed a default holiday calendar
INSERT INTO public.holiday_calendars (name, year, locations, status, notes)
VALUES ('India - HQ', 2026, ARRAY['India'], 'active', 'Default holiday calendar for India headquarters');
