import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Play, Square, Timer, Loader2, MoreHorizontal, Clock, User, CalendarDays, Tag, Paperclip, Upload, Edit2, Check, X, Save, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAttendance } from '@/hooks/useAttendance';
import { validateTimeLogBeforeStatusChange, autoStartTaskOnTimerStart, isTaskOverdue, sendAssignmentNotification, getStatusWeight } from '@/lib/taskAutomation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import StopTimerModal, { type StopReason } from '@/components/StopTimerModal';
import DependenciesCard, { type TaskDep, type TaskRef } from '@/components/DependenciesCard';
import WorklogTable, { type WorklogEntry } from '@/components/WorklogTable';
import ActivityFeed, { type FeedItem } from '@/components/ActivityFeed';
import AICommentEnhancer from '@/components/AICommentEnhancer';
import { MessageSquare, Send } from 'lucide-react';

interface TaskData {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  assigned_to: string | null;
  start_date: string | null;
  due_date: string | null;
  estimated_hours: number;
  progress_percentage: number;
  is_milestone: boolean;
  is_locked: boolean;
  is_billable: boolean;
  requires_approval: boolean;
  approval_status: string;
  project_id: string;
  sort_order: number | null;
  created_at: string;
}

interface Comment {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
}

interface Activity {
  id: string;
  action: string;
  detail: string | null;
  created_at: string;
  user_id: string | null;
}

interface TimeLogRaw {
  id: string;
  start_time: string;
  end_time: string | null;
  duration_minutes: number;
  stop_reason: string | null;
  stop_comment: string | null;
  notes: string | null;
  approval_status: string;
  user_id: string;
  is_manual: boolean;
  is_billable: boolean;
}

interface Member {
  user_id: string;
  project_role: string;
  profiles: { full_name: string; email: string } | null;
}

interface ProjectInfo {
  name: string;
  enforce_predecessors: boolean;
  hourly_rate: number;
}

const STATUS_OPTIONS = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'review', label: 'Review' },
  { value: 'done', label: 'Done' },
];

const priorityStyles: Record<string, string> = {
  critical: 'bg-destructive/10 text-destructive border-destructive/20',
  high: 'bg-warning/10 text-warning border-warning/20',
  medium: 'bg-primary/10 text-primary border-primary/20',
  low: 'bg-muted text-muted-foreground border-border',
};

const statusLabels: Record<string, string> = {
  todo: 'To Do', in_progress: 'In Progress', review: 'Review', done: 'Done',
};

