
-- Chat groups table (one per project by default)
CREATE TABLE public.chat_groups (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'General',
  status text NOT NULL DEFAULT 'active',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Chat messages table
CREATE TABLE public.chat_messages (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  chat_group_id uuid NOT NULL REFERENCES public.chat_groups(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  content text,
  message_type text NOT NULL DEFAULT 'text',
  reply_to_id uuid REFERENCES public.chat_messages(id) ON DELETE SET NULL,
  is_edited boolean NOT NULL DEFAULT false,
  is_deleted boolean NOT NULL DEFAULT false,
  edited_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Chat attachments table
CREATE TABLE public.chat_attachments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id uuid NOT NULL REFERENCES public.chat_messages(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_type text NOT NULL,
  file_size bigint NOT NULL DEFAULT 0,
  storage_path text NOT NULL,
  uploaded_by uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.chat_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_attachments ENABLE ROW LEVEL SECURITY;

-- Helper function: check if user is a non-client project member for a chat group
CREATE OR REPLACE FUNCTION public.is_chat_member(_user_id uuid, _chat_group_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.chat_groups cg
    JOIN public.project_members pm ON pm.project_id = cg.project_id
    WHERE cg.id = _chat_group_id
      AND pm.user_id = _user_id
      AND NOT has_role(_user_id, 'client'::app_role)
  )
$$;

-- Chat Groups RLS
CREATE POLICY "Non-client project members can view chat groups"
  ON public.chat_groups FOR SELECT
  USING (
    NOT has_role(auth.uid(), 'client'::app_role)
    AND (is_project_member(auth.uid(), project_id) OR has_role(auth.uid(), 'admin'::app_role))
  );

CREATE POLICY "Admins and managers can create chat groups"
  ON public.chat_groups FOR INSERT
  WITH CHECK (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

CREATE POLICY "Admins and managers can update chat groups"
  ON public.chat_groups FOR UPDATE
  USING (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));

-- Chat Messages RLS
CREATE POLICY "Chat members can view messages"
  ON public.chat_messages FOR SELECT
  USING (is_chat_member(auth.uid(), chat_group_id));

CREATE POLICY "Chat members can send messages"
  ON public.chat_messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND is_chat_member(auth.uid(), chat_group_id)
  );

CREATE POLICY "Users can edit own messages"
  ON public.chat_messages FOR UPDATE
  USING (
    auth.uid() = sender_id
    OR has_any_role(auth.uid(), ARRAY['admin'::app_role])
  );

CREATE POLICY "Users can delete own messages or admins can delete any"
  ON public.chat_messages FOR DELETE
  USING (
    auth.uid() = sender_id
    OR has_any_role(auth.uid(), ARRAY['admin'::app_role])
  );

-- Chat Attachments RLS
CREATE POLICY "Chat members can view attachments"
  ON public.chat_attachments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.chat_messages cm
      WHERE cm.id = chat_attachments.message_id
      AND is_chat_member(auth.uid(), cm.chat_group_id)
    )
  );

CREATE POLICY "Chat members can upload attachments"
  ON public.chat_attachments FOR INSERT
  WITH CHECK (
    auth.uid() = uploaded_by
    AND EXISTS (
      SELECT 1 FROM public.chat_messages cm
      WHERE cm.id = chat_attachments.message_id
      AND is_chat_member(auth.uid(), cm.chat_group_id)
    )
  );

CREATE POLICY "Users can delete own attachments"
  ON public.chat_attachments FOR DELETE
  USING (
    auth.uid() = uploaded_by
    OR has_role(auth.uid(), 'admin'::app_role)
  );

-- Enable realtime for chat messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;

-- Create storage bucket for chat attachments
INSERT INTO storage.buckets (id, name, public) VALUES ('chat-attachments', 'chat-attachments', false);

-- Storage policies for chat attachments
CREATE POLICY "Authenticated users can upload chat attachments"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'chat-attachments'
    AND auth.uid() IS NOT NULL
    AND NOT has_role(auth.uid(), 'client'::app_role)
  );

CREATE POLICY "Project members can view chat attachments"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'chat-attachments'
    AND auth.uid() IS NOT NULL
    AND NOT has_role(auth.uid(), 'client'::app_role)
  );

CREATE POLICY "Users can delete own chat attachments"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'chat-attachments'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR has_role(auth.uid(), 'admin'::app_role))
  );

-- Create indexes for performance
CREATE INDEX idx_chat_messages_group_id ON public.chat_messages(chat_group_id);
CREATE INDEX idx_chat_messages_created_at ON public.chat_messages(created_at DESC);
CREATE INDEX idx_chat_groups_project_id ON public.chat_groups(project_id);
CREATE INDEX idx_chat_attachments_message_id ON public.chat_attachments(message_id);
