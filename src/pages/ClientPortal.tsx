import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DollarSign, Loader2, FolderOpen } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ClientFinancialDashboard from '@/components/project/ClientFinancialDashboard';

interface ProjectOption {
  id: string;
  name: string;
  budget: number | null;
  hourly_rate: number;
  currency: string;
}

export default function ClientPortal() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      // Get projects user is a member of
      const { data: memberships } = await supabase
        .from('project_members')
        .select('project_id')
        .eq('user_id', user.id);

      if (memberships && memberships.length > 0) {
        const projectIds = memberships.map(m => m.project_id);
        const { data } = await supabase
          .from('projects')
          .select('id, name, budget, hourly_rate, currency')
          .in('id', projectIds)
          .order('name');
        const projs = (data || []) as ProjectOption[];
        setProjects(projs);
        if (projs.length > 0) setSelectedProject(projs[0].id);
      }
      setLoading(false);
    };
    fetch();
  }, [user]);

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  const project = projects.find(p => p.id === selectedProject);

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-primary" /> Financial Dashboard
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Project financial overview</p>
        </div>
        {projects.length > 1 && (
          <Select value={selectedProject} onValueChange={setSelectedProject}>
            <SelectTrigger className="w-[220px]"><SelectValue placeholder="Select project" /></SelectTrigger>
            <SelectContent>
              {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-16">
          <FolderOpen className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <h3 className="text-lg font-heading font-semibold text-foreground mb-1">No projects</h3>
          <p className="text-sm text-muted-foreground">You don't have access to any projects yet</p>
        </div>
      ) : project ? (
        <ClientFinancialDashboard
          projectId={project.id}
          projectName={project.name}
          budget={project.budget}
          hourlyRate={project.hourly_rate || 0}
          currency={project.currency || 'USD'}
        />
      ) : null}
    </div>
  );
}
