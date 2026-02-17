import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Timer, ExternalLink } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAttendance } from '@/hooks/useAttendance';

interface TimerTaskInfo {
  taskTitle: string;
  projectName: string;
  projectId: string;
  taskId: string;
  startTime: string;
}

export default function ActiveTimerBar() {
  const { activeTimerTaskId, activeTimerLogId } = useAttendance();
  const [info, setInfo] = useState<TimerTaskInfo | null>(null);
  const [elapsed, setElapsed] = useState('00:00:00');

  useEffect(() => {
    if (!activeTimerTaskId || !activeTimerLogId) { setInfo(null); return; }

    const fetchInfo = async () => {
      const [logRes, taskRes] = await Promise.all([
        supabase.from('time_logs').select('start_time').eq('id', activeTimerLogId).maybeSingle(),
        supabase.from('tasks').select('id, title, project_id, projects(name)').eq('id', activeTimerTaskId).maybeSingle(),
      ]);

      if (taskRes.data && logRes.data) {
        const t = taskRes.data as any;
        setInfo({
          taskTitle: t.title,
          projectName: t.projects?.name || '',
          projectId: t.project_id,
          taskId: t.id,
          startTime: logRes.data.start_time,
        });
      }
    };
    fetchInfo();
  }, [activeTimerTaskId, activeTimerLogId]);

  useEffect(() => {
    if (!info?.startTime) return;
    const tick = () => {
      const ms = Date.now() - new Date(info.startTime).getTime();
      const s = Math.floor(ms / 1000);
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = s % 60;
      setElapsed(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [info?.startTime]);

  if (!info) return null;

  return (
    <div className="bg-success/10 border-b border-success/20 px-5 py-2 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <Timer className="w-4 h-4 text-success animate-pulse" />
        <span className="text-sm font-mono font-semibold text-success">{elapsed}</span>
        <span className="text-xs text-muted-foreground">•</span>
        <span className="text-xs text-muted-foreground">{info.projectName}</span>
        <span className="text-xs font-medium text-foreground truncate max-w-[300px]">{info.taskTitle}</span>
      </div>
      <Link
        to={`/projects/${info.projectId}/tasks/${info.taskId}`}
        className="flex items-center gap-1 text-xs text-primary hover:underline"
      >
        Go to task <ExternalLink className="w-3 h-3" />
      </Link>
    </div>
  );
}
