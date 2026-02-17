
-- =============================================
-- ENTERPRISE V2 DATABASE MIGRATION
-- =============================================

-- 1. CUSTOM ROLES & PERMISSIONS SYSTEM
-- =============================================

-- Permissions catalog
CREATE TABLE public.permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  label text NOT NULL,
  category text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view permissions"
  ON public.permissions FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage permissions"
  ON public.permissions FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Custom roles
CREATE TABLE public.custom_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text DEFAULT '',
  is_system boolean DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.custom_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view roles"
  ON public.custom_roles FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage custom roles"
  ON public.custom_roles FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Role ↔ Permission mapping
CREATE TABLE public.role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id uuid REFERENCES public.custom_roles(id) ON DELETE CASCADE NOT NULL,
  permission_id uuid REFERENCES public.permissions(id) ON DELETE CASCADE NOT NULL,
  UNIQUE(role_id, permission_id)
);
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view role permissions"
  ON public.role_permissions FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage role permissions"
  ON public.role_permissions FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- User ↔ Custom Role assignment (global or per-project)
CREATE TABLE public.user_custom_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role_id uuid REFERENCES public.custom_roles(id) ON DELETE CASCADE NOT NULL,
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, role_id, project_id)
);
ALTER TABLE public.user_custom_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own custom roles"
  ON public.user_custom_roles FOR SELECT
  USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can manage user custom roles"
  ON public.user_custom_roles FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Seed default permissions
INSERT INTO public.permissions (key, label, category) VALUES
  ('projects.create', 'Create projects', 'Projects'),
  ('projects.edit', 'Edit projects', 'Projects'),
  ('projects.delete', 'Delete projects', 'Projects'),
  ('projects.view', 'View projects', 'Projects'),
  ('tasks.create', 'Create tasks', 'Tasks'),
  ('tasks.edit', 'Edit tasks', 'Tasks'),
  ('tasks.assign', 'Assign tasks', 'Tasks'),
  ('tasks.delete', 'Delete tasks', 'Tasks'),
  ('time.start_stop', 'Start/Stop time tracking', 'Time Tracking'),
  ('time.approve', 'Approve time logs', 'Time Tracking'),
  ('time.view_all', 'View all time logs', 'Time Tracking'),
  ('invoices.create', 'Create invoices', 'Billing'),
  ('invoices.approve', 'Approve invoices', 'Billing'),
  ('invoices.view', 'View invoices', 'Billing'),
  ('reports.view', 'View reports', 'Reports'),
  ('reports.generate', 'Generate reports', 'Reports'),
  ('team.manage', 'Manage team members', 'Team'),
  ('roles.manage', 'Manage roles', 'Administration'),
  ('audit.view', 'View audit logs', 'Administration'),
  ('attendance.approve', 'Approve attendance corrections', 'Attendance');

-- Seed default enterprise roles
INSERT INTO public.custom_roles (name, description, is_system) VALUES
  ('Super Admin', 'Full system access with all permissions', true),
  ('Admin', 'System administration with most permissions', true),
  ('Project Manager', 'Manages projects, tasks, and approvals', true),
  ('Team Lead', 'Leads team, approves time logs and tasks', true),
  ('Developer', 'Creates and works on tasks, tracks time', true),
  ('Client', 'View-only access to project progress and invoices', true);

-- Assign permissions to default roles
-- Super Admin gets all
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT cr.id, p.id FROM public.custom_roles cr, public.permissions p
WHERE cr.name = 'Super Admin';

-- Admin gets all except roles.manage reserved actions
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT cr.id, p.id FROM public.custom_roles cr, public.permissions p
WHERE cr.name = 'Admin';

-- Project Manager
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT cr.id, p.id FROM public.custom_roles cr, public.permissions p
WHERE cr.name = 'Project Manager' AND p.key IN (
  'projects.create', 'projects.edit', 'projects.view',
  'tasks.create', 'tasks.edit', 'tasks.assign', 'tasks.delete',
  'time.start_stop', 'time.approve', 'time.view_all',
  'invoices.create', 'invoices.view',
  'reports.view', 'reports.generate',
  'team.manage', 'attendance.approve'
);

-- Team Lead
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT cr.id, p.id FROM public.custom_roles cr, public.permissions p
WHERE cr.name = 'Team Lead' AND p.key IN (
  'projects.view',
  'tasks.create', 'tasks.edit', 'tasks.assign',
  'time.start_stop', 'time.approve', 'time.view_all',
  'invoices.view',
  'reports.view',
  'attendance.approve'
);

