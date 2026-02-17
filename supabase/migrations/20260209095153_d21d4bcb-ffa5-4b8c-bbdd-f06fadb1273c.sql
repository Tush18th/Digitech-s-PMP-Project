
-- Fix overly permissive task_activity INSERT policy
DROP POLICY IF EXISTS "System can insert activity" ON public.task_activity;

CREATE POLICY "Project members can insert activity"
  ON public.task_activity FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_id AND public.is_project_member(auth.uid(), t.project_id)
    )
  );
