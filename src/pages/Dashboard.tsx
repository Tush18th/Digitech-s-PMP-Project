import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban, CheckSquare, Clock, ArrowRight, CalendarCheck, Plus, AlertCircle,
  LayoutGrid, List, Calendar, Users, TrendingUp, TrendingDown, Zap, Target,
  Activity, Briefcase, Timer, ChevronRight, Sparkles, BarChart3,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAttendance } from '@/hooks/useAttendance';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { format, startOfWeek, addDays } from 'date-fns';
import { motion } from 'framer-motion';

interface DashboardStats {
  totalProjects: number;
  totalTasks: number;
  todayHours: number;
  pendingTasks: number;
  pendingApprovals: number;
  completedTasks: number;
}

interface RecentProject {
  id: string;
  name: string;
  methodology: string;
  status: string;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  budget: number | null;
}

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
};

export default function Dashboard() {
  const { user, profile, hasRole, roles } = useAuth();
  const { isCheckedIn } = useAttendance();
  const [stats, setStats] = useState<DashboardStats>({
    totalProjects: 0, totalTasks: 0, todayHours: 0, pendingTasks: 0, pendingApprovals: 0, completedTasks: 0,
  });
  const [recentProjects, setRecentProjects] = useState<RecentProject[]>([]);
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');

  const isManager = hasRole('admin') || hasRole('manager');
  const isClient = roles.length === 1 && roles[0] === 'client';

  useEffect(() => {
    if (!user) return;
    const fetchDashboard = async () => {
      const projectsRes = await supabase.from('projects').select('id, name, methodology, status, description, start_date, end_date, budget').order('created_at', { ascending: false }).limit(6);
      const tasksRes = await supabase.from('tasks').select('id, status');
      const todayAttendance = await supabase.from('attendance').select('total_hours').eq('user_id', user.id).eq('date', new Date().toISOString().split('T')[0]).maybeSingle();

      let pendingApprovalCount = 0;
      if (isManager) {
        const { data: pendingTimeLogs } = await supabase.from('time_logs').select('id').eq('approval_status', 'pending');
        pendingApprovalCount = pendingTimeLogs?.length || 0;
      }

      if (projectsRes.data) setRecentProjects(projectsRes.data as RecentProject[]);
      const tasks = tasksRes.data || [];
      const completedTasks = tasks.filter((t: any) => t.status === 'done').length;
      setStats({
        totalProjects: projectsRes.data?.length || 0,
        totalTasks: tasks.length,
        todayHours: todayAttendance.data?.total_hours || 0,
        pendingTasks: tasks.filter((t: any) => t.status !== 'done').length,
        pendingApprovals: pendingApprovalCount,
        completedTasks,
      });
    };
    fetchDashboard();
  }, [user, isManager]);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const today = new Date();

  const methodologyLabel: Record<string, string> = { agile: 'Agile', kanban: 'Kanban', waterfall: 'Waterfall' };
  const statusStyles: Record<string, string> = {
    active: 'bg-success/15 text-success border-success/20',
    on_hold: 'bg-warning/15 text-warning border-warning/20',
    completed: 'bg-muted text-muted-foreground border-border',
  };

  const taskCompletionRate = stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0;

  const kpis = [
    {
      label: 'Active Projects',
      value: stats.totalProjects,
      icon: Briefcase,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      borderColor: 'border-primary/20',
      trend: '+2 this month',
      trendUp: true,
      link: '/projects',
    },
    {
      label: 'Pending Tasks',
      value: stats.pendingTasks,
      icon: Target,
      color: 'text-warning',
      bgColor: 'bg-warning/10',
      borderColor: 'border-warning/20',
      trend: `${taskCompletionRate}% done`,
      trendUp: taskCompletionRate > 50,
      link: '/tasks',
    },
    {
      label: 'Hours Today',
      value: stats.todayHours > 0 ? stats.todayHours.toFixed(1) : '0.0',
      icon: Timer,
      color: 'text-success',
      bgColor: 'bg-success/10',
      borderColor: 'border-success/20',
      trend: isCheckedIn ? 'Tracking' : 'Not started',
      trendUp: isCheckedIn,
      link: '/attendance',
      suffix: 'h',
    },
    ...(isManager ? [{
      label: 'Pending Approvals',
      value: stats.pendingApprovals,
      icon: AlertCircle,
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
      borderColor: 'border-destructive/20',
      trend: stats.pendingApprovals > 0 ? 'Needs attention' : 'All clear',
      trendUp: stats.pendingApprovals === 0,
      link: '/approvals',
    }] : []),
  ];

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-4 md:p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6"
    >
      {/* Hero Greeting */}
      <motion.div variants={item}>
        <Card className="overflow-hidden border-0 shadow-md bg-gradient-to-br from-primary/[0.06] via-background to-accent/[0.08]">
          <CardContent className="py-6 px-6 md:px-8">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="w-4 h-4 text-primary animate-pulse" />
                  <span className="text-xs font-medium text-primary uppercase tracking-wider">Dashboard</span>
                </div>
                <h1 className="text-2xl md:text-3xl font-heading font-bold text-foreground tracking-tight">
                  {greeting()}, {profile?.full_name?.split(' ')[0] || 'User'}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {format(today, 'EEEE, MMMM d, yyyy')} · {isCheckedIn ? (
                    <span className="text-success font-medium">● Checked In</span>
                  ) : (
                    <span className="text-muted-foreground">○ Not checked in</span>
                  )}
                </p>
              </div>
              <div className="hidden md:flex items-center gap-3">
                <Link to="/projects">
                  <Button size="sm" className="gap-1.5 shadow-sm">
                    <Plus className="w-3.5 h-3.5" /> New Project
                  </Button>
                </Link>
                <Link to="/attendance">
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Time Log
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* KPI Cards */}
      <motion.div variants={item} className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {kpis.map((kpi, i) => (
          <Link key={kpi.label} to={kpi.link}>
            <Card className={`group relative overflow-hidden border ${kpi.borderColor} hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 cursor-pointer`}>
              <CardContent className="p-4 md:p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-10 h-10 rounded-xl ${kpi.bgColor} flex items-center justify-center transition-transform group-hover:scale-110`}>
                    <kpi.icon className={`w-5 h-5 ${kpi.color}`} />
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-primary transition-colors" />
                </div>
                <div className="space-y-1">
                  <p className="text-2xl md:text-3xl font-heading font-bold text-foreground tracking-tight">
                    {kpi.value}{kpi.suffix || ''}
                  </p>
                  <p className="text-xs font-medium text-muted-foreground">{kpi.label}</p>
                </div>
                <div className="flex items-center gap-1 mt-2.5">
                  {kpi.trendUp ? (
                    <TrendingUp className="w-3 h-3 text-success" />
                  ) : (
                    <TrendingDown className="w-3 h-3 text-warning" />
                  )}
                  <span className={`text-[10px] font-medium ${kpi.trendUp ? 'text-success' : 'text-warning'}`}>
                    {kpi.trend}
                  </span>
                </div>
              </CardContent>
              {/* Decorative gradient */}
              <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br ${kpi.bgColor} pointer-events-none`} style={{ opacity: 0 }} />
            </Card>
          </Link>
        ))}
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Left 2/3 - Projects & Schedule */}
        <div className="lg:col-span-2 space-y-4 md:space-y-6">
          {/* Task Progress Overview */}
          <motion.div variants={item}>
            <Card className="border shadow-sm">
              <CardHeader className="pb-3 pt-5 px-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <BarChart3 className="w-4 h-4 text-primary" />
                    </div>
                    <CardTitle className="text-sm font-semibold">Task Progress</CardTitle>
                  </div>
                  <Link to="/tasks">
                    <Button variant="ghost" size="sm" className="text-xs gap-1 text-muted-foreground hover:text-primary">
                      View all <ArrowRight className="w-3 h-3" />
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="text-center p-3 rounded-xl bg-success/5 border border-success/10">
                    <p className="text-xl font-bold text-success">{stats.completedTasks}</p>
                    <p className="text-[10px] font-medium text-muted-foreground mt-0.5">Completed</p>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-warning/5 border border-warning/10">
                    <p className="text-xl font-bold text-warning">{stats.pendingTasks}</p>
                    <p className="text-[10px] font-medium text-muted-foreground mt-0.5">In Progress</p>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-primary/5 border border-primary/10">
                    <p className="text-xl font-bold text-primary">{stats.totalTasks}</p>
                    <p className="text-[10px] font-medium text-muted-foreground mt-0.5">Total</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Completion Rate</span>
                    <span className="font-bold text-foreground">{taskCompletionRate}%</span>
                  </div>
                  <div className="relative h-2.5 rounded-full bg-muted overflow-hidden">
                    <motion.div
                      className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-primary to-primary/70"
                      initial={{ width: 0 }}
                      animate={{ width: `${taskCompletionRate}%` }}
                      transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Work Schedule */}
          <motion.div variants={item}>
            <Card className="border shadow-sm">
              <CardHeader className="pb-3 pt-5 px-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
                    <Calendar className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-semibold">This Week</CardTitle>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {format(weekStart, 'MMM d')} — {format(addDays(weekStart, 6), 'MMM d, yyyy')}
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                <div className="grid grid-cols-7 gap-1.5">
                  {weekDays.map((day, i) => {
                    const isToday = format(day, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd');
                    const isWeekend = i >= 5;
                    return (
                      <div
                        key={i}
                        className={`text-center py-3 px-1 rounded-xl transition-all duration-200 ${
                          isToday
                            ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-105'
                            : isWeekend
                              ? 'bg-muted/40 text-muted-foreground'
                              : 'bg-muted/20 hover:bg-muted/40'
                        }`}
                      >
                        <p className={`text-[9px] font-semibold uppercase tracking-wider ${isToday ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                          {format(day, 'EEE')}
                        </p>
                        <p className={`text-lg font-bold mt-0.5 ${isToday ? 'text-primary-foreground' : 'text-foreground'}`}>
                          {format(day, 'dd')}
                        </p>
                        {isWeekend ? (
                          <div className={`text-[8px] font-medium mt-1 ${isToday ? 'text-primary-foreground/70' : 'text-warning'}`}>Off</div>
                        ) : (
                          <div className={`w-1.5 h-1.5 rounded-full mx-auto mt-1.5 ${isToday ? 'bg-primary-foreground/60' : 'bg-success'}`} />
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Recent Projects */}
          <motion.div variants={item}>
            <Card className="border shadow-sm">
              <CardHeader className="pb-3 pt-5 px-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <FolderKanban className="w-4 h-4 text-primary" />
                    </div>
                    <CardTitle className="text-sm font-semibold">Recent Projects</CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-muted/50 rounded-lg p-0.5">
                      <button
                        onClick={() => setViewMode('card')}
                        className={`p-1.5 rounded-md transition-all duration-200 ${viewMode === 'card' ? 'bg-background shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setViewMode('list')}
                        className={`p-1.5 rounded-md transition-all duration-200 ${viewMode === 'list' ? 'bg-background shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                      >
                        <List className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <Link to="/projects">
                      <Button variant="ghost" size="sm" className="text-xs gap-1 text-muted-foreground hover:text-primary">
                        View all <ArrowRight className="w-3 h-3" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                {recentProjects.length === 0 ? (
                  <div className="py-10 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-3">
                      <FolderKanban className="w-7 h-7 text-muted-foreground/40" />
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">No projects yet</p>
                    {isManager && (
                      <Link to="/projects">
                        <Button size="sm" className="gap-1.5 shadow-sm">
                          <Plus className="w-3.5 h-3.5" /> Create Project
                        </Button>
                      </Link>
                    )}
                  </div>
                ) : viewMode === 'list' ? (
                  <div className="space-y-1">
                    {recentProjects.map(project => (
                      <Link
                        key={project.id}
                        to={`/projects/${project.id}`}
                        className="flex items-center justify-between py-3 px-3 hover:bg-muted/30 transition-all duration-200 rounded-xl group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                            <FolderKanban className="w-4 h-4 text-primary" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">{project.name}</p>
                            <p className="text-[11px] text-muted-foreground">{methodologyLabel[project.methodology] || project.methodology}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-medium px-2.5 py-1 rounded-full border ${statusStyles[project.status] || 'bg-muted text-muted-foreground'}`}>
                            {project.status.replace('_', ' ')}
                          </span>
                          <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-primary transition-colors" />
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {recentProjects.map(project => (
                      <Link
                        key={project.id}
                        to={`/projects/${project.id}`}
                        className="group rounded-xl border border-border p-4 hover:border-primary/30 hover:shadow-md transition-all duration-300 bg-background relative overflow-hidden"
                      >
                        <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-primary/60 to-primary/0 opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="flex items-center justify-between mb-3">
                          <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-full border ${statusStyles[project.status] || 'bg-muted text-muted-foreground'}`}>
                            {project.status.replace('_', ' ')}
                          </span>
                          <Badge variant="outline" className="text-[9px] font-medium">
                            {methodologyLabel[project.methodology] || project.methodology}
                          </Badge>
                        </div>
                        <h3 className="text-sm font-heading font-semibold text-foreground mb-1 truncate group-hover:text-primary transition-colors">
                          {project.name}
                        </h3>
                        {project.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2 mb-3 leading-relaxed">{project.description}</p>
                        )}
                        <div className="flex items-center gap-3 text-[10px] text-muted-foreground mt-auto pt-2 border-t border-border/50">
                          {project.start_date && (
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(project.start_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </span>
                          )}
                          {project.budget != null && project.budget > 0 && (
                            <span className="font-medium">${project.budget.toLocaleString()}</span>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Right 1/3 - Sidebar Widgets */}
        <div className="space-y-4 md:space-y-6">
          {/* User Card */}
          <motion.div variants={item}>
            <Card className="border shadow-sm overflow-hidden">
              <div className="h-16 bg-gradient-to-r from-primary/20 via-primary/10 to-accent/20" />
              <CardContent className="pt-0 px-5 pb-5 -mt-8">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile?.full_name || 'Avatar'}
                    className="w-14 h-14 rounded-2xl object-cover shadow-lg shadow-primary/20 mb-3 border-2 border-background"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-lg font-bold text-primary-foreground shadow-lg shadow-primary/20 mb-3">
                    {profile?.full_name?.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) || '??'}
                  </div>
                )}
                <p className="text-base font-heading font-bold text-foreground">{profile?.full_name || 'User'}</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <Badge variant="outline" className="text-[9px] font-medium capitalize">{roles.join(', ')}</Badge>
                  <Badge
                    className={`text-[9px] ${isCheckedIn ? 'bg-success/15 text-success border-success/20' : 'bg-muted text-muted-foreground'}`}
                    variant="outline"
                  >
                    {isCheckedIn ? '● Active' : '○ Offline'}
                  </Badge>
                </div>
                {isCheckedIn && stats.todayHours > 0 && (
                  <div className="mt-4 p-3 rounded-xl bg-success/5 border border-success/10">
                    <p className="text-[10px] font-medium text-muted-foreground mb-1">Today's Session</p>
                    <p className="text-2xl font-mono font-bold text-foreground tracking-tight">
                      {Math.floor(stats.todayHours)}h {Math.round((stats.todayHours % 1) * 60)}m
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Quick Actions */}
          <motion.div variants={item}>
            <Card className="border shadow-sm">
              <CardHeader className="pb-2 pt-4 px-5">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-warning" />
                  <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Quick Actions</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="px-5 pb-4 space-y-1.5">
                {[
                  { label: 'My Tasks', icon: CheckSquare, to: '/tasks', color: 'text-primary' },
                  { label: 'Time Logs', icon: Clock, to: '/time-logs', color: 'text-success' },
                  { label: 'My Profile', icon: Users, to: '/my-profile', color: 'text-accent-foreground' },
                  ...(isManager ? [{ label: 'Approvals', icon: AlertCircle, to: '/approvals', color: 'text-warning' }] : []),
                ].map(action => (
                  <Link
                    key={action.label}
                    to={action.to}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-muted/40 transition-all duration-200 group"
                  >
                    <action.icon className={`w-4 h-4 ${action.color}`} />
                    <span className="text-sm text-foreground group-hover:text-primary transition-colors flex-1">{action.label}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/30 group-hover:text-primary transition-colors" />
                  </Link>
                ))}
              </CardContent>
            </Card>
          </motion.div>

          {/* Upcoming Holidays */}
          <motion.div variants={item}>
            <Card className="border shadow-sm">
              <CardHeader className="pb-2 pt-4 px-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CalendarCheck className="w-4 h-4 text-primary" />
                    <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Upcoming Holidays</CardTitle>
                  </div>
                  <Link to="/organization" className="text-[10px] text-primary hover:underline font-medium">View all</Link>
                </div>
              </CardHeader>
              <CardContent className="px-5 pb-4 space-y-2">
                {[
                  { name: 'Holi', date: '14 Mar, Sat', tag: null, emoji: '🎨' },
                  { name: 'Eid-Al-Fitr', date: '21 Mar, Sat', tag: 'Restricted', emoji: '🌙' },
                  { name: 'Eid-Al-Adha', date: '27 May, Wed', tag: 'Restricted', emoji: '🕌' },
                ].map(h => (
                  <div key={h.name} className="flex items-center gap-3 p-3 rounded-xl bg-muted/20 border border-border/50 hover:border-primary/20 transition-colors">
                    <span className="text-lg">{h.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{h.name}</p>
                      <p className="text-[10px] text-muted-foreground">{h.date}</p>
                    </div>
                    {h.tag && (
                      <Badge variant="outline" className="text-[8px] text-warning border-warning/20 shrink-0">{h.tag}</Badge>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>

          {/* Pending Approvals Alert */}
          {isManager && stats.pendingApprovals > 0 && (
            <motion.div variants={item}>
              <Card className="border-warning/30 bg-gradient-to-br from-warning/5 to-warning/10 shadow-sm">
                <CardContent className="py-4 px-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-warning/20 flex items-center justify-center">
                      <AlertCircle className="w-5 h-5 text-warning" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{stats.pendingApprovals} Pending</p>
                      <p className="text-[10px] text-muted-foreground">Time logs awaiting review</p>
                    </div>
                  </div>
                  <Link to="/approvals">
                    <Button size="sm" className="w-full gap-1.5 bg-warning text-warning-foreground hover:bg-warning/90 shadow-sm">
                      Review Now <ArrowRight className="w-3 h-3" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
