import { useState, useEffect, useMemo } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { Clock, MessageSquare, Play, Square, Send, User, CalendarDays, AlertCircle, FileText, Activity, Timer, Loader2 } from 'lucide-react';
import StopTimerModal, { type StopReason } from './StopTimerModal';

interface TaskDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskId: string | null;
  projectId: string;
  members: { user_id: string; profiles: { full_name: string; email: string } | null }[];
  onTaskUpdated?: () => void;
}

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
}

interface Comment {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  profiles?: { full_name: string } | null;
}

interface WorklogEntry {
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
  profiles?: { full_name: string } | null;
}

interface ActivityItem {
  id: string;
  action: string;
  detail: string | null;
  created_at: string;
  user_id: string | null;
  profiles?: { full_name: string } | null;
}

type TimelineItem = {
  id: string;
  type: 'comment' | 'worklog' | 'activity';
  timestamp: string;
  actor: string;
  content: string;
  meta?: Record<string, any>;
};

const priorityStyles: Record<string, string> = {
  critical: 'bg-destructive/10 text-destructive border-destructive/20',
  high: 'bg-warning/10 text-warning border-warning/20',
  medium: 'bg-primary/10 text-primary border-primary/20',
  low: 'bg-muted text-muted-foreground border-border',
};

const statusLabels: Record<string, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  review: 'Review',
  done: 'Done',
};

const approvalColors: Record<string, string> = {
  pending: 'bg-warning/10 text-warning',
  approved: 'bg-success/10 text-success',
  rejected: 'bg-destructive/10 text-destructive',
};

