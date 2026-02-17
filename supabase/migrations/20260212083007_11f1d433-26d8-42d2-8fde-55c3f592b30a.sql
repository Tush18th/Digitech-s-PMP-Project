
-- Add task_key column
ALTER TABLE public.tasks ADD COLUMN task_key text;

-- Create a sequence counter per project
CREATE OR REPLACE FUNCTION public.generate_task_key()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _prefix text;
  _next_num int;
BEGIN
  -- Get project code
  SELECT COALESCE(project_code, 'TASK') INTO _prefix
  FROM public.projects WHERE id = NEW.project_id;

  -- Count existing tasks in this project to get next number
  SELECT COALESCE(MAX(
    CASE 
      WHEN task_key ~ ('^' || _prefix || '-[0-9]+$')
      THEN CAST(SUBSTRING(task_key FROM '[0-9]+$') AS int)
      ELSE 0
    END
  ), 0) + 1 INTO _next_num
  FROM public.tasks WHERE project_id = NEW.project_id AND task_key IS NOT NULL;

  NEW.task_key := _prefix || '-' || LPAD(_next_num::text, 3, '0');
  RETURN NEW;
END;
$$;

-- Create trigger
CREATE TRIGGER set_task_key
  BEFORE INSERT ON public.tasks
  FOR EACH ROW
  WHEN (NEW.task_key IS NULL)
  EXECUTE FUNCTION public.generate_task_key();

-- Backfill existing tasks
WITH numbered AS (
  SELECT t.id, t.project_id, 
    COALESCE(p.project_code, 'TASK') AS prefix,
    ROW_NUMBER() OVER (PARTITION BY t.project_id ORDER BY t.created_at) AS rn
  FROM public.tasks t
  JOIN public.projects p ON p.id = t.project_id
  WHERE t.task_key IS NULL
)
UPDATE public.tasks SET task_key = numbered.prefix || '-' || LPAD(numbered.rn::text, 3, '0')
FROM numbered WHERE tasks.id = numbered.id;
