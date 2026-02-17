
-- Fix 1: Tighten sow-documents storage bucket policies
DROP POLICY IF EXISTS "Project members can view SOW documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload SOW documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own SOW documents" ON storage.objects;
DROP POLICY IF EXISTS "Project members can access SOW documents" ON storage.objects;
DROP POLICY IF EXISTS "Admins and managers can upload SOW documents" ON storage.objects;
DROP POLICY IF EXISTS "Owner and admins can delete SOW documents" ON storage.objects;

-- SELECT: Only project members or admins
CREATE POLICY "Project members can view SOW documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'sow-documents'
    AND (
      EXISTS (
        SELECT 1 FROM public.sow_attachments sa
        JOIN public.sows s ON s.id = sa.sow_id
        WHERE sa.storage_path = storage.objects.name
        AND (public.is_project_member(auth.uid(), s.project_id) 
             OR public.has_role(auth.uid(), 'admin'::public.app_role))
      )
    )
  );

-- INSERT: Only admins and managers
CREATE POLICY "Admins and managers can upload SOW documents"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'sow-documents'
    AND public.has_any_role(auth.uid(), ARRAY['admin'::public.app_role, 'manager'::public.app_role])
  );

-- DELETE: Only file owner or admins/managers
CREATE POLICY "Owner and admins can delete SOW documents"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'sow-documents'
    AND (
      (storage.objects.owner)::uuid = auth.uid()
      OR public.has_any_role(auth.uid(), ARRAY['admin'::public.app_role, 'manager'::public.app_role])
    )
  );

-- Fix 2: Restore attendance unique constraint
-- First remove any duplicates
DELETE FROM public.attendance a
USING public.attendance b
WHERE a.id > b.id 
  AND a.user_id = b.user_id 
  AND a.date = b.date;

-- Re-add unique constraint
ALTER TABLE public.attendance 
  ADD CONSTRAINT attendance_user_id_date_key UNIQUE (user_id, date);
