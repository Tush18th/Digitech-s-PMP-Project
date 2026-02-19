import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Briefcase, Plus, MoreHorizontal, Trash2 } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';

interface Portfolio {
  id: string;
  name: string;
  description: string;
  status: string;
  owner_id: string | null;
  created_at: string;
}

interface PortfolioWithStats extends Portfolio {
  projectCount: number;
}

export default function Portfolios() {
  const { user, hasRole } = useAuth();
  const canManage = hasRole('admin') || hasRole('manager');
  const [portfolios, setPortfolios] = useState<PortfolioWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('active');

  const fetchPortfolios = async () => {
    // Mock data
    await new Promise(resolve => setTimeout(resolve, 800));

    const mockPortfolios: Portfolio[] = [
      { id: '1', name: 'Web Development', description: 'All web dev projects', status: 'active', owner_id: user?.id || null, created_at: new Date().toISOString() },
      { id: '2', name: 'Mobile Apps', description: 'Mobile application projects', status: 'active', owner_id: user?.id || null, created_at: new Date().toISOString() },
    ];

    const mockPortfolioProjects = [
      { portfolio_id: '1' }, { portfolio_id: '1' },
      { portfolio_id: '2' },
    ];

    setPortfolios(mockPortfolios.map(p => ({
      ...p,
      projectCount: mockPortfolioProjects.filter(x => x.portfolio_id === p.id).length,
    })));
    setLoading(false);
  };

  useEffect(() => { fetchPortfolios(); }, []);

  const handleCreate = async () => {
    if (!name.trim()) return;

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));

    const newPortfolio: PortfolioWithStats = {
      id: Math.random().toString(36).substr(2, 9),
      name: name.trim(),
      description,
      status,
      owner_id: user?.id || null,
      created_at: new Date().toISOString(),
      projectCount: 0
    };

    setPortfolios([newPortfolio, ...portfolios]);
    toast.success('Portfolio created');
    setName(''); setDescription(''); setStatus('active'); setDialogOpen(false);
  };

  const handleDelete = async (id: string) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    setPortfolios(portfolios.filter(p => p.id !== id));
    toast.success('Portfolio deleted');
  };

  if (!canManage) {
    return (
      <div className="p-6 text-center">
        <Briefcase className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
        <h3 className="text-lg font-heading font-semibold text-foreground mb-1">Access Restricted</h3>
        <p className="text-sm text-muted-foreground">Portfolios are available for Admins and Managers</p>
      </div>
    );
  }

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  const statusColor: Record<string, string> = {
    active: 'bg-success/10 text-success border-success/20',
    on_hold: 'bg-warning/10 text-warning border-warning/20',
    completed: 'bg-muted text-muted-foreground border-border',
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Portfolios</h1>
          <p className="text-sm text-muted-foreground mt-1">{portfolios.length} portfolios</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="w-4 h-4 mr-1" />New Portfolio</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Portfolio</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <Input placeholder="Portfolio name" value={name} onChange={e => setName(e.target.value)} />
              <Textarea placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} rows={3} />
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="on_hold">On Hold</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={handleCreate} className="w-full">Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {portfolios.length === 0 ? (
        <div className="text-center py-16">
          <Briefcase className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">No portfolios yet. Create one to group projects.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {portfolios.map(p => (
            <Card key={p.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <Link to={`/portfolios/${p.id}`} className="flex-1 min-w-0">
                    <h3 className="font-heading font-semibold text-foreground truncate hover:text-primary transition-colors">{p.name}</h3>
                  </Link>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0"><MoreHorizontal className="w-4 h-4" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(p.id)}>
                        <Trash2 className="w-4 h-4 mr-2" />Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                {p.description && <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{p.description}</p>}
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={statusColor[p.status] || ''}>{p.status.replace('_', ' ')}</Badge>
                  <span className="text-xs text-muted-foreground">{p.projectCount} projects</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
