import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useSOW } from '@/hooks/useSOW';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, FileText, Star, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import SOWDetail from './SOWDetail';

interface Props {
  projectId: string;
  projectName: string;
}

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  under_review: 'bg-warning/10 text-warning border-warning/20',
  approved: 'bg-success/10 text-success border-success/20',
  superseded: 'bg-destructive/10 text-destructive border-destructive/20',
};

export default function SOWModule({ projectId, projectName }: Props) {
  const { hasRole } = useAuth();
  const canManage = hasRole('admin') || hasRole('manager');
  const { sows, loading, fetchSOWs, createSOW, deleteSOW, setGoverning } = useSOW(projectId);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [effectiveDate, setEffectiveDate] = useState('');
  const [creating, setCreating] = useState(false);

  const [selectedSOWId, setSelectedSOWId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!title.trim()) return;
    setCreating(true);
    const sow = await createSOW(title.trim(), clientName.trim(), effectiveDate || null);
    if (sow) {
      setCreateOpen(false);
      setTitle(''); setClientName(''); setEffectiveDate('');
      setSelectedSOWId(sow.id);
    }
    setCreating(false);
  };

  if (selectedSOWId) {
    const sow = sows.find(s => s.id === selectedSOWId);
    return (
      <SOWDetail
        sow={sow || null}
        projectId={projectId}
        projectName={projectName}
        onBack={() => { setSelectedSOWId(null); fetchSOWs(); }}
        canManage={canManage}
        onRefresh={() => fetchSOWs()}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-heading font-bold text-foreground">Scope of Work</h2>
          <p className="text-sm text-muted-foreground">Manage project SOWs with AI-assisted creation and versioning</p>
        </div>
        {canManage && (
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5"><Plus className="w-3.5 h-3.5" /> New SOW</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Scope of Work</DialogTitle></DialogHeader>
              <div className="space-y-4 mt-2">
                <div className="space-y-1.5">
                  <Label>SOW Title</Label>
                  <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Phase 1 — MVP Development" />
                </div>
                <div className="space-y-1.5">
                  <Label>Client Name</Label>
                  <Input value={clientName} onChange={e => setClientName(e.target.value)} placeholder="e.g. Acme Corp" />
                </div>
                <div className="space-y-1.5">
                  <Label>Effective Date</Label>
                  <Input type="date" value={effectiveDate} onChange={e => setEffectiveDate(e.target.value)} />
                </div>
                <Button onClick={handleCreate} disabled={creating || !title.trim()} className="w-full">
                  {creating ? 'Creating...' : 'Create SOW'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {loading ? (
        <div className="text-sm text-muted-foreground py-8 text-center">Loading SOWs...</div>
      ) : sows.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">No Scope of Work documents yet</p>
            {canManage && <p className="text-xs text-muted-foreground mt-1">Create one to define your project scope</p>}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {sows.map(sow => (
            <Card key={sow.id} className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => setSelectedSOWId(sow.id)}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <FileText className="w-5 h-5 text-primary mt-0.5" />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-foreground">{sow.title}</h3>
                        {sow.is_governing && (
                          <Badge variant="outline" className="text-[10px] gap-1 bg-primary/5 border-primary/20 text-primary">
                            <Star className="w-2.5 h-2.5" /> Governing
                          </Badge>
                        )}
                      </div>
                      {sow.client_name && <p className="text-xs text-muted-foreground mt-0.5">{sow.client_name}</p>}
                      <div className="flex items-center gap-2 mt-1.5">
                        <Badge className={`text-[10px] capitalize ${STATUS_COLORS[sow.status] || ''}`}>
                          {sow.status.replace('_', ' ')}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground">v{sow.current_version}.0</span>
                        {sow.effective_date && (
                          <span className="text-[10px] text-muted-foreground">Effective: {sow.effective_date}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                      {!sow.is_governing && sow.status === 'approved' && (
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setGoverning(sow.id)} title="Set as Governing">
                          <Star className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDeleteId(sow.id)}>
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete SOW?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently delete this SOW and all its versions.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { if (deleteId) { deleteSOW(deleteId); setDeleteId(null); } }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
