import { useState, useEffect } from 'react';
import { BarChart3, Loader2, Download } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const COLORS = ['hsl(215, 98%, 52%)', 'hsl(152, 69%, 41%)', 'hsl(38, 92%, 50%)', 'hsl(280, 60%, 55%)', 'hsl(340, 75%, 55%)', 'hsl(200, 70%, 50%)', 'hsl(24, 100%, 50%)'];

const STOP_REASON_LABELS: Record<string, string> = {
  break: 'Break',
  meeting: 'Meeting',
  blocked: 'Blocked',
  switched_task: 'Switched Task',
  end_of_day: 'End of Day',
  personal: 'Personal',
  other: 'Other',
};

interface ProjectReport {
  name: string;
  totalTasks: number;
  doneTasks: number;
  totalHours: number;
  estimatedHours: number;
}

interface TimeByUser {
  name: string;
  hours: number;
}

interface AttendanceSummary {
  date: string;
  count: number;
  lateCount: number;
  avgHours: number;
}

interface ApprovalStat {
  status: string;
  count: number;
}

interface StopReasonStat {
  reason: string;
  count: number;
  totalMinutes: number;
}

export default function Reports() {
  const { hasRole } = useAuth();
  const [projectReports, setProjectReports] = useState<ProjectReport[]>([]);
  const [timeByUser, setTimeByUser] = useState<TimeByUser[]>([]);
  const [attendanceSummary, setAttendanceSummary] = useState<AttendanceSummary[]>([]);
  const [approvalStats, setApprovalStats] = useState<ApprovalStat[]>([]);
  const [stopReasonStats, setStopReasonStats] = useState<StopReasonStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('30');

  useEffect(() => {
    const fetchReports = async () => {
      setLoading(true);

      // Mock data
      await new Promise(resolve => setTimeout(resolve, 800));

      const mockProjects = [
        { id: 'p1', name: 'Website Redesign' },
        { id: 'p2', name: 'Mobile App Launch' },
      ];

      const mockTasks = [
        { id: 't1', project_id: 'p1', status: 'done', estimated_hours: 20 },
        { id: 't2', project_id: 'p1', status: 'in_progress', estimated_hours: 15 },
        { id: 't3', project_id: 'p2', status: 'todo', estimated_hours: 30 },
      ];

      const mockTimeLogs = [
        { user_id: 'u1', duration_minutes: 120, approval_status: 'approved', stop_reason: 'end_of_day', tasks: { project_id: 'p1' } },
        { user_id: 'u2', duration_minutes: 180, approval_status: 'pending', stop_reason: 'break', tasks: { project_id: 'p2' } },
      ];

      const mockAttendance = [
        { date: new Date().toISOString().split('T')[0], total_hours: 8, is_late: false, user_id: 'u1' },
      ];

      const mockProfiles = [
        { user_id: 'u1', full_name: 'John Doe' },
        { user_id: 'u2', full_name: 'Jane Smith' },
      ];

      const projects = mockProjects;
      const tasks = mockTasks;
      const timeLogs = mockTimeLogs;
      const attendance = mockAttendance;
      const profiles = mockProfiles;

      // Project progress
      const projReport: ProjectReport[] = projects.map((p: any) => {
        const pTasks = tasks.filter((t: any) => t.project_id === p.id);
        const pTime = timeLogs.filter((tl: any) => (tl.tasks as any)?.project_id === p.id);
        return {
          name: p.name.length > 15 ? p.name.slice(0, 15) + '…' : p.name,
          totalTasks: pTasks.length,
          doneTasks: pTasks.filter((t: any) => t.status === 'done').length,
          totalHours: Math.round(pTime.reduce((sum: number, tl: any) => sum + (tl.duration_minutes || 0) / 60, 0) * 10) / 10,
          estimatedHours: pTasks.reduce((sum: number, t: any) => sum + (t.estimated_hours || 0), 0),
        };
      });
      setProjectReports(projReport);

      // Time by user
      const userTimeMap: Record<string, number> = {};
      timeLogs.forEach((tl: any) => {
        userTimeMap[tl.user_id] = (userTimeMap[tl.user_id] || 0) + (tl.duration_minutes || 0) / 60;
      });
      const userTime = Object.entries(userTimeMap).map(([uid, hours]) => ({
        name: profiles.find((p: any) => p.user_id === uid)?.full_name || 'Unknown',
        hours: Math.round(hours * 10) / 10,
      })).sort((a, b) => b.hours - a.hours);
      setTimeByUser(userTime);

      // Attendance summary (by day of week)
      const dayMap: Record<string, { count: number; late: number; hours: number }> = {};
      attendance.forEach((a: any) => {
        const day = new Date(a.date).toLocaleDateString(undefined, { weekday: 'short' });
        if (!dayMap[day]) dayMap[day] = { count: 0, late: 0, hours: 0 };
        dayMap[day].count++;
        if (a.is_late) dayMap[day].late++;
        dayMap[day].hours += a.total_hours || 0;
      });
      const attSummary = Object.entries(dayMap).map(([date, data]) => ({
        date,
        count: data.count,
        lateCount: data.late,
        avgHours: Math.round((data.hours / data.count) * 10) / 10,
      }));
      setAttendanceSummary(attSummary);

      // Approval stats
      const approvalMap: Record<string, number> = {};
      timeLogs.forEach((tl: any) => {
        approvalMap[tl.approval_status] = (approvalMap[tl.approval_status] || 0) + 1;
      });
      setApprovalStats(Object.entries(approvalMap).map(([status, count]) => ({ status, count })));

      // Stop reason stats
      const stopMap: Record<string, { count: number; totalMinutes: number }> = {};
      timeLogs.forEach((tl: any) => {
        const reason = tl.stop_reason || 'none';
        if (!stopMap[reason]) stopMap[reason] = { count: 0, totalMinutes: 0 };
        stopMap[reason].count++;
        stopMap[reason].totalMinutes += tl.duration_minutes || 0;
      });
      const stopStats = Object.entries(stopMap)
        .filter(([reason]) => reason !== 'none')
        .map(([reason, data]) => ({
          reason: STOP_REASON_LABELS[reason] || reason,
          count: data.count,
          totalMinutes: data.totalMinutes,
        }))
        .sort((a, b) => b.count - a.count);
      setStopReasonStats(stopStats);

      setLoading(false);
    };
    fetchReports();
  }, [period]);

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Reports & Analytics</h1>
          <p className="text-muted-foreground text-sm mt-1">Project analytics, time reports, and team summaries</p>
        </div>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="projects" className="space-y-6">
        <TabsList>
          <TabsTrigger value="projects">Project Progress</TabsTrigger>
          <TabsTrigger value="time">Time Analysis</TabsTrigger>
          <TabsTrigger value="stopreasons">Stop Reasons</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="approvals">Approvals</TabsTrigger>
        </TabsList>

        {/* Project Progress */}
        <TabsContent value="projects">
          <div className="grid gap-6">
            <div className="rounded-lg border border-border bg-card p-5">
              <h3 className="font-heading font-semibold text-foreground mb-4">Estimated vs Actual Hours</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={projectReports}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(210, 15%, 91%)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="estimatedHours" name="Estimated" fill="hsl(215, 95%, 85%)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="totalHours" name="Actual" fill="hsl(215, 98%, 52%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-lg border border-border bg-card p-5">
              <h3 className="font-heading font-semibold text-foreground mb-4">Task Completion</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={projectReports}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(210, 15%, 91%)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="totalTasks" name="Total" fill="hsl(210, 15%, 85%)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="doneTasks" name="Done" fill="hsl(152, 69%, 41%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </TabsContent>

        {/* Time Analysis */}
        <TabsContent value="time">
          <div className="rounded-lg border border-border bg-card p-5">
            <h3 className="font-heading font-semibold text-foreground mb-4">Hours by Team Member</h3>
            {timeByUser.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No time data for this period</p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={timeByUser} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(210, 15%, 91%)" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={120} />
                  <Tooltip />
                  <Bar dataKey="hours" name="Hours" fill="hsl(215, 98%, 52%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </TabsContent>

        {/* Stop Reasons */}
        <TabsContent value="stopreasons">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-border bg-card p-5">
              <h3 className="font-heading font-semibold text-foreground mb-4">Stop Reason Breakdown</h3>
              {stopReasonStats.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No stop reason data</p>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={stopReasonStats} dataKey="count" nameKey="reason" cx="50%" cy="50%" outerRadius={90} label>
                      {stopReasonStats.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="rounded-lg border border-border bg-card p-5">
              <h3 className="font-heading font-semibold text-foreground mb-4">Time by Stop Reason</h3>
              {stopReasonStats.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No data available</p>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={stopReasonStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(210, 15%, 91%)" />
                    <XAxis dataKey="reason" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(value: number) => [`${Math.round(value / 60 * 10) / 10}h`, 'Hours']} />
                    <Bar dataKey="totalMinutes" name="Minutes" fill="hsl(215, 98%, 52%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="lg:col-span-2 rounded-lg border border-border bg-card p-5">
              <h3 className="font-heading font-semibold text-foreground mb-4">Summary</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {stopReasonStats.map((stat, i) => (
                  <div key={stat.reason} className="p-3 rounded-md bg-muted/40 border border-border">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                      <span className="text-xs font-medium text-foreground">{stat.reason}</span>
                    </div>
                    <p className="text-lg font-heading font-bold text-foreground">{stat.count}</p>
                    <p className="text-[11px] text-muted-foreground">{Math.round(stat.totalMinutes / 60 * 10) / 10}h total</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Attendance */}
        <TabsContent value="attendance">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-border bg-card p-5">
              <h3 className="font-heading font-semibold text-foreground mb-4">Check-ins by Day</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={attendanceSummary}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(210, 15%, 91%)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Check-ins" fill="hsl(215, 98%, 52%)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="lateCount" name="Late" fill="hsl(38, 92%, 50%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-lg border border-border bg-card p-5">
              <h3 className="font-heading font-semibold text-foreground mb-4">Avg Hours per Day</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={attendanceSummary}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(210, 15%, 91%)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="avgHours" name="Avg Hours" fill="hsl(152, 69%, 41%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </TabsContent>

        {/* Approvals */}
        <TabsContent value="approvals">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-border bg-card p-5">
              <h3 className="font-heading font-semibold text-foreground mb-4">Time Log Approval Status</h3>
              {approvalStats.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No approval data</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie data={approvalStats} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={80} label>
                      {approvalStats.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="rounded-lg border border-border bg-card p-5">
              <h3 className="font-heading font-semibold text-foreground mb-4">Summary</h3>
              <div className="space-y-3">
                {approvalStats.map(stat => (
                  <div key={stat.status} className="flex items-center justify-between p-3 rounded-md bg-muted/40">
                    <span className="text-sm font-medium text-foreground capitalize">{stat.status}</span>
                    <span className="text-sm font-heading font-bold text-foreground">{stat.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
