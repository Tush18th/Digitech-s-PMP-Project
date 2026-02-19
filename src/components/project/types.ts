export interface Project {
  id: string;
  name: string;
  description: string;
  methodology: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
  hourly_rate: number;
  project_code: string | null;
  icon: string | null;
  color: string | null;
  budget: number | null;
  billing_model: string;
  project_type: 'milestone_based' | 'maintenance' | 'hybrid';
}

export interface Task {
  id: string;
  task_key: string | null;
  title: string;
  description: string;
  status: string;
  priority: string;
  assigned_to: string | null;
  start_date: string | null;
  due_date: string | null;
  estimated_hours: number;
  is_billable: boolean;
  created_at: string;
  progress_percentage: number;
  is_milestone: boolean;
  requires_approval: boolean;
  approval_status: string;
  is_locked: boolean;
  sort_order: number | null;
  milestone_id: string | null;
}

export const PROJECT_TYPE_LABELS: Record<string, string> = {
  milestone_based: 'Milestone-Based',
  maintenance: 'Maintenance / Continuous',
  hybrid: 'Hybrid',
};

export interface Member {
  id: string;
  user_id: string;
  project_role: string;
  hourly_rate: number | null;
  profiles: { full_name: string; email: string } | null;
}

export interface Dependency {
  id: string;
  task_id: string;
  depends_on_task_id: string;
  dependency_type: string;
}

export interface ProjectStatus {
  id: string;
  project_id: string;
  key: string;
  label: string;
  color: string;
  sort_order: number;
  wip_limit: number;
}

export interface ProjectRisk {
  id: string;
  project_id: string;
  title: string;
  description: string;
  impact: string;
  probability: string;
  mitigation_plan: string;
  owner_id: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export const DEFAULT_STATUSES = [
  { key: 'todo', label: 'To Do', color: '#3B82F6' },
  { key: 'in_progress', label: 'In Progress', color: '#F59E0B' },
  { key: 'review', label: 'Review', color: '#8B5CF6' },
  { key: 'done', label: 'Done', color: '#22C55E' },
];

export const priorityStyles: Record<string, string> = {
  critical: 'bg-destructive/10 text-destructive border-destructive/20',
  high: 'bg-warning/10 text-warning border-warning/20',
  medium: 'bg-primary/10 text-primary border-primary/20',
  low: 'bg-muted text-muted-foreground border-border',
};
