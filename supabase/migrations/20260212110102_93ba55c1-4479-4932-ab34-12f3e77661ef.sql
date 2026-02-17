-- Create shift_swap_requests table
CREATE TABLE IF NOT EXISTS public.shift_swap_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  from_employee_id UUID NOT NULL,
  to_employee_id UUID,
  shift_date DATE NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.shift_swap_requests ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own swap requests or all requests if manager/admin
CREATE POLICY "Users can view swap requests"
  ON public.shift_swap_requests
  FOR SELECT
  USING (
    from_employee_id = auth.uid() 
    OR to_employee_id = auth.uid()
    OR has_any_role(auth.uid(), ARRAY['manager'::app_role, 'admin'::app_role])
  );

-- Policy: Users can create their own swap requests
CREATE POLICY "Users can create swap requests"
  ON public.shift_swap_requests
  FOR INSERT
  WITH CHECK (from_employee_id = auth.uid());

-- Policy: Managers/Admins can update swap requests
CREATE POLICY "Managers can update swap requests"
  ON public.shift_swap_requests
  FOR UPDATE
  USING (has_any_role(auth.uid(), ARRAY['manager'::app_role, 'admin'::app_role]));

-- Create trigger for updated_at
CREATE TRIGGER update_shift_swap_requests_updated_at
  BEFORE UPDATE ON public.shift_swap_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();