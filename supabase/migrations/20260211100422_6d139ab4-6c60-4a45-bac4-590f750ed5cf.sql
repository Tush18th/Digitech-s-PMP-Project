
-- Add payment tracking and cancellation fields to invoices
ALTER TABLE public.invoices 
  ADD COLUMN IF NOT EXISTS payment_date date,
  ADD COLUMN IF NOT EXISTS payment_mode text,
  ADD COLUMN IF NOT EXISTS transaction_reference text,
  ADD COLUMN IF NOT EXISTS cancelled_reason text,
  ADD COLUMN IF NOT EXISTS cancelled_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS triggered_by uuid;

-- Add invoice settings to organization (as JSON inside existing ai_settings pattern)
ALTER TABLE public.organization
  ADD COLUMN IF NOT EXISTS invoice_settings jsonb DEFAULT '{
    "number_format": "INV-YYYY-{SEQ}",
    "default_tax_rate": 0,
    "due_date_days": 30,
    "auto_send_email": false,
    "next_sequence": 1
  }'::jsonb;

-- Create auto-invoice generation function
CREATE OR REPLACE FUNCTION public.auto_generate_milestone_invoice()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _org RECORD;
  _inv_settings jsonb;
  _project RECORD;
  _inv_number text;
  _seq int;
  _due_date date;
  _tax_rate numeric;
  _subtotal numeric;
  _tax_amount numeric;
  _total numeric;
  _invoice_id uuid;
BEGIN
  -- Only trigger when approval_status changes to 'approved'
  IF NEW.approval_status = 'approved' 
     AND (OLD.approval_status IS DISTINCT FROM 'approved')
     AND NEW.completion_percentage = 100
     AND NEW.amount IS NOT NULL 
     AND NEW.amount > 0 THEN

    -- Check if invoice already exists for this milestone
    IF EXISTS (SELECT 1 FROM public.invoices WHERE milestone_id = NEW.id) THEN
      RETURN NEW;
    END IF;

    -- Get org settings
    SELECT * INTO _org FROM public.organization LIMIT 1;
    _inv_settings := COALESCE(_org.invoice_settings, '{"number_format":"INV-YYYY-{SEQ}","default_tax_rate":0,"due_date_days":30,"auto_send_email":false,"next_sequence":1}'::jsonb);
    
    -- Get project info
    SELECT * INTO _project FROM public.projects WHERE id = NEW.project_id;

    -- Generate invoice number
    _seq := COALESCE((_inv_settings->>'next_sequence')::int, 1);
    _inv_number := REPLACE(
      REPLACE(
        COALESCE(_inv_settings->>'number_format', 'INV-YYYY-{SEQ}'),
        'YYYY', EXTRACT(YEAR FROM now())::text
      ),
      '{SEQ}', LPAD(_seq::text, 4, '0')
    );

    -- Update sequence
    UPDATE public.organization SET invoice_settings = jsonb_set(
      COALESCE(invoice_settings, '{}'::jsonb),
      '{next_sequence}',
      to_jsonb(_seq + 1)
    ) WHERE id = _org.id;

    -- Calculate amounts
    _tax_rate := COALESCE((_inv_settings->>'default_tax_rate')::numeric, 0);
    _subtotal := NEW.amount;
    _tax_amount := _subtotal * (_tax_rate / 100);
    _total := _subtotal + _tax_amount;
    _due_date := CURRENT_DATE + COALESCE((_inv_settings->>'due_date_days')::int, 30);

    -- Create invoice
    INSERT INTO public.invoices (
      project_id, invoice_number, total_amount, tax_rate,
      billing_type, milestone_id, status, due_date,
      triggered_by, created_by
    ) VALUES (
      NEW.project_id, _inv_number, ROUND(_total, 2), _tax_rate,
      'milestone', NEW.id, 'generated', _due_date,
      NEW.approved_by, NEW.approved_by
    ) RETURNING id INTO _invoice_id;

    -- Create invoice line item
    INSERT INTO public.invoice_items (invoice_id, description, hours, rate, amount)
    VALUES (_invoice_id, 'Milestone: ' || NEW.name, 0, 0, _subtotal);

    -- Create notification for admin
    INSERT INTO public.notifications (user_id, title, message, type, entity_type, entity_id)
    SELECT ur.user_id, 
      'Invoice Auto-Generated',
      'Invoice ' || _inv_number || ' for milestone "' || NEW.name || '" ($' || _total || ') has been automatically generated.',
      'info', 'invoice', _invoice_id::text
    FROM public.user_roles ur WHERE ur.role = 'admin';

  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger on milestones
CREATE TRIGGER trigger_auto_generate_invoice
  AFTER UPDATE ON public.milestones
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_generate_milestone_invoice();
