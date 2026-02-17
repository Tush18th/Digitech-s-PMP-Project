import { useState, useEffect, useMemo } from 'react';
import { AlertTriangle, DollarSign, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

interface Props {
  projectId: string;
  budget: number | null;
  hourlyRate: number;
}

export default function BudgetAlertBanner({ projectId, budget, hourlyRate }: Props) {
  const [totalCost, setTotalCost] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!budget || budget <= 0) { setLoading(false); return; }
    const fetchCost = async () => {
      // Get approved time logs for this project's tasks
      const { data: tasks } = await supabase
        .from('tasks')
        .select('id')
        .eq('project_id', projectId);

      if (!tasks || tasks.length === 0) { setLoading(false); return; }

      const taskIds = tasks.map(t => t.id);
      const { data: logs } = await supabase
        .from('time_logs')
        .select('duration_minutes, task_id')
        .in('task_id', taskIds)
        .not('end_time', 'is', null);

      const totalMinutes = (logs || []).reduce((s: number, l: any) => s + (l.duration_minutes || 0), 0);
      setTotalCost((totalMinutes / 60) * hourlyRate);
      setLoading(false);
    };
    fetchCost();
  }, [projectId, budget, hourlyRate]);

  if (!budget || budget <= 0 || loading || dismissed) return null;

  const burnPct = Math.min(Math.round((totalCost / budget) * 100), 150);
  const remaining = budget - totalCost;

  // Determine alert level
  let alertLevel: 'none' | 'info' | 'warning' | 'danger' | 'exceeded' = 'none';
  if (burnPct >= 100) alertLevel = 'exceeded';
  else if (burnPct >= 90) alertLevel = 'danger';
  else if (burnPct >= 75) alertLevel = 'warning';
  else if (burnPct >= 50) alertLevel = 'info';

  if (alertLevel === 'none') return null;

  const colors = {
    info: 'border-primary/30 bg-primary/5 text-primary',
    warning: 'border-warning/30 bg-warning/5 text-warning',
    danger: 'border-destructive/30 bg-destructive/5 text-destructive',
    exceeded: 'border-destructive/50 bg-destructive/10 text-destructive',
  };

  const messages = {
    info: `This project has consumed ${burnPct}% of its allocated budget.`,
    warning: `Budget alert: ${burnPct}% consumed. Please review upcoming tasks and resource allocation.`,
    danger: `Critical: ${burnPct}% of budget consumed. Immediate review recommended.`,
    exceeded: `Budget exceeded! ${burnPct}% consumed ($${totalCost.toFixed(0)} of $${budget.toFixed(0)}).`,
  };

  return (
    <div className={`p-3 rounded-lg border flex items-center justify-between gap-3 ${colors[alertLevel]}`}>
      <div className="flex items-center gap-3 flex-1">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <div className="flex-1">
          <p className="text-sm font-medium">{messages[alertLevel]}</p>
          <div className="flex items-center gap-3 mt-1.5">
            <Progress value={Math.min(burnPct, 100)} className="h-1.5 flex-1 max-w-[200px]" />
            <span className="text-xs">${totalCost.toFixed(0)} / ${budget.toFixed(0)}</span>
            {remaining > 0 && <span className="text-xs opacity-70">(${remaining.toFixed(0)} remaining)</span>}
          </div>
        </div>
      </div>
      <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => setDismissed(true)}>
        <X className="w-3 h-3" />
      </Button>
    </div>
  );
}
