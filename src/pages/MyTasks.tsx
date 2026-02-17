import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, Clock, Loader2, Filter, X, Timer, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAttendance } from '@/hooks/useAttendance';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { sortMyTasks, isTaskOverdue } from '@/lib/taskAutomation';

interface Task {
  id: string;
  title: string;
  status: string;
  priority: string;
  due_date: string | null;
  estimated_hours: number;
  project_id: string;
  projects: { name: string } | null;
  logged_minutes: number;
}

const priorityStyles: Record<string, string> = {
  critical: 'bg-destructive/10 text-destructive',
  high: 'bg-warning/10 text-warning',
  medium: 'bg-primary/10 text-primary',
  low: 'bg-muted text-muted-foreground',
};

const statusLabels: Record<string, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  review: 'Review',
  done: 'Done',
};

function formatDuration(minutes: number): string {
  if (!minutes) return '—';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function MyTasks() {
  const { user } = useAuth();
  const { activeTimerTaskId } = useAttendance();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterProject, setFilterProject] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterDue, setFilterDue] = useState<string>('all');

  useEffect(() => {
    if (!user) return;
    const fetchTasks = async () => {
      const { data: taskData } = await supabase
        .from('tasks')
        .select('id, title, status, priority, due_date, estimated_hours, project_id, projects(name)')
        .eq('assigned_to', user.id)
        .order('created_at', { ascending: false });

      const taskList = (taskData as unknown as Omit<Task, 'logged_minutes'>[]) || [];

      if (taskList.length > 0) {
        const taskIds = taskList.map(t => t.id);
        const { data: logs } = await supabase
          .from('time_logs')
          .select('task_id, duration_minutes')
          .in('task_id', taskIds)
          .not('end_time', 'is', null);

        const logMap: Record<string, number> = {};
        (logs || []).forEach((l: any) => {
          logMap[l.task_id] = (logMap[l.task_id] || 0) + (l.duration_minutes || 0);
        });

        setTasks(taskList.map(t => ({ ...t, logged_minutes: logMap[t.id] || 0 })));
      } else {
        setTasks([]);
      }
      setLoading(false);
    };
    fetchTasks();
  }, [user]);

  const projects = useMemo(() => {
    const map = new Map<string, string>();
    tasks.forEach(t => { if (t.projects?.name) map.set(t.project_id, t.projects.name); });
    return Array.from(map, ([id, name]) => ({ id, name }));
  }, [tasks]);

  const hasFilters = filterProject !== 'all' || filterStatus !== 'all' || filterPriority !== 'all' || filterDue !== 'all';


  const today = new Date().toISOString().split('T')[0];

  const filtered = useMemo(() => {
    let result = tasks;

    // Hide done tasks unless any filter is actively applied
    const hasActiveFilters = filterProject !== 'all' || filterStatus !== 'all' || filterPriority !== 'all' || filterDue !== 'all';
    if (!hasActiveFilters) {
      result = result.filter(t => t.status !== 'done');
    }

    if (filterProject !== 'all') result = result.filter(t => t.project_id === filterProject);
    if (filterStatus !== 'all') result = result.filter(t => t.status === filterStatus);
    if (filterPriority !== 'all') result = result.filter(t => t.priority === filterPriority);
    if (filterDue !== 'all') {
      const now = new Date();
      const weekEnd = new Date(now.getTime() + 7 * 86400000).toISOString().split('T')[0];
      if (filterDue === 'overdue') result = result.filter(t => isTaskOverdue(t.due_date, t.status));
      else if (filterDue === 'today') result = result.filter(t => t.due_date === today);
      else if (filterDue === 'this_week') result = result.filter(t => t.due_date && t.due_date >= today && t.due_date <= weekEnd);
      else if (filterDue === 'no_date') result = result.filter(t => !t.due_date);
    }

    // Rule 16: Smart sort — Overdue → P0 → Due Today → P1 → Others
    result = sortMyTasks(result, activeTimerTaskId) as typeof result;

    return result;
  }, [tasks, filterProject, filterStatus, filterPriority, filterDue, activeTimerTaskId, today]);

  const clearFilters = () => { setFilterProject('all'); setFilterStatus('all'); setFilterPriority('all'); setFilterDue('all'); };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-heading font-bold text-foreground">My Tasks</h1>
        <p className="text-muted-foreground text-sm mt-1">{filtered.length} of {tasks.length} tasks assigned to you</p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <Select value={filterProject} onValueChange={setFilterProject}>
          <SelectTrigger className="h-8 w-[150px] text-xs"><SelectValue placeholder="Project" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Projects</SelectItem>
            {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="h-8 w-[130px] text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {Object.entries(statusLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="h-8 w-[120px] text-xs"><SelectValue placeholder="Priority" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterDue} onValueChange={setFilterDue}>
          <SelectTrigger className="h-8 w-[120px] text-xs"><SelectValue placeholder="Due Date" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any Date</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="this_week">This Week</SelectItem>
            <SelectItem value="no_date">No Date</SelectItem>
          </SelectContent>
        </Select>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="h-8 text-xs gap-1">
            <X className="w-3 h-3" /> Clear
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <CheckSquare className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <h3 className="text-lg font-heading font-semibold text-foreground mb-1">
            {tasks.length === 0 ? 'No tasks assigned' : 'No matching tasks'}
          </h3>
          <p className="text-sm text-muted-foreground">
            {tasks.length === 0 ? "You don't have any tasks assigned to you yet" : 'Try adjusting your filters'}
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card">
          {/* Header */}
          <div className="grid grid-cols-[1fr_140px_90px_90px_80px_80px] gap-2 px-4 py-2 border-b border-border text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            <span>Task</span>
            <span>Project</span>
            <span>Status</span>
            <span>Priority</span>
            <span>Due</span>
            <span>Logged</span>
          </div>
          <div className="divide-y divide-border">
              {filtered.map(task => {
                const isRunning = task.id === activeTimerTaskId;
                const isToday = task.due_date === today;
                const isOverdue = isTaskOverdue(task.due_date, task.status);
                return (
                  <Link
                    key={task.id}
                    to={`/projects/${task.project_id}/tasks/${task.id}`}
                    className={`grid grid-cols-[1fr_140px_90px_90px_80px_80px] gap-2 px-4 py-3 hover:bg-muted/30 transition-colors items-center ${isRunning ? 'bg-success/5 border-l-2 border-l-success' : isOverdue ? 'bg-destructive/5 border-l-2 border-l-destructive' : isToday ? 'bg-primary/5' : ''}`}
                  >
                    <span className="text-sm font-medium text-foreground truncate flex items-center gap-1.5">
                      {isRunning && <Timer className="w-3.5 h-3.5 text-success animate-pulse shrink-0" />}
                      {isOverdue && !isRunning && <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0" />}
                      {task.title}
                    </span>
                    <span className="text-xs text-muted-foreground truncate">{task.projects?.name || '—'}</span>
                    <Badge variant="secondary" className="text-[10px] w-fit">{statusLabels[task.status] || task.status}</Badge>
                    <Badge variant="outline" className={`text-[10px] w-fit ${priorityStyles[task.priority]}`}>{task.priority}</Badge>
                    <span className={`text-xs font-medium ${isOverdue ? 'text-destructive' : isToday ? 'text-warning' : 'text-muted-foreground'}`}>
                      {task.due_date ? new Date(task.due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                    </span>
                    <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                      <Clock className="w-3 h-3" /> {formatDuration(task.logged_minutes)}
                    </span>
                  </Link>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}
