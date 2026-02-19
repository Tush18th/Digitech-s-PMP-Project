import { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Loader2, Briefcase, Plus, X, ArrowLeft, AlertTriangle, Clock, CheckCircle2, Users } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import GanttChart from '@/components/GanttChart';
import { toast } from 'sonner';

interface Portfolio { id: string; name: string; description: string; status: string; owner_id: string | null; }
interface Project { id: string; name: string; status: string; start_date: string | null; end_date: string | null; }
interface Task { id: string; title: string; status: string; priority: string; estimated_hours: number | null; progress_percentage: number; is_milestone: boolean; start_date: string | null; due_date: string | null; assigned_to: string | null; project_id: string; }
interface Risk { id: string; project_id: string; title: string; impact: string; probability: string; status: string; }
interface Dep { id: string; task_id: string; depends_on_task_id: string; dependency_type: string; }
interface TimeLog { duration_minutes: number | null; task_id: string; }

export default function PortfolioDetail() {
  const { portfolioId } = useParams();
  const { hasRole } = useAuth();
  const canManage = hasRole('admin') || hasRole('manager');

  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [assignedProjectIds, setAssignedProjectIds] = useState<string[]>([]);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [risks, setRisks] = useState<Risk[]>([]);
  const [deps, setDeps] = useState<Dep[]>([]);
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [addProjectId, setAddProjectId] = useState('');

  const assignedProjects = useMemo(() => allProjects.filter(p => assignedProjectIds.includes(p.id)), [allProjects, assignedProjectIds]);
  const unassignedProjects = useMemo(() => allProjects.filter(p => !assignedProjectIds.includes(p.id)), [allProjects, assignedProjectIds]);

  const fetchAll = async () => {
    if (!portfolioId) return;

    // Mock data
    await new Promise(resolve => setTimeout(resolve, 800));

    const mockPortfolio: Portfolio = { id: portfolioId, name: 'Web Development', description: 'All web dev projects', status: 'active', owner_id: 'u1' };
    const mockAssignedProjects = [
      { project_id: '1' }, { project_id: '2' },
    ];
    const mockAllProjects: Project[] = [
      { id: '1', name: 'Website Redesign', status: 'in_progress', start_date: '2023-01-01', end_date: '2023-12-31' },
      { id: '2', name: 'Mobile App', status: 'planning', start_date: '2023-06-01', end_date: '2024-06-01' },
      { id: '3', name: 'Internal Tool', status: 'completed', start_date: '2022-01-01', end_date: '2022-12-31' },
    ];
    const mockTasks: Task[] = [
      { id: 't1', title: 'Design', status: 'done', priority: 'high', estimated_hours: 40, progress_percentage: 100, is_milestone: false, start_date: '2023-01-01', due_date: '2023-02-01', assigned_to: 'u1', project_id: '1' },
      { id: 't2', title: 'Development', status: 'in_progress', priority: 'medium', estimated_hours: 100, progress_percentage: 50, is_milestone: false, start_date: '2023-02-01', due_date: '2023-06-01', assigned_to: 'u2', project_id: '1' },
    ];
    const mockRisks: Risk[] = [
      { id: 'r1', project_id: '1', title: 'Delay in design', impact: 'high', probability: 'medium', status: 'open' },
    ];
    const mockDeps: Dep[] = [];
    const mockTimeLogs: TimeLog[] = [
      { duration_minutes: 2400, task_id: 't1' },
      { duration_minutes: 3000, task_id: 't2' },
    ];

    setPortfolio(mockPortfolio);
    const pIds = mockAssignedProjects.map(x => x.project_id);
    setAssignedProjectIds(pIds);
    setAllProjects(mockAllProjects);
    setTasks(mockTasks);
    setRisks(mockRisks);
    setDeps(mockDeps);
    setTimeLogs(mockTimeLogs);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, [portfolioId]);

  const addProject = async () => {
    if (!addProjectId || !portfolioId) return;

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    setAssignedProjectIds([...assignedProjectIds, addProjectId]);
    toast.success('Project added');
    setAddProjectId('');
  };

  const removeProject = async (projectId: string) => {
    if (!portfolioId) return;

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    setAssignedProjectIds(assignedProjectIds.filter(id => id !== projectId));
    toast.success('Project removed');
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  if (!portfolio) return <div className="p-6 text-center text-muted-foreground">Portfolio not found</div>;

  const portfolioTasks = tasks.filter(t => assignedProjectIds.includes(t.project_id));
  const totalEstimated = portfolioTasks.reduce((s, t) => s + (t.estimated_hours || 0), 0);
  const portfolioTaskIds = new Set(portfolioTasks.map(t => t.id));
  const totalActualMin = timeLogs.filter(tl => portfolioTaskIds.has(tl.task_id)).reduce((s, tl) => s + (tl.duration_minutes || 0), 0);
  const totalActual = Math.round(totalActualMin / 60 * 10) / 10;
  const doneTasks = portfolioTasks.filter(t => t.status === 'done').length;
  const overallProgress = portfolioTasks.length > 0 ? Math.round(doneTasks / portfolioTasks.length * 100) : 0;
  const portfolioRisks = risks.filter(r => assignedProjectIds.includes(r.project_id) && r.status === 'open');
  const portfolioDeps = deps.filter(d => portfolioTaskIds.has(d.task_id));

  const impactColor: Record<string, string> = { high: 'text-destructive', medium: 'text-warning', low: 'text-muted-foreground' };

  return (
    <div className="p-6 max-w-full mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/portfolios"><Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button></Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-heading font-bold text-foreground truncate">{portfolio.name}</h1>
          {portfolio.description && <p className="text-sm text-muted-foreground mt-0.5">{portfolio.description}</p>}
        </div>
        <Badge variant="outline">{portfolio.status.replace('_', ' ')}</Badge>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><Briefcase className="w-3.5 h-3.5" />Projects</div>
          <p className="text-2xl font-heading font-bold text-foreground">{assignedProjects.length}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><CheckCircle2 className="w-3.5 h-3.5" />Progress</div>
          <p className="text-2xl font-heading font-bold text-foreground">{overallProgress}%</p>
          <Progress value={overallProgress} className="h-1.5 mt-2" />
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><Clock className="w-3.5 h-3.5" />Hours</div>
          <p className="text-lg font-heading font-bold text-foreground">{totalActual}<span className="text-xs text-muted-foreground font-normal"> / {totalEstimated}h</span></p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><AlertTriangle className="w-3.5 h-3.5" />Open Risks</div>
          <p className="text-2xl font-heading font-bold text-foreground">{portfolioRisks.length}</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="projects">
        <TabsList>
          <TabsTrigger value="projects">Projects</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="risks">Risks</TabsTrigger>
        </TabsList>

        <TabsContent value="projects" className="mt-4 space-y-4">
          {canManage && (
            <div className="flex items-center gap-2">
              <Select value={addProjectId} onValueChange={setAddProjectId}>
                <SelectTrigger className="w-64"><SelectValue placeholder="Select project to add…" /></SelectTrigger>
                <SelectContent>
                  {unassignedProjects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button size="sm" onClick={addProject} disabled={!addProjectId}><Plus className="w-4 h-4 mr-1" />Add</Button>
            </div>
          )}
          {assignedProjects.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">No projects assigned yet.</p>
          ) : (
            <div className="space-y-2">
              {assignedProjects.map(p => {
                const pTasks = portfolioTasks.filter(t => t.project_id === p.id);
                const pDone = pTasks.filter(t => t.status === 'done').length;
                const pPct = pTasks.length > 0 ? Math.round(pDone / pTasks.length * 100) : 0;
                return (
                  <div key={p.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                    <Link to={`/projects/${p.id}`} className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground hover:text-primary truncate">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{pTasks.length} tasks · {pPct}% done</p>
                    </Link>
                    <Progress value={pPct} className="w-24 h-1.5" />
                    {canManage && (
                      <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive" onClick={() => removeProject(p.id)}>
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="timeline" className="mt-4">
          {assignedProjects.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">Add projects to see their timeline.</p>
          ) : (
            <div className="space-y-6">
              {assignedProjects.map(proj => {
                const pTasks = portfolioTasks.filter(t => t.project_id === proj.id && t.start_date);
                const pDeps = portfolioDeps.filter(d => pTasks.some(t => t.id === d.task_id));
                if (pTasks.length === 0) return null;
                return (
                  <div key={proj.id}>
                    <h3 className="font-heading font-semibold text-foreground mb-2">{proj.name}</h3>
                    <GanttChart tasks={pTasks} dependencies={pDeps} projectName={proj.name} />
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="risks" className="mt-4">
          {portfolioRisks.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No open risks across portfolio projects.</p>
          ) : (
            <div className="space-y-2">
              {portfolioRisks.map(r => {
                const proj = assignedProjects.find(p => p.id === r.project_id);
                return (
                  <div key={r.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                    <AlertTriangle className={`w-4 h-4 shrink-0 ${impactColor[r.impact] || 'text-muted-foreground'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{r.title}</p>
                      <p className="text-xs text-muted-foreground">{proj?.name} · {r.impact} impact · {r.probability} probability</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
