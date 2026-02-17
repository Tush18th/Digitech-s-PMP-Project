import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Timer, Square, LayoutDashboard, Columns3, List, CalendarDays, GanttChart as GanttIcon, Settings, TrendingUp, FileText, Milestone, MessageSquare, Receipt, Wrench } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { autoStartTaskOnTimerStart, getStatusWeight, checkReviewAging, checkCapacityOverload } from '@/lib/taskAutomation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { useProjectData } from '@/hooks/useProjectData';
import GanttChart from '@/components/GanttChart';
import StopTimerModal, { type StopReason } from '@/components/StopTimerModal';
import ProjectSummary from '@/components/project/ProjectSummary';
import ProjectBoard from '@/components/project/ProjectBoard';
import ProjectListView from '@/components/project/ProjectListView';
import ProjectCalendar from '@/components/project/ProjectCalendar';
import ProjectSettings from '@/components/project/ProjectSettings';
import ClientFinancialDashboard from '@/components/project/ClientFinancialDashboard';
import SOWModule from '@/components/project/SOWModule';
import MilestonesModule from '@/components/project/MilestonesModule';
import ProjectChat from '@/components/project/ProjectChat';
import ProjectInvoices from '@/components/project/ProjectInvoices';
import { type ProjectFilterState, DEFAULT_FILTERS } from '@/components/project/ProjectFilters';

