
-- Fix overly permissive INSERT on notifications: only authenticated users or service role
DROP POLICY "System can insert notifications" ON public.notifications;
CREATE POLICY "Authenticated can insert notifications"
ON public.notifications FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

-- Fix overly permissive INSERT on budget_predictions
DROP POLICY "System can insert predictions" ON public.budget_predictions;
CREATE POLICY "Admins and managers can insert predictions"
ON public.budget_predictions FOR INSERT
WITH CHECK (has_any_role(auth.uid(), ARRAY['admin'::app_role, 'manager'::app_role]));
