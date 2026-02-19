import { useState, useEffect } from 'react';
import { CheckCircle2, XCircle, Clock, Loader2, MessageSquare, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAuditLog } from '@/hooks/useAuditLog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

interface TimeLogApproval {
  id: string;
  start_time: string;
  end_time: string | null;
  duration_minutes: number;
  notes: string;
  approval_status: string;
  rejected_reason: string | null;
  user_id: string;
  task_id: string;
  stop_reason: string | null;
  stop_comment: string | null;
  is_billable: boolean | null;
  tasks: { title: string; project_id: string; projects: { name: string } | null } | null;
  profiles: { full_name: string } | null;
}

interface TaskApproval {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  approval_status: string;
  approved_by: string | null;
  estimated_hours: number | null;
  project_id: string;
  projects: { name: string } | null;
  profiles: { full_name: string } | null;
}

const statusColors: Record<string, string> = {
  pending: 'bg-warning/10 text-warning border-warning/20',
  approved: 'bg-success/10 text-success border-success/20',
  rejected: 'bg-destructive/10 text-destructive border-destructive/20',
};

export default function Approvals() {
  const { user, hasRole } = useAuth();
  const { logAction } = useAuditLog();
  const [timeLogs, setTimeLogs] = useState<TimeLogApproval[]>([]);
  const [taskApprovals, setTaskApprovals] = useState<TaskApproval[]>([]);
  const [loading, setLoading] = useState(true);

  // Reject dialog
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectingType, setRejectingType] = useState<'time' | 'task'>('time');
  const [rejectReason, setRejectReason] = useState('');

  // View details
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<TimeLogApproval | TaskApproval | null>(null);
  const [detailType, setDetailType] = useState<'time' | 'task'>('time');

  // Confirm approve
  const [confirmApproveOpen, setConfirmApproveOpen] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [approvingType, setApprovingType] = useState<'time' | 'task'>('time');

  const canApprove = hasRole('admin') || hasRole('manager');

  useEffect(() => {
    const fetchApprovals = async () => {
      // Mock Data
      await new Promise(resolve => setTimeout(resolve, 800));

      const mockTimeLogs: TimeLogApproval[] = [
        {
          id: '1',
          start_time: new Date(Date.now() - 7200000).toISOString(),
          end_time: new Date().toISOString(),
          duration_minutes: 120,
          notes: 'Worked on backend API',
          approval_status: 'pending',
          rejected_reason: null,
          user_id: 'user-1',
          task_id: 'task-1',
          stop_reason: 'completed',
          stop_comment: null,
          is_billable: true,
          tasks: { title: 'API Integration', project_id: 'p1', projects: { name: 'Website Redesign' } },
          profiles: { full_name: 'John Doe' }
        },
        {
          id: '2',
          start_time: new Date(Date.now() - 15000000).toISOString(),
          end_time: new Date(Date.now() - 3600000).toISOString(),
          duration_minutes: 240,
          notes: 'Frontend bugs',
          approval_status: 'pending',
          rejected_reason: null,
          user_id: 'user-2',
          task_id: 'task-2',
          stop_reason: 'paused',
          stop_comment: 'Need break',
          is_billable: true,
          tasks: { title: 'Fix Layout Bugs', project_id: 'p2', projects: { name: 'Mobile App' } },
          profiles: { full_name: 'Jane Smith' }
        }
      ];

      const mockTaskApprovals: TaskApproval[] = [
        {
          id: 't1',
          title: 'Database Schema Update',
          description: 'Need to add new columns for user tracking',
          status: 'todo',
          priority: 'high',
          approval_status: 'pending',
          approved_by: null,
          estimated_hours: 8,
          project_id: 'p1',
          projects: { name: 'Website Redesign' },
          profiles: { full_name: 'Mike Johnson' }
        }
      ];

      setTimeLogs(mockTimeLogs);
      setTaskApprovals(mockTaskApprovals);
      setLoading(false);
    };
    fetchApprovals();
  }, []);

  const openDetails = (item: TimeLogApproval | TaskApproval, type: 'time' | 'task') => {
    setDetailItem(item);
    setDetailType(type);
    setDetailDialogOpen(true);
  };

  const confirmApprove = (id: string, type: 'time' | 'task') => {
    setApprovingId(id);
    setApprovingType(type);
    setConfirmApproveOpen(true);
  };

  const executeApprove = async () => {
    if (!approvingId || !user) return;

    // Mock Approval
    await new Promise(resolve => setTimeout(resolve, 500));

    if (approvingType === 'time') {
      await logAction('time_log_approved', 'time_log', approvingId);
      setTimeLogs(prev => prev.map(tl => tl.id === approvingId ? { ...tl, approval_status: 'approved' } : tl));
      toast.success('Time log approved (Mock)');
    } else {
      await logAction('task_approved', 'task', approvingId);
      setTaskApprovals(prev => prev.map(t => t.id === approvingId ? { ...t, approval_status: 'approved' } : t));
      toast.success('Task approved & locked (Mock)');
    }
    setConfirmApproveOpen(false);
    setApprovingId(null);
  };

  const openReject = (id: string, type: 'time' | 'task') => {
    setRejectingId(id);
    setRejectingType(type);
    setRejectReason('');
    setRejectDialogOpen(true);
  };

  const rejectItem = async () => {
    if (!rejectReason.trim()) { toast.error('Please provide a reason'); return; }
    if (!rejectingId || !user) return;

    // Mock Rejection
    await new Promise(resolve => setTimeout(resolve, 500));

    if (rejectingType === 'time') {
      await logAction('time_log_rejected', 'time_log', rejectingId, { reason: rejectReason });
      setTimeLogs(prev => prev.map(tl => tl.id === rejectingId ? { ...tl, approval_status: 'rejected', rejected_reason: rejectReason } : tl));
    } else {
      await logAction('task_rejected', 'task', rejectingId, { reason: rejectReason });
      setTaskApprovals(prev => prev.map(t => t.id === rejectingId ? { ...t, approval_status: 'rejected' } : t));
    }

    toast.success('Rejected (Mock)');
    setRejectDialogOpen(false);
    setRejectReason('');
    setRejectingId(null);
  };

  const pendingTimeLogs = timeLogs.filter(tl => tl.approval_status === 'pending');
  const pendingTasks = taskApprovals.filter(t => t.approval_status === 'pending');

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-heading font-bold text-foreground">Approvals</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {pendingTimeLogs.length + pendingTasks.length} items pending approval
        </p>
      </div>

      <Tabs defaultValue="time" className="space-y-4">
        <TabsList>
          <TabsTrigger value="time" className="gap-1.5">
            Time Logs
            {pendingTimeLogs.length > 0 && <Badge variant="destructive" className="text-[10px] px-1.5 py-0">{pendingTimeLogs.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="tasks" className="gap-1.5">
            Tasks
            {pendingTasks.length > 0 && <Badge variant="destructive" className="text-[10px] px-1.5 py-0">{pendingTasks.length}</Badge>}
          </TabsTrigger>
        </TabsList>

        {/* Time Log Approvals */}
        <TabsContent value="time">
          <div className="rounded-lg border border-border bg-card divide-y divide-border">
            {timeLogs.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">No time logs to review</div>
            ) : (
              timeLogs.map(tl => (
                <div key={tl.id} className="flex items-center justify-between p-4">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{tl.tasks?.title || 'Unknown task'}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {tl.tasks?.projects?.name} · {(tl.duration_minutes / 60).toFixed(1)}h
                      {tl.notes && ` · ${tl.notes}`}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {new Date(tl.start_time).toLocaleDateString()}
                    </p>
                    {tl.rejected_reason && (
                      <p className="text-xs text-destructive mt-1 flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" /> {tl.rejected_reason}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={`text-[10px] ${statusColors[tl.approval_status] || ''}`}>
                      {tl.approval_status}
                    </Badge>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); openDetails(tl, 'time'); }}>
                      <Eye className="w-4 h-4" />
                    </Button>
                    {canApprove && tl.approval_status === 'pending' && (
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={(e) => { e.stopPropagation(); confirmApprove(tl.id, 'time'); }}>
                          <CheckCircle2 className="w-4 h-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={(e) => { e.stopPropagation(); openReject(tl.id, 'time'); }}>
                          <XCircle className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </TabsContent>

        {/* Task Approvals */}
        <TabsContent value="tasks">
          <div className="rounded-lg border border-border bg-card divide-y divide-border">
            {taskApprovals.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">No tasks require approval</div>
            ) : (
              taskApprovals.map(task => (
                <div key={task.id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">{task.title}</p>
                    <p className="text-xs text-muted-foreground">{task.projects?.name} · {task.priority} priority</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={`text-[10px] ${statusColors[task.approval_status] || ''}`}>
                      {task.approval_status}
                    </Badge>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); openDetails(task, 'task'); }}>
                      <Eye className="w-4 h-4" />
                    </Button>
                    {canApprove && task.approval_status === 'pending' && (
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={(e) => { e.stopPropagation(); confirmApprove(task.id, 'task'); }}>
                          <CheckCircle2 className="w-4 h-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={(e) => { e.stopPropagation(); openReject(task.id, 'task'); }}>
                          <XCircle className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* View Details Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>
              {detailType === 'time' ? 'Time Log Details' : 'Task Details'}
            </DialogTitle>
          </DialogHeader>
          {detailItem && detailType === 'time' && (() => {
            const tl = detailItem as TimeLogApproval;
            return (
              <div className="space-y-4 mt-2">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground text-xs">Task</Label>
                    <p className="text-sm font-medium">{tl.tasks?.title}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Project</Label>
                    <p className="text-sm font-medium">{tl.tasks?.projects?.name}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Duration</Label>
                    <p className="text-sm font-medium">{(tl.duration_minutes / 60).toFixed(1)} hours</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Date</Label>
                    <p className="text-sm font-medium">{new Date(tl.start_time).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Start Time</Label>
                    <p className="text-sm font-medium">{new Date(tl.start_time).toLocaleTimeString()}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">End Time</Label>
                    <p className="text-sm font-medium">{tl.end_time ? new Date(tl.end_time).toLocaleTimeString() : '—'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Stop Reason</Label>
                    <p className="text-sm font-medium capitalize">{tl.stop_reason || '—'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Billable</Label>
                    <p className="text-sm font-medium">{tl.is_billable ? 'Yes' : 'No'}</p>
                  </div>
                </div>
                {tl.notes && (
                  <div>
                    <Label className="text-muted-foreground text-xs">Notes</Label>
                    <p className="text-sm mt-0.5 p-2 rounded bg-muted/40 border border-border">{tl.notes}</p>
                  </div>
                )}
                {tl.stop_comment && (
                  <div>
                    <Label className="text-muted-foreground text-xs">Stop Comment</Label>
                    <p className="text-sm mt-0.5 p-2 rounded bg-muted/40 border border-border">{tl.stop_comment}</p>
                  </div>
                )}
                {tl.rejected_reason && (
                  <div>
                    <Label className="text-muted-foreground text-xs">Rejection Reason</Label>
                    <p className="text-sm mt-0.5 p-2 rounded bg-destructive/5 border border-destructive/20 text-destructive">{tl.rejected_reason}</p>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={`text-[10px] ${statusColors[tl.approval_status] || ''}`}>
                    {tl.approval_status}
                  </Badge>
                </div>
                {canApprove && tl.approval_status === 'pending' && (
                  <div className="flex justify-end gap-2 pt-2 border-t border-border">
                    <Button variant="destructive" size="sm" onClick={(e) => { e.stopPropagation(); setDetailDialogOpen(false); setTimeout(() => openReject(tl.id, 'time'), 150); }}>
                      Reject
                    </Button>
                    <Button variant="default" size="sm" onClick={(e) => { e.stopPropagation(); setDetailDialogOpen(false); setTimeout(() => confirmApprove(tl.id, 'time'), 150); }}>
                      Approve
                    </Button>
                  </div>
                )}
              </div>
            );
          })()}
          {detailItem && detailType === 'task' && (() => {
            const task = detailItem as TaskApproval;
            return (
              <div className="space-y-4 mt-2">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground text-xs">Task</Label>
                    <p className="text-sm font-medium">{task.title}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Project</Label>
                    <p className="text-sm font-medium">{task.projects?.name}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Status</Label>
                    <p className="text-sm font-medium capitalize">{task.status}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Priority</Label>
                    <p className="text-sm font-medium capitalize">{task.priority}</p>
                  </div>
                  {task.estimated_hours && (
                    <div>
                      <Label className="text-muted-foreground text-xs">Estimated Hours</Label>
                      <p className="text-sm font-medium">{task.estimated_hours}h</p>
                    </div>
                  )}
                </div>
                {task.description && (
                  <div>
                    <Label className="text-muted-foreground text-xs">Description</Label>
                    <p className="text-sm mt-0.5 p-2 rounded bg-muted/40 border border-border whitespace-pre-wrap">{task.description}</p>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={`text-[10px] ${statusColors[task.approval_status] || ''}`}>
                    {task.approval_status}
                  </Badge>
                  <Link to={`/projects/${task.project_id}/tasks/${task.id}`} className="text-xs text-primary hover:underline ml-auto">
                    Open full task →
                  </Link>
                </div>
                {canApprove && task.approval_status === 'pending' && (
                  <div className="flex justify-end gap-2 pt-2 border-t border-border">
                    <Button variant="destructive" size="sm" onClick={(e) => { e.stopPropagation(); setDetailDialogOpen(false); setTimeout(() => openReject(task.id, 'task'), 150); }}>
                      Reject
                    </Button>
                    <Button variant="default" size="sm" onClick={(e) => { e.stopPropagation(); setDetailDialogOpen(false); setTimeout(() => confirmApprove(task.id, 'task'), 150); }}>
                      Approve
                    </Button>
                  </div>
                )}
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject — Provide Reason</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Reason *</Label>
              <Textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="Explain why this is being rejected..." rows={3} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
              <Button variant="destructive" onClick={rejectItem}>Reject</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirm Approve Dialog */}
      <AlertDialog open={confirmApproveOpen} onOpenChange={setConfirmApproveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Approval</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to approve this {approvingType === 'time' ? 'time log' : 'task'}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setConfirmApproveOpen(false)}>Cancel</Button>
            <Button onClick={(e) => { e.stopPropagation(); executeApprove(); }}>Approve</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
