import { useState, useMemo, useEffect } from 'react';
import { format } from 'date-fns';
import { calculateWeightedProgress, calculateFlexibleProgress, getAutoProjectStatus, isTaskOverdue } from '@/lib/taskAutomation';
import { CheckCircle2, Clock, AlertTriangle, Target, Activity, TrendingUp, TrendingDown, BarChart3, Zap, Receipt, DollarSign, CreditCard, ChevronDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
// import { supabase } from '@/integrations/supabase/client';
import type { Project, Task, ProjectRisk, Member } from './types';
import AgileChartModal from './AgileChartModal';
import BudgetAlertBanner from './BudgetAlertBanner';
import BudgetPredictionCard from './BudgetPredictionCard';

interface MilestoneData {
  id: string;
  name: string;
  completion_percentage: number;
  approval_status: string;
  amount: number | null;
  status: string;
}

interface InvoiceStats {
  total: number;
  paid: number;
  pending: number;
  overdue: number;
  count: number;
  paidCount: number;
}

interface Props {
  project: Project;
  tasks: Task[];
  risks: ProjectRisk[];
  members: Member[];
}

export default function ProjectSummary({ project, tasks, risks, members }: Props) {
  const [chartOpen, setChartOpen] = useState(false);
  const [chartType, setChartType] = useState<'burndown' | 'burnup' | 'velocity'>('burndown');
  const [projectMilestones, setProjectMilestones] = useState<MilestoneData[]>([]);
  const [invoiceStats, setInvoiceStats] = useState<InvoiceStats>({ total: 0, paid: 0, pending: 0, overdue: 0, count: 0, paidCount: 0 });

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    const fetchSummaryData = async () => {
      // Mock data
      await new Promise(resolve => setTimeout(resolve, 500));

      const mockMilestones: MilestoneData[] = [
        { id: '1', name: 'Phase 1', completion_percentage: 100, approval_status: 'approved', amount: 5000, status: 'completed' },
        { id: '2', name: 'Phase 2', completion_percentage: 50, approval_status: 'pending', amount: 7000, status: 'in_progress' },
      ];

      const mockInvoices = [
        { id: '1', status: 'paid', total_amount: 5000, due_date: '2023-01-15' },
        { id: '2', status: 'sent', total_amount: 3500, due_date: '2023-06-15' },
        { id: '3', status: 'overdue', total_amount: 2000, due_date: '2022-12-01' },
      ];

      setProjectMilestones(mockMilestones);
      const invs = mockInvoices;
      const resolved = invs.map(i => {
        if (i.due_date && i.due_date < today && ['generated', 'sent'].includes(i.status)) return { ...i, status: 'overdue' };
        return i;
      });
      setInvoiceStats({
        total: resolved.reduce((s, i) => s + i.total_amount, 0),
        paid: resolved.filter(i => i.status === 'paid').reduce((s, i) => s + i.total_amount, 0),
        pending: resolved.filter(i => ['generated', 'sent'].includes(i.status)).reduce((s, i) => s + i.total_amount, 0),
        overdue: resolved.filter(i => i.status === 'overdue').reduce((s, i) => s + i.total_amount, 0),
        count: resolved.length,
        paidCount: resolved.filter(i => i.status === 'paid').length,
      });
    };
    fetchSummaryData();
  }, [project.id]);

  const openChart = (type: 'burndown' | 'burnup' | 'velocity') => {
    setChartType(type);
    setChartOpen(true);
  };

  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter(t => t.status === 'done').length;
    const milestones = tasks.filter(t => t.is_milestone);
    const milestonesDone = milestones.filter(t => t.status === 'done').length;
    const totalEstimated = tasks.reduce((s, t) => s + (t.estimated_hours || 0), 0);
    const inProgress = tasks.filter(t => t.status === 'in_progress').length;
    const overdue = tasks.filter(t => isTaskOverdue(t.due_date, t.status)).length;
    const upcomingMilestones = milestones
      .filter(t => t.status !== 'done' && t.due_date)
      .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime())
      .slice(0, 5);
    const openRisks = risks.filter(r => r.status === 'open');

    // Flexible progress based on project type
    const completionPct = calculateFlexibleProgress(
      tasks as any,
      projectMilestones,
      (project as any).project_type || 'hybrid'
    );
    const milestonePct = projectMilestones.length > 0
      ? Math.round(projectMilestones.reduce((s, m) => s + m.completion_percentage, 0) / projectMilestones.length)
      : calculateWeightedProgress(milestones);
    const autoStatus = getAutoProjectStatus(completionPct);

    return {
      total, done, milestones: milestones.length, milestonesDone,
      totalEstimated, inProgress, overdue, upcomingMilestones, openRisks,
      completionPct,
      milestonePct,
      autoStatus,
    };
  }, [tasks, risks]);

  return (
    <div className="space-y-6">
      {/* Budget Alert */}
      <BudgetAlertBanner
        projectId={project.id}
        budget={project.budget}
        hourlyRate={project.hourly_rate || 0}
      />

      {/* Overview */}
      {project.description && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{project.description}</p>
            <div className="flex gap-4 mt-3 text-xs text-muted-foreground">
              {project.start_date && <span>Start: {format(new Date(project.start_date), 'MMM d, yyyy')}</span>}
              {project.end_date && <span>End: {format(new Date(project.end_date), 'MMM d, yyyy')}</span>}
              <span>{members.length} members</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Agile Chart Buttons */}
      <div className="flex gap-2 flex-wrap">
        <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => openChart('burndown')}>
          <TrendingDown className="w-3.5 h-3.5" /> Burn Down Chart
        </Button>
        <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => openChart('burnup')}>
          <TrendingUp className="w-3.5 h-3.5" /> Burn Up Chart
        </Button>
        <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => openChart('velocity')}>
          <Zap className="w-3.5 h-3.5" /> Velocity Chart
        </Button>
      </div>

      {/* Progress Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-4 h-4 text-success" />
              <span className="text-xs font-medium text-muted-foreground">Tasks Completed</span>
            </div>
            <p className="text-2xl font-heading font-bold text-foreground">{stats.completionPct}%</p>
            <Progress value={stats.completionPct} className="mt-2 h-1.5" />
            <p className="text-xs text-muted-foreground mt-1">{stats.done} / {stats.total}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-4 h-4 text-primary" />
              <span className="text-xs font-medium text-muted-foreground">Milestones</span>
            </div>
            <p className="text-2xl font-heading font-bold text-foreground">{stats.milestonePct}%</p>
            <Progress value={stats.milestonePct} className="mt-2 h-1.5" />
            <p className="text-xs text-muted-foreground mt-1">{stats.milestonesDone} / {stats.milestones}</p>
            {projectMilestones.length > 0 && (
              <Collapsible className="mt-3">
                <CollapsibleTrigger className="flex items-center gap-1 text-xs text-primary hover:underline cursor-pointer group">
                  <ChevronDown className="w-3 h-3 transition-transform group-data-[state=open]:rotate-180" />
                  View breakdown
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-2 space-y-2">
                  {projectMilestones.map(m => (
                    <div key={m.id} className="space-y-0.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-foreground truncate max-w-[120px]">{m.name}</span>
                        <span className="text-[11px] font-medium text-muted-foreground">{m.completion_percentage}%</span>
                      </div>
                      <Progress value={m.completion_percentage} className="h-1" />
                    </div>
                  ))}
                </CollapsibleContent>
              </Collapsible>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-warning" />
              <span className="text-xs font-medium text-muted-foreground">Estimated Hours</span>
            </div>
            <p className="text-2xl font-heading font-bold text-foreground">{stats.totalEstimated}h</p>
            <p className="text-xs text-muted-foreground mt-1">{stats.inProgress} tasks in progress</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-destructive" />
              <span className="text-xs font-medium text-muted-foreground">Overdue</span>
            </div>
            <p className="text-2xl font-heading font-bold text-foreground">{stats.overdue}</p>
            <p className="text-xs text-muted-foreground mt-1">{stats.openRisks.length} open risks</p>
          </CardContent>
        </Card>
      </div>


      {/* Invoice Financial Summary */}
      {invoiceStats.count > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <DollarSign className="w-4 h-4" /> Invoice Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Total Invoiced</p>
                <p className="text-lg font-heading font-bold text-foreground">${invoiceStats.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                <p className="text-xs text-muted-foreground">{invoiceStats.count} invoices</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-500" /> Paid</p>
                <p className="text-lg font-heading font-bold text-emerald-600">${invoiceStats.paid.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                <p className="text-xs text-muted-foreground">{invoiceStats.paidCount} paid</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3 text-warning" /> Pending</p>
                <p className="text-lg font-heading font-bold text-warning">${invoiceStats.pending.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground flex items-center gap-1"><AlertTriangle className="w-3 h-3 text-destructive" /> Overdue</p>
                <p className="text-lg font-heading font-bold text-destructive">${invoiceStats.overdue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
              </div>
            </div>
            {invoiceStats.total > 0 && (
              <div className="mt-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                  <CreditCard className="w-3 h-3" />
                  <span>Collection Rate</span>
                  <span className="ml-auto font-medium">{Math.round((invoiceStats.paid / invoiceStats.total) * 100)}%</span>
                </div>
                <Progress value={(invoiceStats.paid / invoiceStats.total) * 100} className="h-1.5" />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Upcoming Milestones & Risks */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Target className="w-4 h-4" /> Upcoming Milestones</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.upcomingMilestones.length === 0 ? (
              <p className="text-sm text-muted-foreground">No upcoming milestones</p>
            ) : (
              <div className="space-y-2">
                {stats.upcomingMilestones.map(m => (
                  <div key={m.id} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-xs">◆</span>
                      <span className="text-foreground">{m.title}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">{format(new Date(m.due_date!), 'MMM d')}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Active Risks</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.openRisks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No active risks</p>
            ) : (
              <div className="space-y-2">
                {stats.openRisks.slice(0, 5).map(r => (
                  <div key={r.id} className="flex items-center justify-between text-sm">
                    <span className="text-foreground">{r.title}</span>
                    <div className="flex gap-1">
                      <Badge variant="outline" className="text-[10px] capitalize">{r.impact}</Badge>
                      <Badge variant="outline" className="text-[10px] capitalize">{r.probability}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* AI Budget Prediction */}
      <BudgetPredictionCard
        projectId={project.id}
        budget={project.budget}
        currency="USD"
      />

      {/* Agile Chart Modal */}
      <AgileChartModal
        open={chartOpen}
        onOpenChange={setChartOpen}
        chartType={chartType}
        tasks={tasks}
        projectStartDate={project.start_date}
        projectEndDate={project.end_date}
      />
    </div>
  );
}