export default function ProjectDetail() {
  const { projectId } = useParams<{ projectId: string }>();
  const { user, hasRole } = useAuth();
  const isClient = hasRole('client');
  const {
    project, setProject, tasks, setTasks, members, setMembers, dependencies,
    statuses, setStatuses, risks, loading, refetch,
  } = useProjectData(projectId);

  // Unified filters (shared across views)
  const [filters, setFilters] = useState<ProjectFilterState>(DEFAULT_FILTERS);

  // Active timer tracking
  const [activeTimerTaskId, setActiveTimerTaskId] = useState<string | null>(null);
  const [activeTimerLogId, setActiveTimerLogId] = useState<string | null>(null);
  const [timerStartTime, setTimerStartTime] = useState<Date | null>(null);
  const [timerElapsed, setTimerElapsed] = useState(0);
  const [stopModalOpen, setStopModalOpen] = useState(false);
  const [stoppingTimer, setStoppingTimer] = useState(false);

  // Check for running timer
  useEffect(() => {
    if (!user || !projectId || tasks.length === 0) return;
    const checkActiveTimer = async () => {
      const taskIds = tasks.map(t => t.id);
      const { data } = await supabase.from('time_logs')
        .select('id, task_id, start_time')
        .eq('user_id', user.id)
        .is('end_time', null)
        .in('task_id', taskIds)
        .limit(1)
        .maybeSingle();
      if (data) {
        setActiveTimerTaskId(data.task_id);
        setActiveTimerLogId(data.id);
        setTimerStartTime(new Date(data.start_time));
      }
    };
    checkActiveTimer();
    
    // Rule: Check review aging and capacity overload on page load
    checkReviewAging(projectId);
    checkCapacityOverload(projectId, members as any).then(overloaded => {
      if (overloaded.length > 0) {
        const names = overloaded.map(o => `${o.name} (${o.totalHours}h)`).join(', ');
        toast.warning(`Capacity overload: ${names} have >8h assigned today.`);
      }
    });
  }, [user, tasks, projectId]);

  // Timer tick
  useEffect(() => {
    if (!timerStartTime || !activeTimerTaskId) { setTimerElapsed(0); return; }
    const interval = setInterval(() => {
      setTimerElapsed(Math.floor((Date.now() - timerStartTime.getTime()) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [timerStartTime, activeTimerTaskId]);

  const handleStartTimer = async (taskId: string) => {
    if (!user) return;
    if (activeTimerTaskId && activeTimerTaskId !== taskId) {
      toast.error('Please stop the current timer first'); return;
    }
    const { data, error } = await supabase.from('time_logs').insert({
      task_id: taskId, user_id: user.id, start_time: new Date().toISOString(),
    }).select().single();
    if (error) { toast.error('Failed to start timer'); return; }
    setActiveTimerTaskId(taskId);
    setActiveTimerLogId(data.id);
    setTimerStartTime(new Date(data.start_time));
    toast.success('Timer started');
    await supabase.from('task_activity').insert({
      task_id: taskId, user_id: user.id, action: 'timer_started', detail: 'Started timer',
    });
    
    // Rule A4: Auto-start task if status is todo
    const task = tasks.find(t => t.id === taskId);
    if (task && (task.status === 'todo' || task.status === 'open')) {
      const newStatus = await autoStartTaskOnTimerStart(taskId, task.status, user.id);
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus, progress_percentage: getStatusWeight(newStatus) } : t));
    }
  };

  const handleStopTimerConfirm = async (reason: StopReason, comment: string, isBillable: boolean) => {
    if (!activeTimerLogId || !timerStartTime || !user || !activeTimerTaskId) return;
    setStoppingTimer(true);
    const endTime = new Date();
    const durationMinutes = Math.round((endTime.getTime() - timerStartTime.getTime()) / 60000);
    const { error } = await supabase.from('time_logs').update({
      end_time: endTime.toISOString(), duration_minutes: durationMinutes,
      stop_reason: reason, stop_comment: comment || null,
    }).eq('id', activeTimerLogId);
    if (error) { toast.error('Failed to stop timer'); setStoppingTimer(false); return; }
    await supabase.from('task_activity').insert({
      task_id: activeTimerTaskId, user_id: user.id, action: 'timer_stopped',
      detail: `Stopped timer (${reason}) — ${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m`,
    });
    setActiveTimerTaskId(null); setActiveTimerLogId(null);
    setTimerStartTime(null); setTimerElapsed(0);
    setStopModalOpen(false); setStoppingTimer(false);
    toast.success(`Timer stopped — ${durationMinutes}m logged`);
  };

  const timerH = Math.floor(timerElapsed / 3600);
  const timerM = Math.floor((timerElapsed % 3600) / 60);
  const timerS = timerElapsed % 60;
  const timerDisplay = `${timerH.toString().padStart(2, '0')}:${timerM.toString().padStart(2, '0')}:${timerS.toString().padStart(2, '0')}`;
  const activeTaskTitle = tasks.find(t => t.id === activeTimerTaskId)?.title || '';

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  if (!project) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Project not found</p>
        <Link to="/projects"><Button variant="outline" className="mt-4">Back to Projects</Button></Link>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <Link to="/projects">
          <Button variant="ghost" size="icon" className="h-8 w-8"><ArrowLeft className="w-4 h-4" /></Button>
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-xl">{project.icon || '📁'}</span>
          <div>
            <h1 className="text-xl font-heading font-bold text-foreground">{project.name}</h1>
            {project.project_code && <span className="text-xs text-muted-foreground">{project.project_code}</span>}
          </div>
        </div>
        <div className="flex-1" />
        <Badge variant="outline" className="capitalize">{project.methodology}</Badge>
        <Badge variant="outline" className="capitalize text-[10px]">
          {(project as any).project_type === 'milestone_based' ? '🏗️ Milestone' : 
           (project as any).project_type === 'maintenance' ? '🔧 Maintenance' : '🔀 Hybrid'}
        </Badge>
        <Badge variant="secondary" className="capitalize">{project.status.replace('_', ' ')}</Badge>
      </div>

      {/* Active timer banner */}
      {activeTimerTaskId && (
        <div className="mb-4 p-3 rounded-lg border border-success/30 bg-success/5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Timer className="w-4 h-4 text-success animate-pulse" />
            <span className="text-sm font-medium text-foreground">Timer running on: {activeTaskTitle}</span>
            <span className="text-sm font-mono font-medium text-success">{timerDisplay}</span>
          </div>
          <Button variant="destructive" size="sm" className="gap-1.5 text-xs" onClick={() => setStopModalOpen(true)}>
            <Square className="w-3 h-3" /> Stop
          </Button>
        </div>
      )}

      {/* Navigation Tabs */}
      <Tabs defaultValue="summary" className="space-y-4">
        <TabsList className="bg-muted/60 p-1 h-auto flex-wrap gap-0.5">
          <TabsTrigger value="summary" className="gap-1.5 text-xs"><LayoutDashboard className="w-3.5 h-3.5" /> Summary</TabsTrigger>
          <TabsTrigger value="board" className="gap-1.5 text-xs"><Columns3 className="w-3.5 h-3.5" /> Board</TabsTrigger>
          <TabsTrigger value="list" className="gap-1.5 text-xs"><List className="w-3.5 h-3.5" /> List</TabsTrigger>
          <TabsTrigger value="calendar" className="gap-1.5 text-xs"><CalendarDays className="w-3.5 h-3.5" /> Calendar</TabsTrigger>
          <TabsTrigger value="timeline" className="gap-1.5 text-xs"><GanttIcon className="w-3.5 h-3.5" /> Timeline</TabsTrigger>
          {(project as any).project_type !== 'maintenance' && <TabsTrigger value="milestones" className="gap-1.5 text-xs"><Milestone className="w-3.5 h-3.5" /> Milestones</TabsTrigger>}
          <TabsTrigger value="financials" className="gap-1.5 text-xs"><TrendingUp className="w-3.5 h-3.5" /> Budget</TabsTrigger>
          <TabsTrigger value="sow" className="gap-1.5 text-xs"><FileText className="w-3.5 h-3.5" /> SOW</TabsTrigger>
          <TabsTrigger value="invoices" className="gap-1.5 text-xs"><Receipt className="w-3.5 h-3.5" /> Invoices</TabsTrigger>
          {!isClient && <TabsTrigger value="chat" className="gap-1.5 text-xs"><MessageSquare className="w-3.5 h-3.5" /> Chat</TabsTrigger>}
          {!isClient && <TabsTrigger value="settings" className="gap-1.5 text-xs"><Settings className="w-3.5 h-3.5" /> Settings</TabsTrigger>}
        </TabsList>

        <TabsContent value="summary">
          <ProjectSummary project={project} tasks={tasks} risks={risks} members={members} />
        </TabsContent>

        <TabsContent value="board">
          <ProjectBoard
            project={project}
            tasks={tasks}
            setTasks={setTasks}
            members={members}
            statuses={statuses}
            setStatuses={setStatuses}
            activeTimerTaskId={activeTimerTaskId}
            activeTimerLogId={activeTimerLogId}
            timerStartTime={timerStartTime}
            timerElapsed={timerElapsed}
            timerDisplay={timerDisplay}
            onStartTimer={handleStartTimer}
            onStopTimerClick={() => setStopModalOpen(true)}
            stopModalOpen={stopModalOpen}
            setStopModalOpen={setStopModalOpen}
            onStopTimerConfirm={handleStopTimerConfirm}
            stoppingTimer={stoppingTimer}
            filters={filters}
            onFiltersChange={setFilters}
          />
        </TabsContent>

        <TabsContent value="list">
          <ProjectListView
            project={project}
            tasks={tasks}
            setTasks={setTasks}
            members={members}
            statuses={statuses}
            filters={filters}
            onFiltersChange={setFilters}
          />
        </TabsContent>

        <TabsContent value="calendar">
          <ProjectCalendar
            project={project}
            tasks={tasks}
            setTasks={setTasks}
            members={members}
            statuses={statuses}
            filters={filters}
            onFiltersChange={setFilters}
          />
        </TabsContent>

        <TabsContent value="timeline">
          <GanttChart tasks={tasks} dependencies={dependencies} projectName={project.name} />
        </TabsContent>

        <TabsContent value="milestones">
          <MilestonesModule projectId={project.id} projectName={project.name} />
        </TabsContent>

        <TabsContent value="financials">
          <ClientFinancialDashboard
            projectId={project.id}
            projectName={project.name}
            budget={(project as any).budget ?? null}
            hourlyRate={project.hourly_rate || 0}
            currency="USD"
          />
        </TabsContent>

        <TabsContent value="sow">
          <SOWModule projectId={project.id} projectName={project.name} />
        </TabsContent>

        <TabsContent value="invoices">
          <ProjectInvoices projectId={project.id} projectName={project.name} />
        </TabsContent>

        <TabsContent value="chat">
          <ProjectChat projectId={project.id} projectStatus={project.status} />
        </TabsContent>

        <TabsContent value="settings">
          <ProjectSettings
            project={project}
            setProject={setProject}
            members={members}
            setMembers={setMembers}
            statuses={statuses}
            setStatuses={setStatuses}
            onRefetch={refetch}
          />
        </TabsContent>
      </Tabs>

      {/* Stop Timer Modal */}
      <StopTimerModal
        open={stopModalOpen}
        onOpenChange={setStopModalOpen}
        taskTitle={activeTaskTitle}
        startTime={timerStartTime}
        onConfirm={handleStopTimerConfirm}
        isSubmitting={stoppingTimer}
      />
    </div>
  );
}
