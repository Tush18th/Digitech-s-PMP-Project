import { useState, useEffect, useMemo } from 'react';
import { Loader2, Users, ChevronLeft, ChevronRight } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { format, startOfWeek, addWeeks, addDays, isWithinInterval, parseISO } from 'date-fns';

interface Profile { user_id: string; full_name: string; }
interface Task { id: string; assigned_to: string | null; estimated_hours: number | null; start_date: string | null; due_date: string | null; status: string; }
interface TimeLog { user_id: string; duration_minutes: number | null; start_time: string; task_id: string; }

const WEEKLY_CAPACITY = 40;

export default function ResourceCapacity() {
  const { hasRole } = useAuth();
  const canView = hasRole('admin') || hasRole('manager');
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [weekOffset, setWeekOffset] = useState(0);

  useEffect(() => {
    if (!canView) { setLoading(false); return; }
    const fetch = async () => {
      // Mock data
      await new Promise(resolve => setTimeout(resolve, 800));

      const mockProfiles: Profile[] = [
        { user_id: 'u1', full_name: 'John Doe' },
        { user_id: 'u2', full_name: 'Jane Smith' },
        { user_id: 'u3', full_name: 'Mike Johnson' },
      ];

      const mockTasks: Task[] = [
        { id: 't1', assigned_to: 'u1', estimated_hours: 20, start_date: format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'), due_date: format(addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), 4), 'yyyy-MM-dd'), status: 'in_progress' },
        { id: 't2', assigned_to: 'u2', estimated_hours: 10, start_date: format(addWeeks(new Date(), 1), 'yyyy-MM-dd'), due_date: format(addDays(addWeeks(new Date(), 1), 2), 'yyyy-MM-dd'), status: 'todo' },
        { id: 't3', assigned_to: 'u3', estimated_hours: 45, start_date: format(new Date(), 'yyyy-MM-dd'), due_date: format(addDays(new Date(), 6), 'yyyy-MM-dd'), status: 'in_progress' },
      ];

      const mockTimeLogs: TimeLog[] = [
        { user_id: 'u1', duration_minutes: 120, start_time: new Date().toISOString(), task_id: 't1' },
      ];

      setProfiles(mockProfiles);
      setTasks(mockTasks);
      setTimeLogs(mockTimeLogs);
      setLoading(false);
    };
    fetch();
  }, [canView]);

  const weeks = useMemo(() => {
    const base = startOfWeek(addWeeks(new Date(), weekOffset), { weekStartsOn: 1 });
    return Array.from({ length: 6 }, (_, i) => {
      const start = addWeeks(base, i);
      const end = addDays(start, 6);
      return { start, end, label: format(start, 'MMM d') };
    });
  }, [weekOffset]);

  const usersWithLoad = useMemo(() => {
    // Only show users who have at least one task assigned
    const assignedUserIds = new Set(tasks.map(t => t.assigned_to).filter(Boolean));
    return profiles
      .filter(p => assignedUserIds.has(p.user_id))
      .map(profile => {
        const userTasks = tasks.filter(t => t.assigned_to === profile.user_id && t.status !== 'done');
        const weeklyLoad = weeks.map(week => {
          // Estimated hours for tasks overlapping this week
          let allocated = 0;
          userTasks.forEach(t => {
            if (!t.start_date || !t.due_date) {
              // No date range: spread evenly — count if task exists
              allocated += (t.estimated_hours || 0) / 4; // rough weekly estimate
              return;
            }
            const tStart = parseISO(t.start_date);
            const tEnd = parseISO(t.due_date);
            const overlap = tStart <= week.end && tEnd >= week.start;
            if (overlap) {
              const totalWeeks = Math.max(1, Math.ceil((tEnd.getTime() - tStart.getTime()) / (7 * 86400000)));
              allocated += (t.estimated_hours || 0) / totalWeeks;
            }
          });

          // Actual logged hours in this week
          const logged = timeLogs
            .filter(tl => tl.user_id === profile.user_id && isWithinInterval(parseISO(tl.start_time), { start: week.start, end: week.end }))
            .reduce((s, tl) => s + (tl.duration_minutes || 0), 0) / 60;

          return { allocated: Math.round(allocated * 10) / 10, logged: Math.round(logged * 10) / 10 };
        });
        return { ...profile, weeklyLoad };
      });
  }, [profiles, tasks, timeLogs, weeks]);

  const capacityColor = (hours: number) => {
    const pct = hours / WEEKLY_CAPACITY;
    if (pct > 1) return 'bg-destructive/20 text-destructive';
    if (pct > 0.8) return 'bg-warning/20 text-warning';
    if (pct > 0) return 'bg-success/20 text-success';
    return 'bg-muted text-muted-foreground';
  };

  if (!canView) {
    return (
      <div className="p-6 text-center">
        <Users className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
        <h3 className="text-lg font-heading font-semibold text-foreground mb-1">Access Restricted</h3>
        <p className="text-sm text-muted-foreground">Resource Capacity is available for Admins and Managers</p>
      </div>
    );
  }

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="p-6 max-w-full mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Resource Capacity</h1>
          <p className="text-sm text-muted-foreground mt-1">{usersWithLoad.length} team members · {WEEKLY_CAPACITY}h weekly capacity</p>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" onClick={() => setWeekOffset(o => o - 2)}><ChevronLeft className="w-4 h-4" /></Button>
          <Button variant="outline" size="sm" onClick={() => setWeekOffset(0)}>Today</Button>
          <Button variant="outline" size="icon" onClick={() => setWeekOffset(o => o + 2)}><ChevronRight className="w-4 h-4" /></Button>
        </div>
      </div>

      <div className="flex items-center gap-4 mb-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-success/20 border border-success/30" />Available</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-warning/20 border border-warning/30" />Near capacity</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-destructive/20 border border-destructive/30" />Over-allocated</span>
      </div>

      {usersWithLoad.length === 0 ? (
        <div className="text-center py-16">
          <Users className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">No team members with assigned tasks</p>
        </div>
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3 font-medium text-muted-foreground sticky left-0 bg-card min-w-[160px]">Team Member</th>
                  {weeks.map((w, i) => (
                    <th key={i} className="p-3 text-center font-medium text-muted-foreground min-w-[100px]">{w.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {usersWithLoad.map(u => (
                  <tr key={u.user_id} className="border-b last:border-0">
                    <td className="p-3 font-medium text-foreground sticky left-0 bg-card">{u.full_name || 'Unknown'}</td>
                    {u.weeklyLoad.map((wl, i) => (
                      <td key={i} className="p-3 text-center">
                        <div className={`inline-flex flex-col items-center rounded-md px-2.5 py-1.5 ${capacityColor(wl.allocated)}`}>
                          <span className="font-semibold text-xs">{wl.allocated}h</span>
                          {wl.logged > 0 && <span className="text-[10px] opacity-70">{wl.logged}h logged</span>}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
