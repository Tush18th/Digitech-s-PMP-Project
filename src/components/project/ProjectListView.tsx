import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowUpDown, Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import type { Task, Member, Project, ProjectStatus } from './types';
import { priorityStyles } from './types';
import ProjectFilters, { type ProjectFilterState, applyFilters } from './ProjectFilters';
import InlineTaskCreator from './InlineTaskCreator';

interface Props {
  project: Project;
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  members: Member[];
  statuses: ProjectStatus[];
  filters: ProjectFilterState;
  onFiltersChange: (f: ProjectFilterState) => void;
}

type SortKey = 'title' | 'status' | 'priority' | 'due_date' | 'estimated_hours';

const priorityOrder: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };

export default function ProjectListView({ project, tasks, setTasks, members, statuses, filters, onFiltersChange }: Props) {
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  const canManage = hasRole('admin') || hasRole('manager');
  const [sortKey, setSortKey] = useState<SortKey>('title');
  const [sortAsc, setSortAsc] = useState(true);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
  };

  const filtered = applyFilters(tasks, filters);

  const sorted = [...filtered].sort((a, b) => {
    let cmp = 0;
    switch (sortKey) {
      case 'title': cmp = a.title.localeCompare(b.title); break;
      case 'status': cmp = a.status.localeCompare(b.status); break;
      case 'priority': cmp = (priorityOrder[a.priority] ?? 2) - (priorityOrder[b.priority] ?? 2); break;
      case 'due_date': cmp = (a.due_date || '').localeCompare(b.due_date || ''); break;
      case 'estimated_hours': cmp = (a.estimated_hours || 0) - (b.estimated_hours || 0); break;
    }
    return sortAsc ? cmp : -cmp;
  });

  const getMemberName = (userId: string | null) => {
    if (!userId) return '—';
    const m = members.find(m => m.user_id === userId);
    return m?.profiles?.full_name || '—';
  };

  const updateInlineStatus = async (taskId: string, status: string) => {
    const { error } = await supabase.from('tasks').update({ status }).eq('id', taskId);
    if (error) { toast.error('Update failed'); return; }
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status } : t));
  };

  const updateInlinePriority = async (taskId: string, priority: string) => {
    const { error } = await supabase.from('tasks').update({ priority }).eq('id', taskId);
    if (error) { toast.error('Update failed'); return; }
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, priority } : t));
  };

  const SortHeader = ({ label, field }: { label: string; field: SortKey }) => (
    <button onClick={() => toggleSort(field)} className="flex items-center gap-1 hover:text-foreground transition-colors">
      {label}
      <ArrowUpDown className="w-3 h-3" />
    </button>
  );

  const statusOptions = statuses.length > 0
    ? statuses.sort((a, b) => a.sort_order - b.sort_order)
    : [{ key: 'todo', label: 'To Do' }, { key: 'in_progress', label: 'In Progress' }, { key: 'review', label: 'Review' }, { key: 'done', label: 'Done' }];

  return (
    <div>
      <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
        <ProjectFilters
          filters={filters}
          onFiltersChange={onFiltersChange}
          members={members}
          statuses={statuses}
          taskCount={sorted.length}
          userId={user?.id}
        />
      </div>

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead><SortHeader label="Task" field="title" /></TableHead>
              <TableHead><SortHeader label="Status" field="status" /></TableHead>
              <TableHead>Assignee</TableHead>
              <TableHead><SortHeader label="Priority" field="priority" /></TableHead>
              <TableHead>Start</TableHead>
              <TableHead><SortHeader label="Due" field="due_date" /></TableHead>
              <TableHead><SortHeader label="Est." field="estimated_hours" /></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No tasks found</TableCell></TableRow>
            ) : sorted.map(task => (
              <TableRow key={task.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate(`/projects/${project.id}/tasks/${task.id}`)}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {task.is_milestone && <span className="text-xs">◆</span>}
                    {task.task_key && <span className="font-mono text-[10px] text-primary/70">{task.task_key}</span>}
                    <span className="font-medium text-sm">{task.title}</span>
                  </div>
                </TableCell>
                <TableCell onClick={e => e.stopPropagation()}>
                  {canManage ? (
                    <Select value={task.status} onValueChange={(v) => updateInlineStatus(task.id, v)}>
                      <SelectTrigger className="h-7 w-[110px] text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {statusOptions.map(s => (
                          <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge variant="outline" className="text-xs capitalize">{task.status.replace('_', ' ')}</Badge>
                  )}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{getMemberName(task.assigned_to)}</TableCell>
                <TableCell onClick={e => e.stopPropagation()}>
                  {canManage ? (
                    <Select value={task.priority} onValueChange={(v) => updateInlinePriority(task.id, v)}>
                      <SelectTrigger className="h-7 w-[90px] text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="critical">Critical</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${priorityStyles[task.priority]}`}>{task.priority}</span>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{task.start_date ? format(new Date(task.start_date), 'MMM d') : '—'}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{task.due_date ? format(new Date(task.due_date), 'MMM d') : '—'}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{task.estimated_hours > 0 ? `${task.estimated_hours}h` : '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Inline task creation */}
      <div className="mt-3 max-w-md">
        <InlineTaskCreator
          projectId={project.id}
          members={members}
          tasks={tasks}
          setTasks={setTasks}
        />
      </div>
    </div>
  );
}
