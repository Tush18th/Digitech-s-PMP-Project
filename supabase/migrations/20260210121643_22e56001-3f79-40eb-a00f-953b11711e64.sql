
-- Create sow_attachments table
CREATE TABLE public.sow_attachments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sow_id UUID NOT NULL REFERENCES public.sows(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  storage_path TEXT NOT NULL,
  uploaded_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.sow_attachments ENABLE ROW LEVEL SECURITY;

-- Project members can view attachments
CREATE POLICY "Project members can view SOW attachments"
  ON public.sow_attachments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.sows s
      JOIN public.project_members pm ON pm.project_id = s.project_id
      WHERE s.id = sow_attachments.sow_id AND pm.user_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin')
  );

-- Admins and managers can insert attachments
CREATE POLICY "Admins and managers can upload SOW attachments"
  ON public.sow_attachments FOR INSERT
  WITH CHECK (
    auth.uid() = uploaded_by
    AND (
      public.has_any_role(auth.uid(), ARRAY['admin','manager']::app_role[])
      OR EXISTS (
        SELECT 1 FROM public.sows s
        JOIN public.project_members pm ON pm.project_id = s.project_id
        WHERE s.id = sow_attachments.sow_id AND pm.user_id = auth.uid()
          AND pm.project_role IN ('owner','admin','pm')
      )
    )
  );

-- Admins and managers can delete attachments
CREATE POLICY "Admins and managers can delete SOW attachments"
  ON public.sow_attachments FOR DELETE
  USING (
    public.has_any_role(auth.uid(), ARRAY['admin','manager']::app_role[])
    OR uploaded_by = auth.uid()
  );

-- Create storage bucket for SOW documents
INSERT INTO storage.buckets (id, name, public) VALUES ('sow-documents', 'sow-documents', false);

-- Storage policies
CREATE POLICY "Project members can view SOW documents"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'sow-documents' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can upload SOW documents"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'sow-documents' AND auth.uid() IS NOT NULL);

CREATE POLICY "Users can delete their own SOW documents"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'sow-documents' AND auth.uid() IS NOT NULL);
