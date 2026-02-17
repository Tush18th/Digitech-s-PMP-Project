
-- Tighten the shift_audit_log INSERT policy to require performed_by = auth.uid()
DROP POLICY IF EXISTS "Authenticated insert shift audit" ON public.shift_audit_log;
CREATE POLICY "Users insert own shift audit entries"
  ON public.shift_audit_log FOR INSERT
  TO authenticated
  WITH CHECK (performed_by = auth.uid());
