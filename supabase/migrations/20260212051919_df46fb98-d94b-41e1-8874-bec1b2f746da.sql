-- Add project_type column to projects table
ALTER TABLE public.projects 
ADD COLUMN project_type text NOT NULL DEFAULT 'hybrid';

-- Add comment for documentation
COMMENT ON COLUMN public.projects.project_type IS 'Project type: milestone_based, maintenance, hybrid';