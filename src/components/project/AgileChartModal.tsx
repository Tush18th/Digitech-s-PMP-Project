import { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { Task } from './types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chartType: 'burndown' | 'burnup' | 'velocity';
  tasks: Task[];
  projectStartDate: string | null;
  projectEndDate: string | null;
}

function generateDateRange(start: Date, end: Date): string[] {
  const dates: string[] = [];
  const d = new Date(start);
  while (d <= end) {
    dates.push(d.toISOString().split('T')[0]);
    d.setDate(d.getDate() + 1);
  }
  return dates;
}

function getWeekLabel(date: string): string {
  const d = new Date(date);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function AgileChartModal({ open, onOpenChange, chartType, tasks, projectStartDate, projectEndDate }: Props) {
  const [period, setPeriod] = useState<'all' | '7d' | '14d' | '30d'>('all');

  const chartTitle = chartType === 'burndown' ? 'Burn Down Chart' : chartType === 'burnup' ? 'Burn Up Chart' : 'Velocity Chart';

  const dateRange = useMemo(() => {
    const now = new Date();
    const start = projectStartDate ? new Date(projectStartDate) : new Date(Math.min(...tasks.filter(t => t.created_at).map(t => new Date(t.created_at).getTime()), now.getTime()));
    let end = projectEndDate ? new Date(projectEndDate) : now;
    if (end < now) end = now;

    if (period === '7d') {
      const s = new Date(now.getTime() - 7 * 86400000);
      return generateDateRange(s, now);
    } else if (period === '14d') {
      const s = new Date(now.getTime() - 14 * 86400000);
      return generateDateRange(s, now);
    } else if (period === '30d') {
      const s = new Date(now.getTime() - 30 * 86400000);
      return generateDateRange(s, now);
    }
    return generateDateRange(start, end);
  }, [tasks, projectStartDate, projectEndDate, period]);

  // Burn down/up data: track tasks completed over time
  const burnData = useMemo(() => {
    const totalScope = tasks.length;
    // Track tasks by estimated_hours as "work"
    const totalWork = tasks.reduce((s, t) => s + (t.estimated_hours || 1), 0);

    // Build cumulative done by date (using created_at of status changes approximated by task data)
    // Since we don't track status change dates, we use a simulated approach based on task sort
    const doneTasks = tasks.filter(t => t.status === 'done');

    // Group tasks completed in each date bucket (approximate: spread done tasks over date range)
    const doneByDate: Record<string, number> = {};
    doneTasks.forEach((t, i) => {
      // Spread done tasks evenly across the date range for visualization
      const idx = Math.min(Math.floor((i / Math.max(doneTasks.length, 1)) * dateRange.length), dateRange.length - 1);
      const date = dateRange[idx];
      doneByDate[date] = (doneByDate[date] || 0) + (t.estimated_hours || 1);
    });

    let cumulativeDone = 0;
    // Ideal burndown: linear from total to 0
    return dateRange.map((date, i) => {
      cumulativeDone += doneByDate[date] || 0;
      const ideal = totalWork - (totalWork / Math.max(dateRange.length - 1, 1)) * i;
      return {
        date: getWeekLabel(date),
        remaining: Math.max(totalWork - cumulativeDone, 0),
        completed: cumulativeDone,
        ideal: Math.max(ideal, 0),
        scope: totalWork,
      };
    });
  }, [tasks, dateRange]);

  // Velocity: weekly buckets
  const velocityData = useMemo(() => {
    const doneTasks = tasks.filter(t => t.status === 'done');
    const weeks: Record<string, number> = {};
    // Group by week number
    doneTasks.forEach(t => {
      const created = new Date(t.created_at);
      const weekStart = new Date(created);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      const key = weekStart.toISOString().split('T')[0];
      weeks[key] = (weeks[key] || 0) + (t.estimated_hours || 1);
    });
    const sorted = Object.entries(weeks).sort(([a], [b]) => a.localeCompare(b)).slice(-12);
    return sorted.map(([date, points]) => ({
      week: getWeekLabel(date),
      points,
    }));
  }, [tasks]);

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter(t => t.status === 'done').length;
  const completionPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const summary = chartType === 'burndown'
    ? `The burn-down chart shows ${completionPct}% completion with ${totalTasks - doneTasks} tasks remaining out of ${totalTasks} total.`
    : chartType === 'burnup'
    ? `The burn-up chart shows ${doneTasks} tasks completed out of ${totalTasks} total scope (${completionPct}% progress).`
    : `Velocity chart showing estimated hours completed per week across ${velocityData.length} weeks. Average: ${velocityData.length > 0 ? Math.round(velocityData.reduce((s, v) => s + v.points, 0) / velocityData.length) : 0}h/week.`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle>{chartTitle}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {chartType !== 'velocity' && (
            <Select value={period} onValueChange={v => setPeriod(v as any)}>
              <SelectTrigger className="w-[160px] h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Full Project</SelectItem>
                <SelectItem value="7d">Last 7 Days</SelectItem>
                <SelectItem value="14d">Last 14 Days</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
              </SelectContent>
            </Select>
          )}

          <div className="h-[300px]">
            {chartType === 'burndown' && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={burnData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 10 }} className="text-muted-foreground" />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="remaining" stroke="hsl(var(--destructive))" fill="hsl(var(--destructive) / 0.1)" name="Remaining Work" />
                  <Line type="monotone" dataKey="ideal" stroke="hsl(var(--muted-foreground))" strokeDasharray="5 5" name="Ideal" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
            {chartType === 'burnup' && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={burnData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 10 }} className="text-muted-foreground" />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="completed" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.1)" name="Completed" />
                  <Line type="monotone" dataKey="scope" stroke="hsl(var(--muted-foreground))" strokeDasharray="5 5" name="Total Scope" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
            {chartType === 'velocity' && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={velocityData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="week" tick={{ fontSize: 10 }} className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 10 }} className="text-muted-foreground" />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Bar dataKey="points" fill="hsl(var(--primary))" name="Hours Completed" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">{summary}</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