const stopReasonLabels: Record<string, string> = {
  break: 'Break', meeting: 'Meeting', blocked: 'Blocked',
  switched_task: 'Switched Task', end_of_day: 'End of Day',
  personal: 'Personal', other: 'Other',
};

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function TaskDetail() {
  const { projectId, taskId } = useParams<{ projectId: string; taskId: string }>();
  const { user, hasRole } = useAuth();
  const { activeTimerTaskId, activeTimerLogId: globalActiveLogId, setActiveTimer, clearActiveTimer } = useAttendance();

  const [task, setTask] = useState<TaskData | null>(null);
  const [project, setProject] = useState<ProjectInfo | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [allTasks, setAllTasks] = useState<TaskRef[]>([]);
  const [dependencies, setDependencies] = useState<TaskDep[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [worklogs, setWorklogs] = useState<TimeLogRaw[]>([]);
  const [activityLog, setActivityLog] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  // Description editing
  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState('');

  // Click-to-edit field tracking
  const [editingField, setEditingField] = useState<string | null>(null);

  // Comment
  const [newComment, setNewComment] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  // Timer
  const [activeTimerLogId, setActiveTimerLogId] = useState<string | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerStartTime, setTimerStartTime] = useState<Date | null>(null);
  const [timerElapsed, setTimerElapsed] = useState(0);
  const [stopModalOpen, setStopModalOpen] = useState(false);
  const [stoppingTimer, setStoppingTimer] = useState(false);

  const canManage = hasRole('admin') || hasRole('manager');

  const fetchAll = useCallback(async () => {
    if (!projectId || !taskId) return;
    const [taskRes, projRes, membersRes, allTasksRes, depsRes, commentsRes, worklogsRes, activityRes] = await Promise.all([
      supabase.from('tasks').select('*').eq('id', taskId).maybeSingle(),
      supabase.from('projects').select('name, enforce_predecessors, hourly_rate').eq('id', projectId).maybeSingle(),
      supabase.from('project_members').select('user_id, project_role, profiles(full_name, email)').eq('project_id', projectId),
      supabase.from('tasks').select('id, title, status').eq('project_id', projectId),
      supabase.from('task_dependencies').select('*'),
      supabase.from('task_comments').select('id, content, created_at, user_id').eq('task_id', taskId).order('created_at'),
      supabase.from('time_logs').select('id, start_time, end_time, duration_minutes, stop_reason, stop_comment, notes, approval_status, user_id, is_manual, is_billable').eq('task_id', taskId).order('start_time', { ascending: false }),
      supabase.from('task_activity').select('id, action, detail, created_at, user_id').eq('task_id', taskId).order('created_at', { ascending: false }).limit(100),
    ]);

    if (taskRes.data) setTask(taskRes.data as unknown as TaskData);
    if (projRes.data) setProject(projRes.data as unknown as ProjectInfo);
    if (membersRes.data) setMembers(membersRes.data as unknown as Member[]);
    if (allTasksRes.data) setAllTasks(allTasksRes.data as unknown as TaskRef[]);
    if (commentsRes.data) setComments(commentsRes.data as unknown as Comment[]);
    if (worklogsRes.data) setWorklogs(worklogsRes.data as unknown as TimeLogRaw[]);
    if (activityRes.data) setActivityLog(activityRes.data as unknown as Activity[]);

    // Filter dependencies for this project's tasks
    if (depsRes.data && allTasksRes.data) {
      const taskIds = new Set((allTasksRes.data as any[]).map(t => t.id));
      setDependencies((depsRes.data as unknown as TaskDep[]).filter(d => taskIds.has(d.task_id) || taskIds.has(d.depends_on_task_id)));
    }

    // Check running timer
    if (worklogsRes.data && user) {
      const running = (worklogsRes.data as any[]).find((w: any) => !w.end_time && w.user_id === user.id);
      if (running) {
        setActiveTimerLogId(running.id);
        setTimerRunning(true);
        setTimerStartTime(new Date(running.start_time));
      } else {
        setActiveTimerLogId(null);
        setTimerRunning(false);
        setTimerStartTime(null);
      }
    }
    setLoading(false);
  }, [projectId, taskId, user]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Timer tick
  useEffect(() => {
    if (!timerRunning || !timerStartTime) { setTimerElapsed(0); return; }
    const interval = setInterval(() => setTimerElapsed(Math.floor((Date.now() - timerStartTime.getTime()) / 1000)), 1000);
    return () => clearInterval(interval);
  }, [timerRunning, timerStartTime]);

  const getMemberName = (userId: string | null) =>
    userId ? members.find(m => m.user_id === userId)?.profiles?.full_name || 'Unknown' : 'Unassigned';

  // Check if another task has a running timer
  const hasOtherRunningTimer = activeTimerTaskId !== null && activeTimerTaskId !== taskId;

  // Timer handlers
  const handleStartTimer = async () => {
    if (!taskId || !user) return;
    if (hasOtherRunningTimer) {
      toast.error('Another timer is already running. Stop it first before starting a new one.');
      return;
    }
    const { data, error } = await supabase.from('time_logs').insert({
      task_id: taskId, user_id: user.id, start_time: new Date().toISOString(),
    }).select().single();
    if (error) { toast.error('Failed to start timer'); return; }
    setActiveTimerLogId(data.id);
    setTimerRunning(true);
    setTimerStartTime(new Date(data.start_time));
    setActiveTimer(taskId, data.id);
    toast.success('Timer started');
    await supabase.from('task_activity').insert({ task_id: taskId, user_id: user.id, action: 'timer_started', detail: 'Started timer' });
    
    // Rule A4: Auto-start task if status is todo
    if (task && (task.status === 'todo' || task.status === 'open')) {
      const newStatus = await autoStartTaskOnTimerStart(taskId, task.status, user.id);
      setTask(prev => prev ? { ...prev, status: newStatus, progress_percentage: getStatusWeight(newStatus) } : null);
    }
  };

  const handleStopTimerConfirm = async (reason: StopReason, comment: string, isBillable: boolean, markAsDone?: boolean) => {
    if (!activeTimerLogId || !timerStartTime || !user || !taskId) return;
    setStoppingTimer(true);
    const endTime = new Date();
    const durationMinutes = Math.round((endTime.getTime() - timerStartTime.getTime()) / 60000);
    const { error } = await supabase.from('time_logs').update({
      end_time: endTime.toISOString(), duration_minutes: durationMinutes,
      stop_reason: reason, stop_comment: comment || null, is_billable: isBillable,
    }).eq('id', activeTimerLogId);
    if (error) { toast.error('Failed to stop timer'); setStoppingTimer(false); return; }
    await supabase.from('task_activity').insert({
      task_id: taskId, user_id: user.id, action: 'timer_stopped',
      detail: `Stopped timer (${stopReasonLabels[reason] || reason}) — ${formatDuration(durationMinutes)}`,
    });

    // Mark as done if requested
    if (markAsDone && task) {
      const updates: any = { status: 'done' };
      if (task.requires_approval) updates.approval_status = 'pending';
      await supabase.from('tasks').update(updates).eq('id', taskId);
      await supabase.from('task_activity').insert({
        task_id: taskId, user_id: user.id, action: 'status_change',
        detail: `Status changed from ${statusLabels[task.status]} → Done`,
      });
      toast.success(`Timer stopped & task marked as Done — ${formatDuration(durationMinutes)} logged`);
    } else {
      toast.success(`Timer stopped — ${formatDuration(durationMinutes)} logged`);
    }

    setTimerRunning(false); setActiveTimerLogId(null); setTimerStartTime(null); setTimerElapsed(0);
    setStopModalOpen(false); setStoppingTimer(false);
    clearActiveTimer();
    fetchAll();
  };

  // Status change with Rule A1 validation
  const handleStatusChange = async (newStatus: string) => {
    if (!task || !taskId || !user) return;
    if (task.is_locked) { toast.error('Task is locked'); return; }
    
    // Rule A1: Validate time logged before review/done
    const allowed = await validateTimeLogBeforeStatusChange(taskId, newStatus);
    if (!allowed) return;
    
    const updates: any = { status: newStatus, progress_percentage: getStatusWeight(newStatus) };
    if (newStatus === 'done' && task.requires_approval) updates.approval_status = 'pending';
    const { error } = await supabase.from('tasks').update(updates).eq('id', taskId);
    if (error) { toast.error('Failed to update'); return; }
    await supabase.from('task_activity').insert({
      task_id: taskId, user_id: user.id, action: 'status_change',
      detail: `Status changed from ${statusLabels[task.status]} → ${statusLabels[newStatus]}`,
    });
    setTask(prev => prev ? { ...prev, ...updates } : null);
    toast.success(`Status → ${statusLabels[newStatus]}`);
  };

  // Description save
  const handleSaveDesc = async () => {
    if (!taskId) return;
    await supabase.from('tasks').update({ description: descDraft }).eq('id', taskId);
    setTask(prev => prev ? { ...prev, description: descDraft } : null);
    setEditingDesc(false);
    toast.success('Description saved');
  };

  // Comment
  const handleSendComment = async () => {
    if (!newComment.trim() || !taskId || !user) return;
    setSendingComment(true);
    const { data, error } = await supabase.from('task_comments').insert({
      task_id: taskId, user_id: user.id, content: newComment.trim(),
    }).select().single();
    if (error) { toast.error('Failed to post comment'); setSendingComment(false); return; }
    setComments(prev => [...prev, data as unknown as Comment]);
    await supabase.from('task_activity').insert({
      task_id: taskId, user_id: user.id, action: 'comment_added', detail: 'Added a comment',
    });
    setNewComment('');
    setSendingComment(false);
  };

  // Build worklog entries for table
  const worklogEntries: WorklogEntry[] = useMemo(() =>
    worklogs.map(w => ({
      ...w,
      user_name: getMemberName(w.user_id),
    })),
    [worklogs, members]
  );

  // Build combined feed
  const feedItems: FeedItem[] = useMemo(() => {
    const items: FeedItem[] = [];
    comments.forEach(c => items.push({
      id: c.id, type: 'comment', timestamp: c.created_at,
      actor: getMemberName(c.user_id), content: c.content,
    }));
    worklogs.forEach(w => items.push({
      id: w.id, type: 'worklog', timestamp: w.start_time,
      actor: getMemberName(w.user_id),
      content: w.end_time ? `Logged ${formatDuration(w.duration_minutes)}${w.stop_reason ? ` — ${stopReasonLabels[w.stop_reason] || w.stop_reason}` : ''}` : 'Timer running...',
      meta: { stop_reason: w.stop_reason, stop_comment: w.stop_comment, is_billable: w.is_billable, approval_status: w.approval_status, duration_minutes: w.duration_minutes },
    }));
    activityLog.forEach(a => {
      const actionType = a.action.includes('status') ? 'status_change' :
        a.action.includes('assign') ? 'assignment_change' :
        a.action.includes('depend') ? 'dependency_change' :
        a.action.includes('date') ? 'date_change' : 'status_change';
      // Skip timer and comment activity since those are shown as worklogs/comments
      if (a.action === 'timer_started' || a.action === 'timer_stopped' || a.action === 'comment_added') return;
      items.push({
        id: a.id, type: actionType as any, timestamp: a.created_at,
        actor: getMemberName(a.user_id), content: a.detail || a.action,
      });
    });
    items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return items;
  }, [comments, worklogs, activityLog, members]);

  const timerH = Math.floor(timerElapsed / 3600);
  const timerM = Math.floor((timerElapsed % 3600) / 60);
  const timerS = timerElapsed % 60;
  const timerDisplay = `${timerH.toString().padStart(2, '0')}:${timerM.toString().padStart(2, '0')}:${timerS.toString().padStart(2, '0')}`;

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  if (!task || !project) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Task not found</p>
        <Link to={`/projects/${projectId}`}><Button variant="outline" className="mt-4">Back to Project</Button></Link>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-4">
        <Link to="/projects" className="hover:text-foreground transition-colors">Projects</Link>
        <span>→</span>
        <Link to={`/projects/${projectId}`} className="hover:text-foreground transition-colors">{project.name}</Link>
        <span>→</span>
        <span className="text-foreground font-medium">{task.title}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link to={`/projects/${projectId}`}>
            <Button variant="ghost" size="icon" className="h-8 w-8"><ArrowLeft className="w-4 h-4" /></Button>
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-1">
              {task.is_milestone && <span>◆</span>}
              <h1 className="text-xl font-heading font-bold text-foreground">{task.title}</h1>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className={`text-[10px] ${priorityStyles[task.priority]}`}>{task.priority}</Badge>
              <Badge variant="secondary" className="text-[10px]">{statusLabels[task.status]}</Badge>
              {task.is_locked && <Badge variant="outline" className="text-[9px] bg-success/10 text-success">Locked</Badge>}
              {task.approval_status === 'pending' && <Badge variant="outline" className="text-[9px] bg-warning/10 text-warning">Pending Approval</Badge>}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {timerRunning ? (
            <>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-success/10 border border-success/20">
                <Timer className="w-3.5 h-3.5 text-success animate-pulse" />
                <span className="text-sm font-mono font-medium text-success">{timerDisplay}</span>
              </div>
              <Button variant="destructive" size="sm" className="gap-1.5" onClick={() => setStopModalOpen(true)}>
                <Square className="w-3.5 h-3.5" /> Stop Timer
              </Button>
            </>
          ) : (
            <Button size="sm" className="gap-1.5" onClick={handleStartTimer} disabled={task.is_locked || hasOtherRunningTimer}
              title={hasOtherRunningTimer ? 'Another timer is running. Stop it first.' : undefined}>
              <Play className="w-3.5 h-3.5" /> {hasOtherRunningTimer ? 'Timer Active Elsewhere' : 'Start Timer'}
            </Button>
          )}

          <Select value={task.status} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="h-8 w-8"><MoreHorizontal className="w-4 h-4" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Duplicate</DropdownMenuItem>
              <DropdownMenuItem>Archive</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column (Main) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description card */}
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-heading font-semibold text-foreground">Description</h3>
              {!editingDesc && canManage && (
                <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1" onClick={() => { setDescDraft(task.description || ''); setEditingDesc(true); }}>
                  <Edit2 className="w-3 h-3" /> Edit
                </Button>
              )}
            </div>
            {editingDesc ? (
              <div className="space-y-2">
                <Textarea value={descDraft} onChange={e => setDescDraft(e.target.value)} rows={5} className="text-sm" />
                <div className="flex gap-2">
                  <Button size="sm" className="h-7 text-xs gap-1" onClick={handleSaveDesc}><Check className="w-3 h-3" /> Save</Button>
                  <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => setEditingDesc(false)}><X className="w-3 h-3" /> Cancel</Button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{task.description || 'No description'}</p>
            )}
          </div>

          {/* Dependencies card */}
          <DependenciesCard
            taskId={taskId!}
            dependencies={dependencies}
            allTasks={allTasks}
            enforcePredecessors={project.enforce_predecessors}
            onDependenciesChanged={fetchAll}
            canEdit={canManage}
          />

          {/* Tabs section */}
          <Tabs defaultValue="comments" className="space-y-3">
            <TabsList>
              <TabsTrigger value="comments" className="gap-1.5 text-xs">
                <MessageSquare className="w-3 h-3" /> Comments ({comments.length})
              </TabsTrigger>
              <TabsTrigger value="worklog" className="gap-1.5 text-xs">
                <Clock className="w-3 h-3" /> Worklog ({worklogs.length})
              </TabsTrigger>
              <TabsTrigger value="all" className="gap-1.5 text-xs">
                All ({feedItems.length})
              </TabsTrigger>
            </TabsList>

            {/* Comments */}
            <TabsContent value="comments">
              <div className="space-y-3">
                {comments.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">No comments yet</p>
                ) : comments.map(c => (
                  <div key={c.id} className="rounded-md border border-border p-3 bg-muted/30">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-foreground">{getMemberName(c.user_id)}</span>
                      <span className="text-[10px] text-muted-foreground">{formatDateTime(c.created_at)}</span>
                    </div>
                    <p className="text-sm text-foreground whitespace-pre-wrap">{c.content}</p>
                  </div>
                ))}
                <div className="space-y-2 pt-2 border-t border-border">
                  <div className="flex items-start gap-2">
                    <Textarea
                      value={newComment} onChange={e => setNewComment(e.target.value)}
                      placeholder="Write a comment… (⌘+Enter to send)" rows={2} className="resize-none text-sm flex-1"
                      onKeyDown={e => { if (e.key === 'Enter' && e.metaKey) handleSendComment(); }}
                    />
                    <Button size="icon" className="shrink-0 mt-0.5" onClick={handleSendComment} disabled={!newComment.trim() || sendingComment}>
                      {sendingComment ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    </Button>
                  </div>
                  <AICommentEnhancer
                    shortComment={newComment}
                    taskId={taskId!}
                    onAccept={(enhanced) => setNewComment(enhanced)}
                    onDiscard={() => {}}
                  />
                </div>
              </div>
            </TabsContent>

            {/* Worklog */}
            <TabsContent value="worklog">
              <WorklogTable
                worklogs={worklogEntries}
                members={members.map(m => ({ user_id: m.user_id, full_name: m.profiles?.full_name || 'Unknown' }))}
                hourlyRate={project.hourly_rate}
                canApprove={canManage}
              />
            </TabsContent>

            {/* All */}
            <TabsContent value="all">
              <ActivityFeed items={feedItems} />
            </TabsContent>
          </Tabs>
        </div>

        {/* Right column (Sidebar) */}
        <div className="space-y-4">
          {/* Assignee */}
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="space-y-3">
              <div>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Assignee</p>
                {editingField === 'assignee' && canManage && !task.is_locked ? (
                  <Select value={task.assigned_to || 'unassigned'} onValueChange={async (v) => {
                    const val = v === 'unassigned' ? null : v;
                    const { error } = await supabase.from('tasks').update({ assigned_to: val }).eq('id', taskId!);
                    if (error) { toast.error('Failed to update assignee'); return; }
                    const oldName = getMemberName(task.assigned_to);
                    const newName = getMemberName(val);
                    setTask(prev => prev ? { ...prev, assigned_to: val } : null);
                    await supabase.from('task_activity').insert({ task_id: taskId!, user_id: user!.id, action: 'assignment_change', detail: `Assignee changed from ${oldName} → ${newName}` });
                    // Rule: Send assignment notification
                    if (val && project) {
                      await sendAssignmentNotification(taskId!, task.title, val, getMemberName(user!.id), project.name);
                    }
                    toast.success('Assignee updated');
                    setEditingField(null);
                  }} open defaultOpen onOpenChange={(open) => { if (!open) setEditingField(null); }}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {members.map(m => (
                        <SelectItem key={m.user_id} value={m.user_id}>{m.profiles?.full_name || m.profiles?.email || 'Unknown'}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <div className={`flex items-center gap-2 ${canManage && !task.is_locked ? 'cursor-pointer hover:bg-muted/50 rounded-md p-1 -m-1 transition-colors' : ''}`}
                    onClick={() => canManage && !task.is_locked && setEditingField('assignee')}>
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="w-3 h-3 text-primary" />
                    </div>
                    <span className="text-sm text-foreground">{getMemberName(task.assigned_to)}</span>
                    {canManage && !task.is_locked && <Edit2 className="w-3 h-3 text-muted-foreground ml-auto opacity-0 group-hover:opacity-100" />}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Start Date</p>
                  {editingField === 'start_date' && canManage && !task.is_locked ? (
                    <Input type="date" className="h-8 text-xs" autoFocus value={task.start_date || ''} onChange={async (e) => {
                      const val = e.target.value || null;
                      if (val && task.due_date && val > task.due_date) { toast.error('Start date cannot be after due date'); return; }
                      const { error } = await supabase.from('tasks').update({ start_date: val }).eq('id', taskId!);
                      if (error) { toast.error('Failed to update start date'); return; }
                      setTask(prev => prev ? { ...prev, start_date: val } : null);
                      await supabase.from('task_activity').insert({ task_id: taskId!, user_id: user!.id, action: 'date_change', detail: `Start date changed to ${val || 'none'}` });
                      toast.success('Start date updated');
                      setEditingField(null);
                    }} onBlur={() => setEditingField(null)} />
                  ) : (
                    <p className={`text-xs text-foreground flex items-center gap-1 ${canManage && !task.is_locked ? 'cursor-pointer hover:bg-muted/50 rounded-md p-1 -m-1 transition-colors' : ''}`}
                      onClick={() => canManage && !task.is_locked && setEditingField('start_date')}>
                      <CalendarDays className="w-3 h-3 text-muted-foreground" />
                      {task.start_date ? new Date(task.start_date).toLocaleDateString() : '—'}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Due Date</p>
                  {editingField === 'due_date' && canManage && !task.is_locked ? (
                    <Input type="date" className="h-8 text-xs" autoFocus value={task.due_date || ''} onChange={async (e) => {
                      const val = e.target.value || null;
                      if (val && task.start_date && val < task.start_date) { toast.error('Due date cannot be before start date'); return; }
                      const { error } = await supabase.from('tasks').update({ due_date: val }).eq('id', taskId!);
                      if (error) { toast.error('Failed to update due date'); return; }
                      setTask(prev => prev ? { ...prev, due_date: val } : null);
                      await supabase.from('task_activity').insert({ task_id: taskId!, user_id: user!.id, action: 'date_change', detail: `Due date changed to ${val || 'none'}` });
                      toast.success('Due date updated');
                      setEditingField(null);
                    }} onBlur={() => setEditingField(null)} />
                  ) : (
                    <p className={`text-xs text-foreground flex items-center gap-1 ${canManage && !task.is_locked ? 'cursor-pointer hover:bg-muted/50 rounded-md p-1 -m-1 transition-colors' : ''}`}
                      onClick={() => canManage && !task.is_locked && setEditingField('due_date')}>
                      <CalendarDays className="w-3 h-3 text-muted-foreground" />
                      {task.due_date ? new Date(task.due_date).toLocaleDateString() : '—'}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Estimated Hours</p>
                  {editingField === 'estimated_hours' && canManage && !task.is_locked ? (
                    <Input type="number" className="h-8 text-xs" min={0} max={9999} step={0.5} autoFocus
                      defaultValue={task.estimated_hours} onBlur={async (e) => {
                        const val = Math.max(0, Math.min(9999, Number(e.target.value)));
                        const { error } = await supabase.from('tasks').update({ estimated_hours: val }).eq('id', taskId!);
                        if (error) { toast.error('Failed to update estimated hours'); return; }
                        setTask(prev => prev ? { ...prev, estimated_hours: val } : null);
                        toast.success('Estimated hours updated');
                        setEditingField(null);
                      }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditingField(null); }} />
                  ) : (
                    <p className={`text-xs text-foreground flex items-center gap-1 ${canManage && !task.is_locked ? 'cursor-pointer hover:bg-muted/50 rounded-md p-1 -m-1 transition-colors' : ''}`}
                      onClick={() => canManage && !task.is_locked && setEditingField('estimated_hours')}>
                      <Clock className="w-3 h-3 text-muted-foreground" />
                      {task.estimated_hours > 0 ? `${task.estimated_hours}h` : '—'}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Progress</p>
                  {editingField === 'progress' && canManage && !task.is_locked ? (
                    <Input type="number" className="h-8 text-xs" min={0} max={100} step={5} autoFocus
                      defaultValue={task.progress_percentage} onBlur={async (e) => {
                        const val = Math.max(0, Math.min(100, Math.round(Number(e.target.value))));
                        const { error } = await supabase.from('tasks').update({ progress_percentage: val }).eq('id', taskId!);
                        if (error) { toast.error('Failed to update progress'); return; }
                        setTask(prev => prev ? { ...prev, progress_percentage: val } : null);
                        toast.success('Progress updated');
                        setEditingField(null);
                      }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditingField(null); }} />
                  ) : (
                    <p className={`text-xs font-medium text-foreground ${canManage && !task.is_locked ? 'cursor-pointer hover:bg-muted/50 rounded-md p-1 -m-1 transition-colors' : ''}`}
                      onClick={() => canManage && !task.is_locked && setEditingField('progress')}>
                      {task.progress_percentage}%
                    </p>
                  )}
                </div>
              </div>

              <div>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Priority</p>
                {editingField === 'priority' && canManage && !task.is_locked ? (
                  <Select value={task.priority} onValueChange={async (v) => {
                    const { error } = await supabase.from('tasks').update({ priority: v }).eq('id', taskId!);
                    if (error) { toast.error('Failed to update priority'); return; }
                    const old = task.priority;
                    setTask(prev => prev ? { ...prev, priority: v } : null);
                    await supabase.from('task_activity').insert({ task_id: taskId!, user_id: user!.id, action: 'priority_change', detail: `Priority changed from ${old} → ${v}` });
                    toast.success('Priority updated');
                    setEditingField(null);
                  }} open defaultOpen onOpenChange={(open) => { if (!open) setEditingField(null); }}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <div className={`${canManage && !task.is_locked ? 'cursor-pointer hover:bg-muted/50 rounded-md p-1 -m-1 transition-colors' : ''}`}
                    onClick={() => canManage && !task.is_locked && setEditingField('priority')}>
                    <Badge variant="outline" className={`text-[10px] ${priorityStyles[task.priority]}`}>{task.priority}</Badge>
                  </div>
                )}
              </div>

              <div>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Created</p>
                <p className="text-xs text-muted-foreground">{new Date(task.created_at).toLocaleDateString()}</p>
              </div>

              {/* Billable toggle */}
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <p className="text-xs text-foreground">Billable</p>
                <Switch checked={task.is_billable} disabled={!canManage || task.is_locked} onCheckedChange={async (v) => {
                  await supabase.from('tasks').update({ is_billable: v }).eq('id', taskId!);
                  setTask(prev => prev ? { ...prev, is_billable: v } : null);
                  toast.success(v ? 'Marked as billable' : 'Marked as non-billable');
                }} />
              </div>

              {/* Progress bar */}
              <div>
                <div className="w-full h-2 rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${task.progress_percentage}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stop Timer Modal */}
      <StopTimerModal
        open={stopModalOpen}
        onOpenChange={setStopModalOpen}
        taskTitle={task.title}
        startTime={timerStartTime}
        onConfirm={handleStopTimerConfirm}
        isSubmitting={stoppingTimer}
        defaultBillable={task.is_billable}
      />
    </div>
  );
}
