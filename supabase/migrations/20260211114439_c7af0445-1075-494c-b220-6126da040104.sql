-- Fix: Tighten chat-attachments storage SELECT policy to verify project membership
DROP POLICY IF EXISTS "Project members can view chat attachments" ON storage.objects;

CREATE POLICY "Chat members can view chat attachments"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'chat-attachments'
    AND auth.uid() IS NOT NULL
    AND NOT has_role(auth.uid(), 'client'::app_role)
    AND EXISTS (
      SELECT 1 FROM public.chat_attachments ca
      JOIN public.chat_messages cm ON cm.id = ca.message_id
      JOIN public.chat_groups cg ON cg.id = cm.chat_group_id
      JOIN public.project_members pm ON pm.project_id = cg.project_id
      WHERE ca.storage_path = storage.objects.name
      AND pm.user_id = auth.uid()
    )
  );