import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FolderKanban, Search } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import CreateProjectDialog from '@/components/project/CreateProjectDialog';

interface Project {
  id: string;
  name: string;
  description: string;
  methodology: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  billing_model?: string;
  budget?: number;
  currency?: string;
}

export default function Projects() {
  const { hasRole } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const canCreate = hasRole('admin') || hasRole('manager');

  const fetchProjects = async () => {
    // Mock data
    setProjects([
      {
        id: '1',
        name: 'Website Redesign',
        description: 'Redesigning the corporate website',
        methodology: 'agile',
        status: 'active',
        start_date: new Date().toISOString(),
        end_date: null,
        created_at: new Date().toISOString(),
        budget: 50000
      },
      {
        id: '2',
        name: 'Mobile App',
        description: 'iOS and Android application',
        methodology: 'kanban',
        status: 'on_hold',
        start_date: new Date(Date.now() - 86400000 * 10).toISOString(),
        end_date: null,
        created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
        budget: 120000
      }
    ]);
    setLoading(false);
  };

  useEffect(() => { fetchProjects(); }, []);

  const filtered = projects.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.description?.toLowerCase().includes(search.toLowerCase())
  );

  const methodologyLabel: Record<string, string> = { agile: 'Agile', kanban: 'Kanban', waterfall: 'Waterfall' };
  const statusStyles: Record<string, string> = {
    active: 'bg-success/10 text-success border-success/20',
    on_hold: 'bg-warning/10 text-warning border-warning/20',
    completed: 'bg-muted text-muted-foreground border-border',
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Projects</h1>
          <p className="text-muted-foreground text-sm mt-1">{projects.length} total projects</p>
        </div>
        {canCreate && (
          <Button className="gap-1.5" onClick={() => setIsOpen(true)}>
            <Plus className="w-4 h-4" /> New Project
          </Button>
        )}
      </div>

      <div className="mb-6">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search projects..." className="pl-9" />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-40 rounded-lg border border-border bg-muted/30 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <FolderKanban className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <h3 className="text-lg font-heading font-semibold text-foreground mb-1">
            {search ? 'No matching projects' : 'No projects yet'}
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            {search ? 'Try a different search term' : 'Create your first project to get started'}
          </p>
          {!search && canCreate && (
            <Button onClick={() => setIsOpen(true)} className="gap-1.5">
              <Plus className="w-4 h-4" /> Create Project
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(project => (
            <Link
              key={project.id}
              to={`/projects/${project.id}`}
              className="group rounded-lg border border-border bg-card p-5 hover:border-primary/30 hover:shadow-sm transition-all"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <FolderKanban className="w-4 h-4 text-primary" />
                </div>
                <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${statusStyles[project.status] || ''}`}>
                  {project.status.replace('_', ' ')}
                </span>
              </div>
              <h3 className="font-heading font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
                {project.name}
              </h3>
              <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{project.description || 'No description'}</p>
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <span className="px-1.5 py-0.5 rounded bg-muted font-medium">
                  {methodologyLabel[project.methodology] || project.methodology}
                </span>
                {project.start_date && (
                  <span>{new Date(project.start_date).toLocaleDateString()}</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      <CreateProjectDialog open={isOpen} onOpenChange={setIsOpen} onCreated={fetchProjects} />
    </div>
  );
}
