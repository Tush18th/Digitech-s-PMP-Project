
-- Add lag_days to task_dependencies for Workfront-like lag support
ALTER TABLE public.task_dependencies ADD COLUMN IF NOT EXISTS lag_days numeric DEFAULT 0;

-- Update dependency_type default to match FS/SS/FF/SF convention
-- Existing 'finish_to_start' stays valid; we support all four types
COMMENT ON COLUMN public.task_dependencies.dependency_type IS 'Dependency type: finish_to_start (FS), start_to_start (SS), finish_to_finish (FF), start_to_finish (SF)';

-- Add enforce_predecessors flag to projects
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS enforce_predecessors boolean DEFAULT false;

-- Add is_billable to time_logs for per-entry billable override
ALTER TABLE public.time_logs ADD COLUMN IF NOT EXISTS is_billable boolean DEFAULT true;
