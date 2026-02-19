import { useState, useEffect } from 'react';
import { Clock, Loader2 } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Badge } from '@/components/ui/badge';

interface TimeLog {
  id: string;
  start_time: string;
  end_time: string | null;
  duration_minutes: number;
  notes: string;
  approval_status: string;
  rejected_reason: string | null;
  stop_reason: string | null;
  stop_comment: string | null;
  tasks: { title: string; projects: { name: string } | null } | null;
}

const statusColors: Record<string, string> = {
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

export default function TimeLogs() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<TimeLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchLogs = async () => {
      // Mock data
      const mockLogs: TimeLog[] = [
        {
          id: '1',
          start_time: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
          end_time: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
          duration_minutes: 60,
          notes: 'Working on frontend components',
          approval_status: 'approved',
          rejected_reason: null,
          stop_reason: 'break',
          stop_comment: 'Lunch break',
          tasks: { title: 'Frontend Refactor', projects: { name: 'Website Redesign' } }
        },
        {
          id: '2',
          start_time: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
          end_time: null,
          duration_minutes: 30, // Running
          notes: 'Debugging API issues',
          approval_status: 'pending',
          rejected_reason: null,
          stop_reason: null,
          stop_comment: null,
          tasks: { title: 'API Integration', projects: { name: 'Mobile App' } }
        }
      ];

      setLogs(mockLogs);
      setLoading(false);
    };
    fetchLogs();
  }, [user]);

  const totalMinutes = logs.reduce((sum, l) => sum + (l.duration_minutes || 0), 0);
  const approvedMinutes = logs.filter(l => l.approval_status === 'approved').reduce((sum, l) => sum + (l.duration_minutes || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-heading font-bold text-foreground">Time Logs</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {logs.length} entries · {(totalMinutes / 60).toFixed(1)} total hours · {(approvedMinutes / 60).toFixed(1)}h approved (billable)
        </p>
      </div>

      {logs.length === 0 ? (
        <div className="text-center py-16">
          <Clock className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <h3 className="text-lg font-heading font-semibold text-foreground mb-1">No time logs</h3>
          <p className="text-sm text-muted-foreground">Start a timer on a task to begin logging time</p>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card divide-y divide-border">
          {logs.map(log => (
            <div key={log.id} className="flex items-start justify-between p-4">
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">{log.tasks?.title || 'Unknown task'}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {log.tasks?.projects?.name || 'Unknown project'}
                  {log.notes && ` · ${log.notes}`}
                </p>
                {log.stop_reason && (
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <Badge variant="outline" className="text-[9px]">{stopReasonLabels[log.stop_reason] || log.stop_reason}</Badge>
                    {log.stop_comment && <span className="text-[10px] text-muted-foreground">{log.stop_comment}</span>}
                  </div>
                )}
                {log.rejected_reason && (
                  <p className="text-xs text-destructive mt-1">Rejected: {log.rejected_reason}</p>
                )}
                {!log.end_time && (
                  <Badge variant="outline" className="text-[9px] bg-success/10 text-success mt-1.5 animate-pulse">Running</Badge>
                )}
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="outline" className={`text-[10px] ${statusColors[log.approval_status] || ''}`}>
                  {log.approval_status}
                </Badge>
                <div className="text-right">
                  <p className="text-sm font-medium text-foreground">{(log.duration_minutes / 60).toFixed(1)}h</p>
                  <p className="text-[11px] text-muted-foreground">
                    {new Date(log.start_time).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
