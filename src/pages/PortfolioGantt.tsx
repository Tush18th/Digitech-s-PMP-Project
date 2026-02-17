import { useState, useEffect } from 'react';
import { Loader2, Layers } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import GanttChart from '@/components/GanttChart';

interface Project {
  id: string;
  name: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
}

interface Task {
  id: string;
  title: string;
  start_date: string | null;
  due_date: string | null;
  status: string;
  priority: string;
  progress_percentage: number;
  is_milestone: boolean;
  assigned_to: string | null;
  project_id: string;
}

interface Dependency {
  id: string;
  task_id: string;
  depends_on_task_id: string;
  dependency_type: string;
}

export default function PortfolioGantt() {
  const { hasRole } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [deps, setDeps] = useState<Dependency[]>([]);
  const [loading, setLoading] = useState(true);

  const canView = hasRole('admin') || hasRole('manager');

  useEffect(() => {
    if (!canView) { setLoading(false); return; }
    const fetchAll = async () => {
      const [projRes, tasksRes, depsRes] = await Promise.all([
        supabase.from('projects').select('id, name, status, start_date, end_date').eq('status', 'active'),
        supabase.from('tasks').select('id, title, start_date, due_date, status, priority, progress_percentage, is_milestone, assigned_to, project_id').not('start_date', 'is', null),
        supabase.from('task_dependencies').select('*'),
      ]);
      setProjects((projRes.data as unknown as Project[]) || []);
      setTasks((tasksRes.data as unknown as Task[]) || []);
      setDeps((depsRes.data as unknown as Dependency[]) || []);
      setLoading(false);
    };
    fetchAll();
  }, [canView]);

  if (!canView) {
    return (
      <div className="p-6 text-center">
        <Layers className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
        <h3 className="text-lg font-heading font-semibold text-foreground mb-1">Access Restricted</h3>
        <p className="text-sm text-muted-foreground">Portfolio Gantt is available for Admins and Managers</p>
      </div>
    );
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="p-6 max-w-full mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-heading font-bold text-foreground">Portfolio Timeline</h1>
        <p className="text-muted-foreground text-sm mt-1">{projects.length} active projects · Cross-project capacity view</p>
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-16">
          <Layers className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">No active projects with scheduled tasks</p>
        </div>
      ) : (
        <div className="space-y-6">
          {projects.map(project => {
            const projectTasks = tasks.filter(t => t.project_id === project.id);
            const projectDeps = deps.filter(d => projectTasks.some(t => t.id === d.task_id));
            if (projectTasks.length === 0) return null;
            return (
              <div key={project.id}>
                <h2 className="font-heading font-semibold text-foreground mb-2">{project.name}</h2>
                <GanttChart tasks={projectTasks} dependencies={projectDeps} projectName={project.name} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