const stopReasonLabels: Record<string, string> = {
  break: 'Break',
  meeting: 'Meeting',
  blocked: 'Blocked / Dependency',
  switched_task: 'Switched Task',
  end_of_day: 'End of Day',
  personal: 'Personal',
  other: 'Other',
};

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export default function TaskDetailSheet({ open, onOpenChange, taskId, projectId, members, onTaskUpdated }: TaskDetailSheetProps) {
  const { user, hasRole } = useAuth();
  const canManage = hasRole('admin') || hasRole('manager');
  const [task, setTask] = useState<TaskData | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [worklogs, setWorklogs] = useState<WorklogEntry[]>([]);
  const [activityLog, setActivityLog] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [newComment, setNewComment] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  // Timer state
  const [activeTimerLogId, setActiveTimerLogId] = useState<string | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerElapsed, setTimerElapsed] = useState(0);
  const [timerStartTime, setTimerStartTime] = useState<Date | null>(null);
  const [stopModalOpen, setStopModalOpen] = useState(false);
  const [stoppingTimer, setStoppingTimer] = useState(false);

  // Worklog filters
  const [wlFilterUser, setWlFilterUser] = useState<string>('all');
  const [wlFilterDateFrom, setWlFilterDateFrom] = useState('');
  const [wlFilterDateTo, setWlFilterDateTo] = useState('');

  useEffect(() => {
    if (!taskId || !open) return;
    setLoading(true);
    const fetchAll = async () => {
      // Mock API delay
      await new Promise(r => setTimeout(r, 600));

      /*
      const [taskRes, commentsRes, worklogsRes, activityRes] = await Promise.all([
        supabase.from('tasks').select('*').eq('id', taskId).maybeSingle(),
        supabase.from('task_comments').select('id, content, created_at, user_id').eq('task_id', taskId).order('created_at', { ascending: true }),
        supabase.from('time_logs').select('id, start_time, end_time, duration_minutes, stop_reason, stop_comment, notes, approval_status, user_id, is_manual').eq('task_id', taskId).order('start_time', { ascending: false }),
        supabase.from('task_activity').select('id, action, detail, created_at, user_id').eq('task_id', taskId).order('created_at', { ascending: false }).limit(50),
      ]);
      */

      // Mock Data
      const mockTask: TaskData = {
        id: taskId,
        title: 'Mock Task Title',
        priority: 'medium',
        status: 'in_progress',
        assigned_to: user?.id || null,
        start_date: new Date().toISOString(),
        due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        estimated_hours: 10,
        progress_percentage: 50,
        is_billable: true,
        description: 'This is a mock description for the task.',
        is_milestone: false,
        is_locked: false,
      };
      setTask(mockTask);

      const mockComments: Comment[] = [
        { id: '1', content: 'Great progress!', created_at: new Date().toISOString(), user_id: 'mock_u1', profiles: { full_name: 'System User' } },
      ];
      setComments(mockComments);

      const mockWorklogs: WorklogEntry[] = [
        { id: '1', start_time: new Date(Date.now() - 3600000).toISOString(), end_time: new Date().toISOString(), duration_minutes: 60, user_id: user?.id || 'mock_u1', approval_status: 'pending', profiles: { full_name: 'Me' } },
      ];
      setWorklogs(mockWorklogs);

      const mockActivity: ActivityItem[] = [
        { id: '1', action: 'task_created', detail: 'Created task', created_at: new Date(Date.now() - 86400000).toISOString(), user_id: 'mock_u1', profiles: { full_name: 'Admin' } },
      ];
      setActivityLog(mockActivity);

      setLoading(false);
    };
    fetchAll();
  }, [taskId, open, user?.id, members]);

  // Timer tick
  useEffect(() => {
    if (!timerRunning || !timerStartTime) { setTimerElapsed(0); return; }
    const interval = setInterval(() => {
      setTimerElapsed(Math.floor((Date.now() - timerStartTime.getTime()) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, timerStartTime]);

  const handleStartTimer = async () => {
    if (!taskId || !user) return;
    setSaving(true);
    // Mock API
    await new Promise(r => setTimeout(r, 400));

    const mockId = 'timer-' + Date.now();
    const startTime = new Date().toISOString();

    /*
    const { data, error } = await supabase.from('time_logs').insert({
      task_id: taskId,
      user_id: user.id,
      start_time: new Date().toISOString(),
    }).select().single();
    */

    setActiveTimerLogId(mockId);
    setTimerRunning(true);
    setTimerStartTime(new Date(startTime));
    toast.success('Timer started');
    setSaving(false);
  };

  const handleStopTimerConfirm = async (reason: StopReason, comment: string, isBillable: boolean) => {
    if (!activeTimerLogId || !timerStartTime || !user) return;
    setStoppingTimer(true);
    // Mock API
    await new Promise(r => setTimeout(r, 600));

    const endTime = new Date();
    const durationMinutes = Math.round((endTime.getTime() - timerStartTime.getTime()) / 60000);

    /*
    const { error } = await supabase.from('time_logs').update({
      end_time: endTime.toISOString(),
      duration_minutes: durationMinutes,
      stop_reason: reason,
      stop_comment: comment || null,
    }).eq('id', activeTimerLogId);
    */

    // Update local state
    setWorklogs(prev => [{
      id: activeTimerLogId,
      user_id: user.id,
      task_id: taskId!,
      start_time: timerStartTime.toISOString(),
      end_time: endTime.toISOString(),
      duration_minutes: durationMinutes,
      stop_reason: reason,
      stop_comment: comment || null,
      approval_status: 'pending',
      profiles: members.find(m => m.user_id === user.id)?.profiles ? { full_name: members.find(m => m.user_id === user.id)!.profiles!.full_name } : null,
    }, ...prev]);

    setTimerRunning(false);
    setActiveTimerLogId(null);
    setTimerStartTime(null);
    setTimerElapsed(0);
    setStopModalOpen(false);
    setStoppingTimer(false);
    toast.success(`Timer stopped — ${formatDuration(durationMinutes)} logged`);
    onTaskUpdated?.();
  };

  const handleSendComment = async () => {
    if (!newComment.trim() || !taskId || !user) return;
    setSendingComment(true);
    // Mock API
    await new Promise(r => setTimeout(r, 400));

    /*
    const { data, error } = await supabase.from('task_comments').insert({
      task_id: taskId,
      user_id: user.id,
      content: newComment.trim(),
    }).select().single();
    */

    const mockComment: Comment = {
      id: 'comment-' + Date.now(),
      task_id: taskId,
      user_id: user.id,
      content: newComment.trim(),
      created_at: new Date().toISOString(),
      profiles: members.find(m => m.user_id === user.id)?.profiles ? { full_name: members.find(m => m.user_id === user.id)!.profiles!.full_name } : null,
    };

    setComments(prev => [...prev, mockComment]);
    setNewComment('');
    setSendingComment(false);
  };

  // Build combined timeline
  const timeline = useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = [];

    comments.forEach(c => items.push({
      id: c.id, type: 'comment', timestamp: c.created_at,
      actor: c.profiles?.full_name || 'Unknown',
      content: c.content,
    }));

    worklogs.forEach(w => items.push({
      id: w.id, type: 'worklog', timestamp: w.start_time,
      actor: w.profiles?.full_name || 'Unknown',
      content: w.end_time
        ? `Logged ${formatDuration(w.duration_minutes)}${w.stop_reason ? ` — ${stopReasonLabels[w.stop_reason] || w.stop_reason}` : ''}`
        : 'Timer running...',
      meta: { stop_reason: w.stop_reason, stop_comment: w.stop_comment, duration_minutes: w.duration_minutes, approval_status: w.approval_status },
    }));

    activityLog.forEach(a => items.push({
      id: a.id, type: 'activity', timestamp: a.created_at,
      actor: a.profiles?.full_name || 'System',
      content: a.detail || a.action,
    }));

    items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return items;
  }, [comments, worklogs, activityLog]);

  // Filtered worklogs
  const filteredWorklogs = useMemo(() => {
    let filtered = worklogs;
    if (wlFilterUser !== 'all') filtered = filtered.filter(w => w.user_id === wlFilterUser);
    if (wlFilterDateFrom) filtered = filtered.filter(w => w.start_time >= wlFilterDateFrom);
    if (wlFilterDateTo) filtered = filtered.filter(w => w.start_time <= wlFilterDateTo + 'T23:59:59Z');
    return filtered;
  }, [worklogs, wlFilterUser, wlFilterDateFrom, wlFilterDateTo]);

  const totalLoggedMinutes = filteredWorklogs.reduce((sum, w) => sum + (w.duration_minutes || 0), 0);
  const billableMinutes = filteredWorklogs.filter(w => w.approval_status === 'approved').reduce((sum, w) => sum + (w.duration_minutes || 0), 0);

  const timerDisplaySeconds = timerElapsed;
  const timerH = Math.floor(timerDisplaySeconds / 3600);
  const timerM = Math.floor((timerDisplaySeconds % 3600) / 60);
  const timerS = timerDisplaySeconds % 60;
  const timerDisplay = `${timerH.toString().padStart(2, '0')}:${timerM.toString().padStart(2, '0')}:${timerS.toString().padStart(2, '0')}`;

  const assigneeName = task?.assigned_to
    ? members.find(m => m.user_id === task.assigned_to)?.profiles?.full_name || 'Unassigned'
    : 'Unassigned';

  if (!taskId) return null;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="sm:max-w-[600px] overflow-y-auto p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            </div>
          ) : task ? (
            <div className="flex flex-col h-full">
              {/* Header */}
              <SheetHeader className="px-6 pt-6 pb-4 border-b border-border">
                <SheetTitle className="text-left text-base font-heading">
                  {task.is_milestone && <span className="mr-1">◆</span>}
                  {task.title}
                </SheetTitle>
                <div className="flex items-center gap-2 flex-wrap mt-2">
                  <Badge variant="outline" className={`text-[10px] ${priorityStyles[task.priority]}`}>{task.priority}</Badge>
                  <Badge variant="secondary" className="text-[10px]">{statusLabels[task.status] || task.status}</Badge>
                  {task.is_locked && <Badge variant="outline" className="text-[9px] bg-success/10 text-success">Locked</Badge>}
                </div>
              </SheetHeader>

              {/* Task Meta - Click-to-Edit */}
              <div className="px-6 py-3 border-b border-border space-y-3">
                {/* Assignee */}
                <div>
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Assignee</p>
                  {editingField === 'assignee' && canManage && !task.is_locked ? (
                    <Select value={task.assigned_to || 'unassigned'} onValueChange={async (v) => {
                      const val = v === 'unassigned' ? null : v;
                      // Mock: update assignee
                      setTask(prev => prev ? { ...prev, assigned_to: val } : null);
                      /*
                      const { error } = await supabase.from('tasks').update({ assigned_to: val }).eq('id', taskId!);
                      if (error) { toast.error('Failed to update assignee'); return; }
                      */
                      toast.success('Assignee updated');
                      setEditingField(null);
                      onTaskUpdated?.();
                    }} open defaultOpen onOpenChange={(open) => { if (!open) setEditingField(null); }}>
                      <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unassigned">Unassigned</SelectItem>
                        {members.map(m => (
                          <SelectItem key={m.user_id} value={m.user_id}>{m.profiles?.full_name || 'Unknown'}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className={`flex items-center gap-1.5 text-xs text-muted-foreground ${canManage && !task.is_locked ? 'cursor-pointer hover:bg-muted/50 rounded-md p-1 -m-1 transition-colors' : ''}`}
                      onClick={() => canManage && !task.is_locked && setEditingField('assignee')}>
                      <User className="w-3 h-3" /> <span>{assigneeName}</span>
                    </div>
                  )}
                </div>

                {/* Dates */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Start Date</p>
                    {editingField === 'start_date' && canManage && !task.is_locked ? (
                      <Input type="date" className="h-7 text-xs" autoFocus value={task.start_date || ''} onChange={async (e) => {
                        const val = e.target.value || null;
                        if (val && task.due_date && val > task.due_date) { toast.error('Start date cannot be after due date'); return; }
                        // Mock: update start_date
                        setTask(prev => prev ? { ...prev, start_date: val } : null);
                        /*
                        const { error } = await supabase.from('tasks').update({ start_date: val }).eq('id', taskId!);
                        if (error) { toast.error('Failed to update'); return; }
                        */
                        toast.success('Start date updated');
                        setEditingField(null);
                        onTaskUpdated?.();
                      }} onBlur={() => setEditingField(null)} />
                    ) : (
                      <p className={`text-xs text-muted-foreground flex items-center gap-1 ${canManage && !task.is_locked ? 'cursor-pointer hover:bg-muted/50 rounded-md p-1 -m-1 transition-colors' : ''}`}
                        onClick={() => canManage && !task.is_locked && setEditingField('start_date')}>
                        <CalendarDays className="w-3 h-3" /> {task.start_date ? new Date(task.start_date).toLocaleDateString() : '—'}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Due Date</p>
                    {editingField === 'due_date' && canManage && !task.is_locked ? (
                      <Input type="date" className="h-7 text-xs" autoFocus value={task.due_date || ''} onChange={async (e) => {
                        const val = e.target.value || null;
                        if (val && task.start_date && val < task.start_date) { toast.error('Due date cannot be before start date'); return; }
                        // Mock: update due_date
                        setTask(prev => prev ? { ...prev, due_date: val } : null);
                        /*
                        const { error } = await supabase.from('tasks').update({ due_date: val }).eq('id', taskId!);
                        if (error) { toast.error('Failed to update'); return; }
                        */
                        toast.success('Due date updated');
                        setEditingField(null);
                        onTaskUpdated?.();
                      }} onBlur={() => setEditingField(null)} />
                    ) : (
                      <p className={`text-xs text-muted-foreground flex items-center gap-1 ${canManage && !task.is_locked ? 'cursor-pointer hover:bg-muted/50 rounded-md p-1 -m-1 transition-colors' : ''}`}
                        onClick={() => canManage && !task.is_locked && setEditingField('due_date')}>
                        <CalendarDays className="w-3 h-3" /> {task.due_date ? new Date(task.due_date).toLocaleDateString() : '—'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Estimated Hours & Progress */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Est. Hours</p>
                    {editingField === 'estimated_hours' && canManage && !task.is_locked ? (
                      <Input type="number" className="h-7 text-xs" min={0} max={9999} step={0.5} autoFocus
                        defaultValue={task.estimated_hours} onBlur={async (e) => {
                          const val = Math.max(0, Math.min(9999, Number(e.target.value)));
                          // Mock: update estimated_hours
                          setTask(prev => prev ? { ...prev, estimated_hours: val } : null);
                          // await supabase.from('tasks').update({ estimated_hours: val }).eq('id', taskId!);
                          toast.success('Estimated hours updated');
                          setEditingField(null);
                          onTaskUpdated?.();
                        }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditingField(null); }} />
                    ) : (
                      <p className={`text-xs text-muted-foreground flex items-center gap-1 ${canManage && !task.is_locked ? 'cursor-pointer hover:bg-muted/50 rounded-md p-1 -m-1 transition-colors' : ''}`}
                        onClick={() => canManage && !task.is_locked && setEditingField('estimated_hours')}>
                        <Clock className="w-3 h-3" /> {task.estimated_hours > 0 ? `${task.estimated_hours}h` : '—'}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">Progress %</p>
                    {editingField === 'progress' && canManage && !task.is_locked ? (
                      <Input type="number" className="h-7 text-xs" min={0} max={100} step={5} autoFocus
                        defaultValue={task.progress_percentage} onBlur={async (e) => {
                          const val = Math.max(0, Math.min(100, Math.round(Number(e.target.value))));
                          // Mock: update progress
                          setTask(prev => prev ? { ...prev, progress_percentage: val } : null);
                          // await supabase.from('tasks').update({ progress_percentage: val }).eq('id', taskId!);
                          toast.success('Progress updated');
                          setEditingField(null);
                          onTaskUpdated?.();
                        }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditingField(null); }} />
                    ) : (
                      <p className={`text-xs text-muted-foreground flex items-center gap-1 ${canManage && !task.is_locked ? 'cursor-pointer hover:bg-muted/50 rounded-md p-1 -m-1 transition-colors' : ''}`}
                        onClick={() => canManage && !task.is_locked && setEditingField('progress')}>
                        <AlertCircle className="w-3 h-3" /> {task.progress_percentage}%
                      </p>
                    )}
                  </div>
                </div>

                {/* Billable toggle */}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Billable</span>
                  <Switch checked={task.is_billable} disabled={!canManage || task.is_locked} onCheckedChange={async (v) => {
                    // Mock: update is_billable
                    setTask(prev => prev ? { ...prev, is_billable: v } : null);
                    // await supabase.from('tasks').update({ is_billable: v }).eq('id', taskId!);
                    toast.success(v ? 'Marked as billable' : 'Marked as non-billable');
                    onTaskUpdated?.();
                  }} />
                </div>

                {/* Progress bar */}
                <div className="w-full h-1.5 rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${task.progress_percentage}%` }} />
                </div>
              </div>

              {/* Timer Controls */}
              <div className="px-6 py-3 border-b border-border flex items-center gap-3">
                {timerRunning ? (
                  <>
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-success/10 border border-success/20">
                      <Timer className="w-3.5 h-3.5 text-success animate-pulse" />
                      <span className="text-sm font-mono font-medium text-success">{timerDisplay}</span>
                    </div>
                    <Button variant="destructive" size="sm" className="gap-1.5 text-xs" onClick={() => setStopModalOpen(true)}>
                      <Square className="w-3 h-3" /> Stop
                    </Button>
                  </>
                ) : (
                  <Button size="sm" className="gap-1.5 text-xs" onClick={handleStartTimer} disabled={task.is_locked}>
                    <Play className="w-3 h-3" /> Start Timer
                  </Button>
                )}
                <span className="text-xs text-muted-foreground ml-auto">
                  Total: {formatDuration(totalLoggedMinutes)}
                </span>
              </div>

              {/* Description */}
              {task.description && (
                <div className="px-6 py-3 border-b border-border">
                  <p className="text-xs text-muted-foreground font-medium mb-1">Description</p>
                  <p className="text-sm text-foreground whitespace-pre-wrap">{task.description}</p>
                </div>
              )}

              {/* Tabs */}
              <Tabs defaultValue="comments" className="flex-1 flex flex-col min-h-0">
                <TabsList className="mx-6 mt-3 w-auto self-start">
                  <TabsTrigger value="comments" className="gap-1.5 text-xs">
                    <MessageSquare className="w-3 h-3" /> Comments
                  </TabsTrigger>
                  <TabsTrigger value="worklog" className="gap-1.5 text-xs">
                    <Clock className="w-3 h-3" /> Worklog
                  </TabsTrigger>
                  <TabsTrigger value="all" className="gap-1.5 text-xs">
                    <Activity className="w-3 h-3" /> All
                  </TabsTrigger>
                </TabsList>

                {/* Comments Tab */}
                <TabsContent value="comments" className="flex-1 flex flex-col px-6 pb-4 mt-0">
                  <div className="flex-1 overflow-y-auto space-y-3 py-3 scrollbar-thin">
                    {comments.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-8">No comments yet</p>
                    ) : comments.map(c => (
                      <div key={c.id} className="rounded-md border border-border p-3 bg-muted/30">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-foreground">{c.profiles?.full_name || 'Unknown'}</span>
                          <span className="text-[10px] text-muted-foreground">{formatDateTime(c.created_at)}</span>
                        </div>
                        <p className="text-sm text-foreground">{c.content}</p>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-border">
                    <Textarea
                      value={newComment}
                      onChange={e => setNewComment(e.target.value)}
                      placeholder="Write a comment..."
                      rows={2}
                      className="resize-none text-sm flex-1"
                      onKeyDown={e => { if (e.key === 'Enter' && e.metaKey) handleSendComment(); }}
                    />
                    <Button size="icon" onClick={handleSendComment} disabled={!newComment.trim() || sendingComment}>
                      <Send className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </TabsContent>

                {/* Worklog Tab */}
                <TabsContent value="worklog" className="flex-1 overflow-y-auto px-6 pb-4 mt-0">
                  {/* Filters */}
                  <div className="flex items-center gap-2 py-3 flex-wrap">
                    <Select value={wlFilterUser} onValueChange={setWlFilterUser}>
                      <SelectTrigger className="w-[140px] h-8 text-xs">
                        <SelectValue placeholder="All users" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All users</SelectItem>
                        {members.map(m => (
                          <SelectItem key={m.user_id} value={m.user_id}>{m.profiles?.full_name || 'Unknown'}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input type="date" value={wlFilterDateFrom} onChange={e => setWlFilterDateFrom(e.target.value)} className="w-[130px] h-8 text-xs" placeholder="From" />
                    <Input type="date" value={wlFilterDateTo} onChange={e => setWlFilterDateTo(e.target.value)} className="w-[130px] h-8 text-xs" placeholder="To" />
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
                    <span>Total: {formatDuration(totalLoggedMinutes)}</span>
                    <span>Billable: {formatDuration(billableMinutes)}</span>
                  </div>

                  <div className="space-y-2">
                    {filteredWorklogs.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-8">No worklogs found</p>
                    ) : filteredWorklogs.map(w => (
                      <div key={w.id} className="rounded-md border border-border p-3 bg-card">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-foreground">{w.profiles?.full_name || 'Unknown'}</span>
                          <Badge variant="outline" className={`text-[9px] ${approvalColors[w.approval_status] || ''}`}>
                            {w.approval_status}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span>{formatDateTime(w.start_time)}</span>
                          {w.end_time && <span>→ {formatDateTime(w.end_time)}</span>}
                          <span className="font-medium text-foreground">{formatDuration(w.duration_minutes)}</span>
                        </div>
                        {w.stop_reason && (
                          <div className="mt-1.5 flex items-center gap-1.5">
                            <Badge variant="outline" className="text-[9px]">{stopReasonLabels[w.stop_reason] || w.stop_reason}</Badge>
                            {w.stop_comment && <span className="text-[10px] text-muted-foreground">{w.stop_comment}</span>}
                          </div>
                        )}
                        {w.notes && <p className="text-[11px] text-muted-foreground mt-1">{w.notes}</p>}
                        {!w.end_time && (
                          <div className="mt-1.5">
                            <Badge variant="outline" className="text-[9px] bg-success/10 text-success animate-pulse">Running</Badge>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </TabsContent>

                {/* All (Combined) Tab */}
                <TabsContent value="all" className="flex-1 overflow-y-auto px-6 pb-4 mt-0">
                  <div className="space-y-2 py-3">
                    {timeline.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-8">No activity yet</p>
                    ) : timeline.map(item => (
                      <div key={`${item.type}-${item.id}`} className="flex gap-3 py-2 border-b border-border/50 last:border-0">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${item.type === 'comment' ? 'bg-primary/10 text-primary' :
                          item.type === 'worklog' ? 'bg-success/10 text-success' :
                            'bg-muted text-muted-foreground'
                          }`}>
                          {item.type === 'comment' ? <MessageSquare className="w-3 h-3" /> :
                            item.type === 'worklog' ? <Clock className="w-3 h-3" /> :
                              <Activity className="w-3 h-3" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-xs font-medium text-foreground">{item.actor}</span>
                            <Badge variant="outline" className="text-[8px] capitalize">{item.type}</Badge>
                            <span className="text-[10px] text-muted-foreground ml-auto">{formatDateTime(item.timestamp)}</span>
                          </div>
                          <p className="text-xs text-muted-foreground">{item.content}</p>
                          {item.meta?.stop_comment && (
                            <p className="text-[10px] text-muted-foreground italic mt-0.5">{item.meta.stop_comment}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          ) : (
            <div className="flex items-center justify-center h-64">
              <p className="text-sm text-muted-foreground">Task not found</p>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <StopTimerModal
        open={stopModalOpen}
        onOpenChange={setStopModalOpen}
        taskTitle={task?.title || ''}
        startTime={timerStartTime}
        onConfirm={handleStopTimerConfirm}
        isSubmitting={stoppingTimer}
      />
    </>
  );
}
