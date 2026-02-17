
-- Add stop_reason and stop_comment to time_logs for timer stop tracking
ALTER TABLE public.time_logs ADD COLUMN IF NOT EXISTS stop_reason text;
ALTER TABLE public.time_logs ADD COLUMN IF NOT EXISTS stop_comment text;
