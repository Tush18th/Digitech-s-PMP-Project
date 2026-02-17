import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Clock, GripVertical, Play, Square, Timer, AlertTriangle, Milestone as MilestoneIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { validateTimeLogBeforeStatusChange, getStatusWeight, recalculateMilestoneProgress, isTaskOverdue } from '@/lib/taskAutomation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import { toast } from 'sonner';
import StopTimerModal, { type StopReason } from '@/components/StopTimerModal';
import type { Project, Task, Member, ProjectStatus } from './types';
import { priorityStyles as pStyles, DEFAULT_STATUSES as defaultStatuses } from './types';
import BoardColumnHeader from './BoardColumnHeader';
import InlineTaskCreator from './InlineTaskCreator';
import ProjectFilters, { type ProjectFilterState, applyFilters } from './ProjectFilters';

interface Props {
  project: Project;
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  members: Member[];
  statuses: ProjectStatus[];
  setStatuses?: React.Dispatch<React.SetStateAction<ProjectStatus[]>>;
  activeTimerTaskId: string | null;
  activeTimerLogId: string | null;
  timerStartTime: Date | null;
  timerElapsed: number;
  timerDisplay: string;
  onStartTimer: (taskId: string) => void;
  onStopTimerClick: () => void;
  stopModalOpen: boolean;
  setStopModalOpen: (v: boolean) => void;
  onStopTimerConfirm: (reason: StopReason, comment: string, isBillable: boolean) => void;
  stoppingTimer: boolean;
  filters: ProjectFilterState;
  onFiltersChange: (f: ProjectFilterState) => void;
}

