-- TEMP: Allow multiple check-ins per day for testing
ALTER TABLE public.attendance DROP CONSTRAINT attendance_user_id_date_key;