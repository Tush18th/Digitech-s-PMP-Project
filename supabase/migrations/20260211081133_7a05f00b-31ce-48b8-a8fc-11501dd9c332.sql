
-- =============================================
-- FIX 1: Storage bucket policies (sow-documents)
-- =============================================

-- Drop overly permissive policies
DROP POLICY IF EXISTS "Project members can view SOW documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload SOW documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own SOW documents" ON storage.objects;

-- Proper project-scoped SELECT policy
CREATE POLICY "Project members can view SOW documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'sow-documents' 
    AND auth.uid() IS NOT NULL
    AND (
      has_role(auth.uid(), 'admin'::app_role)
      OR EXISTS (
        SELECT 1 FROM public.sow_attachments sa
        JOIN public.sows s ON s.id = sa.sow_id
        WHERE sa.storage_path = storage.objects.name
        AND is_project_member(auth.uid(), s.project_id)
      )
    )
  );

-- INSERT policy: allow authenticated uploads (authorization enforced via sow_attachments RLS)
CREATE POLICY "Authenticated users can upload SOW documents"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'sow-documents'
    AND auth.uid() IS NOT NULL
  );

-- Fixed DELETE policy: only file owner or admin/manager
CREATE POLICY "Users can delete own SOW documents"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'sow-documents'
    AND (
      (owner)::uuid = auth.uid()
      OR has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role])
    )
  );

-- =============================================
-- FIX 2: Overpermissive INSERT policies
-- =============================================

-- Fix notifications: restrict to authenticated users who are admin/manager, 
-- or allow self-notifications (for system use via edge functions with service role)
DROP POLICY IF EXISTS "System can insert notifications" ON public.notifications;
DROP POLICY IF EXISTS "Authenticated can insert notifications" ON public.notifications;

CREATE POLICY "Authenticated can insert notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND (
      has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role])
      OR auth.uid() = user_id
    )
  );

-- Fix budget predictions: restrict to admin/manager
DROP POLICY IF EXISTS "System can insert predictions" ON public.budget_predictions;
DROP POLICY IF EXISTS "Admins and managers can insert predictions" ON public.budget_predictions;

CREATE POLICY "Admins and managers can insert predictions"
  ON public.budget_predictions FOR INSERT
  WITH CHECK (
    has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role])
  );