const STATUS_COLORS = ['#3B82F6', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#F97316'];

export default function ProjectBoard({
  project, tasks, setTasks, members, statuses, setStatuses,
  activeTimerTaskId, activeTimerLogId, timerStartTime, timerElapsed, timerDisplay,
  onStartTimer, onStopTimerClick, stopModalOpen, setStopModalOpen, onStopTimerConfirm, stoppingTimer,
  filters, onFiltersChange,
}: Props) {
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  const canManage = hasRole('admin') || hasRole('manager');

  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [depDialogOpen, setDepDialogOpen] = useState(false);

  // Add status inline
  const [addStatusActive, setAddStatusActive] = useState(false);
  const [newStatusName, setNewStatusName] = useState('');
  const [addingStatus, setAddingStatus] = useState(false);

  // Task form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState('medium');
  const [taskAssignee, setTaskAssignee] = useState<string>('');
  const [taskStartDate, setTaskStartDate] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskEstHours, setTaskEstHours] = useState('');
  const [taskIsMilestone, setTaskIsMilestone] = useState(false);
  const [taskRequiresApproval, setTaskRequiresApproval] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Dep form
  const [depTaskId, setDepTaskId] = useState('');
  const [depDependsOn, setDepDependsOn] = useState('');

  // Milestone mapping
  const [milestones, setMilestones] = useState<{ id: string; name: string }[]>([]);
  const [taskMilestoneId, setTaskMilestoneId] = useState('');
  const showMilestoneDropdown = (project as any).project_type !== 'maintenance';

  useEffect(() => {
    if (!showMilestoneDropdown) return;
    supabase.from('milestones').select('id, name').eq('project_id', project.id).order('sort_order')
      .then(({ data }) => setMilestones(data || []));
  }, [project.id, showMilestoneDropdown]);

  // Resolve columns
  const columns = statuses.length > 0
    ? statuses.sort((a, b) => a.sort_order - b.sort_order).map(s => ({ key: s.key, label: s.label, color: s.color, wipLimit: s.wip_limit, statusObj: s }))
    : defaultStatuses.map(s => ({ ...s, wipLimit: 0, statusObj: null as ProjectStatus | null }));

  // Apply unified filters
  const filteredTasks = applyFilters(tasks, filters);

  const updateTaskStatus = async (taskId: string, newStatus: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (task?.is_locked) { toast.error('This task is locked'); return; }
    
    // Rule A1: Validate time logged before review/done
    const allowed = await validateTimeLogBeforeStatusChange(taskId, newStatus);
    if (!allowed) return;
    
    const updates: any = { status: newStatus, progress_percentage: getStatusWeight(newStatus) };
    if (newStatus === 'done' && task?.requires_approval) {
      updates.approval_status = 'pending';
    }
    const { error } = await supabase.from('tasks').update(updates).eq('id', taskId);
    if (error) { toast.error('Failed to update task'); return; }
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...updates } : t));
    if (user) {
      await supabase.from('task_activity').insert({
        task_id: taskId, user_id: user.id, action: 'status_change',
        detail: `Status changed to ${newStatus}`,
      });
    }
    // Rule B8/B9: Recalculate milestone progress
    await recalculateMilestoneProgress(project.id);
  };

  const updateProgress = async (taskId: string, value: number) => {
    await supabase.from('tasks').update({ progress_percentage: value }).eq('id', taskId);
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, progress_percentage: value } : t));
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !project.id) return;
    setSubmitting(true);
    const maxSort = tasks.reduce((max, t) => Math.max(max, t.sort_order || 0), 0);
    const { data, error } = await supabase.from('tasks').insert({
      project_id: project.id, title: taskTitle.trim(), description: taskDesc.trim(),
      priority: taskPriority, assigned_to: taskAssignee || null,
      start_date: taskStartDate || null, due_date: taskDueDate || null,
      estimated_hours: taskEstHours ? parseFloat(taskEstHours) : 0,
      is_milestone: taskIsMilestone, requires_approval: taskRequiresApproval,
      created_by: user?.id, sort_order: maxSort + 1,
      milestone_id: taskMilestoneId || null,
    }).select().single();
    if (error) { toast.error('Failed to create task: ' + error.message); }
    else if (data) {
      setTasks(prev => [...prev, data as unknown as Task]);
      toast.success('Task created!');
      setTaskDialogOpen(false);
      setTaskTitle(''); setTaskDesc(''); setTaskPriority('medium');
      setTaskAssignee(''); setTaskStartDate(''); setTaskDueDate(''); setTaskEstHours('');
      setTaskIsMilestone(false); setTaskRequiresApproval(false); setTaskMilestoneId('');
    }
    setSubmitting(false);
  };

  const addDependency = async () => {
    if (!depTaskId || !depDependsOn || depTaskId === depDependsOn) {
      toast.error('Select two different tasks'); return;
    }
    const { error } = await supabase.from('task_dependencies').insert({
      task_id: depTaskId, depends_on_task_id: depDependsOn,
    }).select().single();
    if (error) { toast.error(error.message); return; }
    setDepDialogOpen(false);
    toast.success('Dependency added');
  };

  const handleAddStatusInline = async () => {
    if (!newStatusName.trim() || !project.id) return;
    setAddingStatus(true);
    const key = newStatusName.trim().toLowerCase().replace(/\s+/g, '_');
    const maxOrder = statuses.reduce((m, s) => Math.max(m, s.sort_order), 0);
    const color = STATUS_COLORS[statuses.length % STATUS_COLORS.length];
    const { data, error } = await supabase.from('project_statuses').insert({
      project_id: project.id, key, label: newStatusName.trim(), color, sort_order: maxOrder + 1,
    }).select().single();
    if (error) { toast.error(error.message); }
    else if (data && setStatuses) {
      setStatuses(prev => [...prev, data as unknown as ProjectStatus]);
      toast.success(`"${newStatusName.trim()}" column added`);
    }
    setNewStatusName('');
    setAddStatusActive(false);
    setAddingStatus(false);
  };

  const handleStatusUpdated = (updated: ProjectStatus) => {
    if (setStatuses) setStatuses(prev => prev.map(s => s.id === updated.id ? updated : s));
  };
  const handleStatusDeleted = (id: string) => {
    if (setStatuses) setStatuses(prev => prev.filter(s => s.id !== id));
  };

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId); e.dataTransfer.effectAllowed = 'move';
  };
  const handleDragOver = (e: React.DragEvent, colKey: string) => {
    e.preventDefault(); setDragOverColumn(colKey);
  };
  const handleDrop = async (e: React.DragEvent, colKey: string) => {
    e.preventDefault(); setDragOverColumn(null);
    if (!draggedTaskId) return;
    const task = tasks.find(t => t.id === draggedTaskId);
    if (!task || task.status === colKey) { setDraggedTaskId(null); return; }
    await updateTaskStatus(draggedTaskId, colKey);
    setDraggedTaskId(null);
  };

  const activeTaskTitle = tasks.find(t => t.id === activeTimerTaskId)?.title || '';

  return (
    <div>
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
        <ProjectFilters
          filters={filters}
          onFiltersChange={onFiltersChange}
          members={members}
          statuses={statuses}
          taskCount={filteredTasks.length}
          userId={user?.id}
        />
        <div className="flex gap-2">
          {canManage && (
            <>
              <Dialog open={depDialogOpen} onOpenChange={setDepDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1.5 text-xs">Add Dependency</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Add Task Dependency</DialogTitle></DialogHeader>
                  <div className="space-y-4 mt-2">
                    <div className="space-y-1.5">
                      <Label>Task (depends on)</Label>
                      <Select value={depTaskId} onValueChange={setDepTaskId}>
                        <SelectTrigger><SelectValue placeholder="Select task" /></SelectTrigger>
                        <SelectContent>{tasks.map(t => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Depends on</Label>
                      <Select value={depDependsOn} onValueChange={setDepDependsOn}>
                        <SelectTrigger><SelectValue placeholder="Must finish first" /></SelectTrigger>
                        <SelectContent>{tasks.map(t => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <Button onClick={addDependency} className="w-full">Add</Button>
                  </div>
                </DialogContent>
              </Dialog>
              <Dialog open={taskDialogOpen} onOpenChange={setTaskDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-1.5"><Plus className="w-3.5 h-3.5" /> Add Task</Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[500px]">
                  <DialogHeader><DialogTitle>Create Task</DialogTitle></DialogHeader>
                  <form onSubmit={handleCreateTask} className="space-y-4 mt-2">
                    <div className="space-y-1.5">
                      <Label>Title *</Label>
                      <Input value={taskTitle} onChange={e => setTaskTitle(e.target.value)} placeholder="Task title" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Description</Label>
                      <Textarea value={taskDesc} onChange={e => setTaskDesc(e.target.value)} placeholder="Details..." rows={3} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label>Priority</Label>
                        <Select value={taskPriority} onValueChange={setTaskPriority}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="critical">Critical</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="low">Low</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Assignee</Label>
                        <Select value={taskAssignee} onValueChange={setTaskAssignee}>
                          <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                          <SelectContent>
                            {members.map(m => (
                              <SelectItem key={m.user_id} value={m.user_id}>
                                {m.profiles?.full_name || m.profiles?.email || 'Unknown'}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-1.5">
                        <Label>Start Date</Label>
                        <Input type="date" value={taskStartDate} onChange={e => setTaskStartDate(e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Due Date</Label>
                        <Input type="date" value={taskDueDate} onChange={e => setTaskDueDate(e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Est. Hours</Label>
                        <Input type="number" step="0.5" value={taskEstHours} onChange={e => setTaskEstHours(e.target.value)} placeholder="0" />
                      </div>
                    </div>
                    {/* Milestone mapping */}
                    {showMilestoneDropdown && milestones.length > 0 && (
                      <div className="space-y-1.5">
                        <Label>Milestone {(project as any).project_type === 'milestone_based' ? '' : '(Optional)'}</Label>
                        <Select value={taskMilestoneId} onValueChange={setTaskMilestoneId}>
                          <SelectTrigger><SelectValue placeholder="No milestone" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">No milestone (General Task)</SelectItem>
                            {milestones.map(m => (
                              <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    <div className="flex gap-6">
                      <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <Checkbox checked={taskIsMilestone} onCheckedChange={(v) => setTaskIsMilestone(v === true)} />
                        Milestone
                      </label>
                      <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <Checkbox checked={taskRequiresApproval} onCheckedChange={(v) => setTaskRequiresApproval(v === true)} />
                        Requires Approval
                      </label>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <Button type="button" variant="outline" onClick={() => setTaskDialogOpen(false)}>Cancel</Button>
                      <Button type="submit" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      </div>

      {/* Kanban */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {columns.map(col => {
          const colTasks = filteredTasks.filter(t => t.status === col.key).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
          const isDragOver = dragOverColumn === col.key;
          return (
            <div
              key={col.key}
              className={`rounded-lg border p-3 transition-colors min-w-[280px] flex-1 group ${isDragOver ? 'bg-primary/5 border-primary/30' : 'bg-muted/40 border-border'}`}
              onDragOver={(e) => handleDragOver(e, col.key)}
              onDragLeave={() => setDragOverColumn(null)}
              onDrop={(e) => handleDrop(e, col.key)}
            >
              <BoardColumnHeader
                status={col.statusObj}
                statusKey={col.key}
                label={col.label}
                color={col.color}
                wipLimit={col.wipLimit}
                taskCount={colTasks.length}
                canManage={canManage}
                onStatusUpdated={handleStatusUpdated}
                onStatusDeleted={handleStatusDeleted}
              />
              <div className="space-y-2 min-h-[80px]">
                {colTasks.map(task => (
                  <div
                    key={task.id}
                    draggable={!task.is_locked}
                    onDragStart={(e) => handleDragStart(e, task.id)}
                    onDragEnd={() => { setDraggedTaskId(null); setDragOverColumn(null); }}
                    onClick={() => navigate(`/projects/${project.id}/tasks/${task.id}`)}
                    className={`p-3 rounded-md bg-card border transition-all cursor-pointer group/card ${
                      task.is_locked ? 'border-success/30 bg-success/5' : 'border-border hover:border-primary/20 hover:shadow-sm'
                    } ${draggedTaskId === task.id ? 'opacity-40' : ''}`}
                  >
                    <div className="flex items-center gap-1.5 mb-1.5">
                      {!task.is_locked && <GripVertical className="w-3 h-3 text-muted-foreground/40 opacity-0 group-hover/card:opacity-100 transition-opacity cursor-grab shrink-0" />}
                      {task.is_milestone && <span className="text-[10px]">◆</span>}
                      {task.task_key && <span className="font-mono text-[10px] text-primary/70 shrink-0">{task.task_key}</span>}
                      <p className="text-sm font-medium text-foreground flex-1 truncate">{task.title}</p>
                      {task.is_locked && <Badge variant="outline" className="text-[9px] bg-success/10 text-success">Locked</Badge>}
                    </div>
                    {task.progress_percentage > 0 && (
                      <div className="w-full h-1.5 rounded-full bg-muted mb-2">
                        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${task.progress_percentage}%` }} />
                      </div>
                    )}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${pStyles[task.priority]}`}>
                        {task.priority}
                      </span>
                      {isTaskOverdue(task.due_date, task.status) && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-destructive/10 text-destructive border border-destructive/20 flex items-center gap-0.5">
                          <AlertTriangle className="w-2.5 h-2.5" /> Overdue
                        </span>
                      )}
                      {task.due_date && !isTaskOverdue(task.due_date, task.status) && task.due_date === new Date().toISOString().split('T')[0] && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-warning/10 text-warning border border-warning/20">
                          Due Today
                        </span>
                      )}
                      {task.estimated_hours > 0 && (
                        <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                          <Clock className="w-3 h-3" /> {task.estimated_hours}h
                        </span>
                      )}
                      {task.assigned_to && (
                        <span className="text-[10px] text-muted-foreground">
                          {members.find(m => m.user_id === task.assigned_to)?.profiles?.full_name?.split(' ')[0] || ''}
                        </span>
                      )}
                      {task.approval_status === 'pending' && (
                        <Badge variant="outline" className="text-[9px] bg-warning/10 text-warning">Pending</Badge>
                      )}
                      {/* Milestone mapping tag */}
                      {showMilestoneDropdown && (
                        task.milestone_id ? (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                            {milestones.find(m => m.id === task.milestone_id)?.name || 'Milestone'}
                          </span>
                        ) : (project as any).project_type === 'hybrid' && milestones.length > 0 ? (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                            General
                          </span>
                        ) : null
                      )}
                    </div>
                    {/* Timer controls */}
                    <div className="mt-2 flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                      {activeTimerTaskId === task.id ? (
                        <>
                          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-success/10 border border-success/20">
                            <Timer className="w-2.5 h-2.5 text-success animate-pulse" />
                            <span className="text-[10px] font-mono text-success">{timerDisplay}</span>
                          </div>
                          <button onClick={onStopTimerClick} className="text-[9px] px-1.5 py-0.5 rounded bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors">Stop</button>
                        </>
                      ) : (
                        !task.is_locked && !activeTimerTaskId && (
                          <button onClick={() => onStartTimer(task.id)} className="text-[9px] px-1.5 py-0.5 rounded bg-primary/10 text-primary hover:bg-primary/20 transition-colors flex items-center gap-0.5 opacity-0 group-hover/card:opacity-100">
                            <Play className="w-2.5 h-2.5" /> Start
                          </button>
                        )
                      )}
                    </div>
                    {/* Progress slider */}
                    {canManage && !task.is_locked && (
                      <div className="mt-2 flex items-center gap-2" onClick={e => e.stopPropagation()}>
                        <Slider value={[task.progress_percentage]} onValueCommit={(v) => updateProgress(task.id, v[0])} max={100} step={5} className="flex-1" />
                        <span className="text-[10px] text-muted-foreground w-8">{task.progress_percentage}%</span>
                      </div>
                    )}
                  </div>
                ))}
                {/* Inline task creation at bottom of each column */}
                <InlineTaskCreator
                  projectId={project.id}
                  members={members}
                  defaultStatus={col.key}
                  tasks={tasks}
                  setTasks={setTasks}
                  compact
                />
              </div>
            </div>
          );
        })}

        {/* Add Status column */}
        {canManage && (
          <div className="min-w-[200px] flex-shrink-0">
            {addStatusActive ? (
              <div className="rounded-lg border border-dashed border-primary/30 p-3 bg-primary/5 space-y-2">
                <Input
                  value={newStatusName}
                  onChange={e => setNewStatusName(e.target.value)}
                  placeholder="Status name..."
                  className="h-8 text-xs"
                  autoFocus
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleAddStatusInline();
                    if (e.key === 'Escape') { setAddStatusActive(false); setNewStatusName(''); }
                  }}
                />
                <div className="flex gap-2">
                  <Button size="sm" className="h-7 text-xs flex-1" onClick={handleAddStatusInline} disabled={!newStatusName.trim() || addingStatus}>
                    Add
                  </Button>
                  <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => { setAddStatusActive(false); setNewStatusName(''); }}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setAddStatusActive(true)}
                className="w-full rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground hover:border-primary/30 hover:text-foreground hover:bg-muted/30 transition-colors"
              >
                <Plus className="w-4 h-4 mx-auto mb-1" />
                Add Status
              </button>
            )}
          </div>
        )}
      </div>

      <StopTimerModal
        open={stopModalOpen}
        onOpenChange={setStopModalOpen}
        taskTitle={activeTaskTitle}
        startTime={timerStartTime}
        onConfirm={onStopTimerConfirm}
        isSubmitting={stoppingTimer}
      />
    </div>
  );
}
