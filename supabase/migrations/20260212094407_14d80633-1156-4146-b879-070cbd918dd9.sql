
-- Add remaining onboarding fields to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS personal_email text,
  ADD COLUMN IF NOT EXISTS blood_group text,
  ADD COLUMN IF NOT EXISTS designation text,
  ADD COLUMN IF NOT EXISTS employment_type text DEFAULT 'full_time',
  ADD COLUMN IF NOT EXISTS work_location text,
  ADD COLUMN IF NOT EXISTS shift_timing text,
  ADD COLUMN IF NOT EXISTS probation_end_date date,
  ADD COLUMN IF NOT EXISTS uan_number text,
  ADD COLUMN IF NOT EXISTS aadhaar_number text,
  ADD COLUMN IF NOT EXISTS pan_number text,
  ADD COLUMN IF NOT EXISTS bank_name text,
  ADD COLUMN IF NOT EXISTS bank_account_number text,
  ADD COLUMN IF NOT EXISTS bank_ifsc text,
  ADD COLUMN IF NOT EXISTS highest_qualification text,
  ADD COLUMN IF NOT EXISTS skill_set text[],
  ADD COLUMN IF NOT EXISTS experience_years numeric,
  ADD COLUMN IF NOT EXISTS permanent_address text,
  ADD COLUMN IF NOT EXISTS source_of_hire text,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS current_salary numeric,
  ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS deactivated_at timestamptz,
  ADD COLUMN IF NOT EXISTS deactivated_by uuid;

-- Education history table
CREATE TABLE IF NOT EXISTS public.employee_education (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  school_name text NOT NULL,
  degree text,
  field_of_study text,
  completion_date date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.employee_education ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own education" ON public.employee_education FOR SELECT USING (auth.uid() = user_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Users can manage own education" ON public.employee_education FOR ALL USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

-- Work experience table
CREATE TABLE IF NOT EXISTS public.employee_experience (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  occupation text,
  company text NOT NULL,
  summary text,
  start_date date,
  end_date date,
  currently_working boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.employee_experience ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own experience" ON public.employee_experience FOR SELECT USING (auth.uid() = user_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Users can manage own experience" ON public.employee_experience FOR ALL USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

-- Employee documents table
CREATE TABLE IF NOT EXISTS public.employee_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  document_type text NOT NULL,
  file_name text NOT NULL,
  storage_path text NOT NULL,
  uploaded_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.employee_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own documents" ON public.employee_documents FOR SELECT USING (auth.uid() = user_id OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
CREATE POLICY "Admins can manage documents" ON public.employee_documents FOR ALL USING (auth.uid() = uploaded_by OR has_role(auth.uid(), 'admin'::app_role));

-- Storage bucket for employee documents
INSERT INTO storage.buckets (id, name, public) VALUES ('employee-documents', 'employee-documents', false) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users can view own employee docs" ON storage.objects FOR SELECT USING (bucket_id = 'employee-documents' AND (auth.uid()::text = (storage.foldername(name))[1] OR has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Admins can upload employee docs" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'employee-documents' AND (auth.uid()::text = (storage.foldername(name))[1] OR has_role(auth.uid(), 'admin'::app_role)));
CREATE POLICY "Admins can delete employee docs" ON storage.objects FOR DELETE USING (bucket_id = 'employee-documents' AND has_role(auth.uid(), 'admin'::app_role));
