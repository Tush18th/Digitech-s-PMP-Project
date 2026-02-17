import { useState, useEffect } from 'react';
import { DollarSign, TrendingDown, Clock, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface Props {
  projectId: string;
  projectName: string;
  budget: number | null;
  hourlyRate: number;
  currency: string;
}

export default function ClientFinancialDashboard({ projectId, projectName, budget, hourlyRate, currency }: Props) {
  const { hasRole } = useAuth();
  const isClient = hasRole('client');
  const [loading, setLoading] = useState(true);
  const [totalCost, setTotalCost] = useState(0);
  const [weeklyData, setWeeklyData] = useState<{ week: string; cost: number; cumulative: number }[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const { data: tasks } = await supabase.from('tasks').select('id').eq('project_id', projectId);
      const taskIds = (tasks || []).map(t => t.id);

      let logs: any[] = [];
      if (taskIds.length > 0) {
        const { data } = await supabase.from('time_logs').select('duration_minutes, start_time').in('task_id', taskIds).not('end_time', 'is', null);
        logs = data || [];
      }

      const totalMin = logs.reduce((s, l) => s + (l.duration_minutes || 0), 0);
      const cost = (totalMin / 60) * hourlyRate;
      setTotalCost(cost);

      const buckets: Record<string, number> = {};
      logs.forEach(l => {
        const d = new Date(l.start_time);
        const weekStart = new Date(d);
        weekStart.setDate(d.getDate() - d.getDay());
        const key = weekStart.toISOString().split('T')[0];
        buckets[key] = (buckets[key] || 0) + ((l.duration_minutes || 0) / 60) * hourlyRate;
      });

      const sorted = Object.entries(buckets).sort(([a], [b]) => a.localeCompare(b));
      let cum = 0;
      setWeeklyData(sorted.map(([week, cost]) => {
        cum += cost;
        return { week: new Date(week).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), cost: Math.round(cost), cumulative: Math.round(cum) };
      }));

      setLoading(false);
    };
    fetchData();
  }, [projectId, hourlyRate]);

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  const remaining = (budget || 0) - totalCost;
  const burnPct = budget && budget > 0 ? Math.min(Math.round((totalCost / budget) * 100), 150) : 0;
  const weeklyBurn = weeklyData.length > 0 ? weeklyData.reduce((s, w) => s + w.cost, 0) / weeklyData.length : 0;

  const forecastData = budget && budget > 0 ? weeklyData.map((w, i) => ({
    ...w,
    budget: budget,
    forecast: Math.round(totalCost + weeklyBurn * (i + 1)),
  })) : weeklyData;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="w-4 h-4 text-primary" />
              <span className="text-xs font-medium text-muted-foreground">Total Budget</span>
            </div>
            <p className="text-2xl font-heading font-bold text-foreground">
              {budget ? `${currency} ${budget.toLocaleString()}` : 'Not set'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingDown className="w-4 h-4 text-warning" />
              <span className="text-xs font-medium text-muted-foreground">Budget Consumed</span>
            </div>
            <p className="text-2xl font-heading font-bold text-foreground">{currency} {totalCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
            {budget && budget > 0 && (
              <>
                <Progress value={Math.min(burnPct, 100)} className="mt-2 h-1.5" />
                <p className="text-xs text-muted-foreground mt-1">{burnPct}% used</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-success" />
              <span className="text-xs font-medium text-muted-foreground">Remaining</span>
            </div>
            <p className={`text-2xl font-heading font-bold ${remaining < 0 ? 'text-destructive' : 'text-foreground'}`}>
              {budget ? `${currency} ${remaining.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : '—'}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Burn: ~{currency} {weeklyBurn.toLocaleString(undefined, { maximumFractionDigits: 0 })}/week
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Budget Burn-Down Chart */}
      {weeklyData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Budget Burn-Down</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={forecastData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="week" tick={{ fontSize: 10 }} className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 10 }} className="text-muted-foreground" />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(value: number) => `${currency} ${value.toLocaleString()}`} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="cumulative" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.1)" name="Spent" />
                  {budget && budget > 0 && (
                    <Line type="monotone" dataKey="budget" stroke="hsl(var(--muted-foreground))" strokeDasharray="5 5" name="Budget" dot={false} />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Cost per Week */}
      {weeklyData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Weekly Cost</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="week" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(value: number) => `${currency} ${value}`} />
                  <Line type="monotone" dataKey="cost" stroke="hsl(var(--warning))" name="Weekly Cost" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {isClient && (
        <p className="text-xs text-muted-foreground text-center">
          Financial data is shown at project level. Individual rates and user costs are not visible.
        </p>
      )}
    </div>
  );
}