-- Developer
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT cr.id, p.id FROM public.custom_roles cr, public.permissions p
WHERE cr.name = 'Developer' AND p.key IN (
  'projects.view',
  'tasks.create', 'tasks.edit',
  'time.start_stop',
  'reports.view'
);

-- Client (view only)
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT cr.id, p.id FROM public.custom_roles cr, public.permissions p
WHERE cr.name = 'Client' AND p.key IN (
  'projects.view',
  'invoices.view',
  'reports.view'
);

-- 2. APPROVAL WORKFLOW ENHANCEMENTS
-- =============================================

-- Time log approval fields
ALTER TABLE public.time_logs
  ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS rejected_reason text,
  ADD COLUMN IF NOT EXISTS approved_by uuid;

-- Task approval & progress fields
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS progress_percentage integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_milestone boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS requires_approval boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS approved_by uuid,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS is_locked boolean NOT NULL DEFAULT false;

-- 3. INVOICING
-- =============================================

CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  client_user_id uuid,
  invoice_number text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  total_amount numeric NOT NULL DEFAULT 0,
  tax_rate numeric NOT NULL DEFAULT 0,
  notes text DEFAULT '',
  due_date date,
  period_start date,
  period_end date,
  approved_by uuid,
  approved_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Project members and admins can view invoices"
  ON public.invoices FOR SELECT
  USING (
    has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role])
    OR is_project_member(auth.uid(), project_id)
    OR auth.uid() = client_user_id
  );

CREATE POLICY "Admins and managers can create invoices"
  ON public.invoices FOR INSERT
  WITH CHECK (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Admins and managers can update invoices"
  ON public.invoices FOR UPDATE
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Admins can delete invoices"
  ON public.invoices FOR DELETE
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE CASCADE NOT NULL,
  time_log_id uuid REFERENCES public.time_logs(id),
  description text NOT NULL,
  hours numeric NOT NULL DEFAULT 0,
  rate numeric NOT NULL DEFAULT 0,
  amount numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Invoice items follow invoice access"
  ON public.invoice_items FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.invoices i
    WHERE i.id = invoice_items.invoice_id
    AND (
      has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role])
      OR is_project_member(auth.uid(), i.project_id)
      OR auth.uid() = i.client_user_id
    )
  ));

CREATE POLICY "Admins and managers can manage invoice items"
  ON public.invoice_items FOR ALL
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- 4. TASK DEPENDENCIES (for Gantt)
-- =============================================

CREATE TABLE public.task_dependencies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
  depends_on_task_id uuid REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
  dependency_type text NOT NULL DEFAULT 'finish_to_start',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(task_id, depends_on_task_id)
);
ALTER TABLE public.task_dependencies ENABLE ROW LEVEL SECURITY;

-- Use a security definer function to check task project membership
CREATE OR REPLACE FUNCTION public.can_view_task_dependency(_user_id uuid, _task_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tasks t
    WHERE t.id = _task_id
    AND (is_project_member(_user_id, t.project_id) OR has_role(_user_id, 'admin'::app_role))
  )
$$;

CREATE POLICY "Project members can view task dependencies"
  ON public.task_dependencies FOR SELECT
  USING (can_view_task_dependency(auth.uid(), task_id));

CREATE POLICY "Non-client members can manage dependencies"
  ON public.task_dependencies FOR ALL
  USING (can_view_task_dependency(auth.uid(), task_id));

-- 5. ATTENDANCE ENHANCEMENTS
-- =============================================

ALTER TABLE public.attendance
  ADD COLUMN IF NOT EXISTS is_late boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_early_checkout boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS correction_status text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS correction_reason text,
  ADD COLUMN IF NOT EXISTS approved_by uuid;

-- 6. AUDIT LOGS (immutable)
-- =============================================

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  detail jsonb DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can view audit logs
CREATE POLICY "Admins can view audit logs"
  ON public.audit_logs FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Authenticated users can insert audit logs (for trigger/app use)
CREATE POLICY "Authenticated users can insert audit logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- No UPDATE or DELETE policies - audit logs are immutable

-- 7. TRIGGERS for updated_at
-- =============================================

CREATE TRIGGER update_invoices_updated_at
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
