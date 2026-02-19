import { useState, useEffect } from 'react';
import { Loader2, Layers } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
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
      // Mock data
      await new Promise(resolve => setTimeout(resolve, 800));

      const mockProjects: Project[] = [
        { id: '1', name: 'Website Redesign', status: 'active', start_date: '2024-01-01', end_date: '2024-06-30' },
        { id: '2', name: 'Mobile App Launch', status: 'active', start_date: '2024-02-15', end_date: '2024-09-30' },
      ];

      const mockTasks: Task[] = [
        { id: '101', title: 'Design Phase', start_date: '2024-01-05', due_date: '2024-02-28', status: 'done', priority: 'high', progress_percentage: 100, is_milestone: false, assigned_to: 'u1', project_id: '1' },
        { id: '102', title: 'Frontend Development', start_date: '2024-03-01', due_date: '2024-05-15', status: 'in_progress', priority: 'high', progress_percentage: 45, is_milestone: false, assigned_to: 'u2', project_id: '1' },
      ];

      const mockDeps: Dependency[] = [
        { id: 'd1', task_id: '102', depends_on_task_id: '101', dependency_type: 'fs' }
      ];

      setProjects(mockProjects);
      setTasks(mockTasks);
      setDeps(mockDeps);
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
