import { useState, useEffect, useCallback } from 'react';
import { Milestone as MilestoneIcon, Plus, Loader2, CheckCircle2, Clock, Edit2, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAuditLog } from '@/hooks/useAuditLog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

interface Milestone {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  amount: number | null;
  start_date: string | null;
  end_date: string | null;
  completion_percentage: number;
  status: string;
  approval_status: string;
  approved_by: string | null;
  approved_at: string | null;
  sort_order: number | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface Props {
  projectId: string;
  projectName: string;
}

const statusStyles: Record<string, string> = {
  active: 'bg-primary/10 text-primary border-primary/20',
  completed: 'bg-success/10 text-success border-success/20',
  on_hold: 'bg-warning/10 text-warning border-warning/20',
  cancelled: 'bg-destructive/10 text-destructive border-destructive/20',
};

const approvalStyles: Record<string, string> = {
  pending: 'bg-warning/10 text-warning',
  approved: 'bg-success/10 text-success',
  rejected: 'bg-destructive/10 text-destructive',
};

export default function MilestonesModule({ projectId, projectName }: Props) {
  const { user, hasRole } = useAuth();
  const { logAction } = useAuditLog();
  const canManage = hasRole('admin') || hasRole('manager');

  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchMilestones = useCallback(async () => {
    const { data, error } = await supabase
      .from('milestones')
      .select('*')
      .eq('project_id', projectId)
      .order('sort_order');
    if (!error) setMilestones((data as unknown as Milestone[]) || []);
    setLoading(false);
  }, [projectId]);

  useEffect(() => { fetchMilestones(); }, [fetchMilestones]);

  const resetForm = () => {
    setName(''); setDescription(''); setAmount('');
    setStartDate(''); setEndDate('');
    setEditingId(null);
  };

  const openEdit = (m: Milestone) => {
    setEditingId(m.id);
    setName(m.name);
    setDescription(m.description || '');
    setAmount(m.amount?.toString() || '');
    setStartDate(m.start_date || '');
    setEndDate(m.end_date || '');
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!name.trim()) { toast.error('Name is required'); return; }
    setSubmitting(true);

    const payload = {
      project_id: projectId,
      name: name.trim(),
      description: description.trim() || null,
      amount: amount ? parseFloat(amount) : null,
      start_date: startDate || null,
      end_date: endDate || null,
    };

    if (editingId) {
      const { error } = await supabase.from('milestones').update(payload).eq('id', editingId);
      if (error) { toast.error(error.message); setSubmitting(false); return; }
      setMilestones(prev => prev.map(m => m.id === editingId ? { ...m, ...payload } : m));
      await logAction('milestone_updated', 'milestone', editingId, { name: payload.name });
      toast.success('Milestone updated');
    } else {
      const maxOrder = milestones.reduce((m, s) => Math.max(m, s.sort_order || 0), 0);
      const { data, error } = await supabase.from('milestones').insert({
        ...payload,
        sort_order: maxOrder + 1,
        created_by: user?.id,
      }).select().single();
      if (error) { toast.error(error.message); setSubmitting(false); return; }
      setMilestones(prev => [...prev, data as unknown as Milestone]);
      await logAction('milestone_created', 'milestone', (data as any)?.id, { name: payload.name });
      toast.success('Milestone created');
    }

    setDialogOpen(false);
    resetForm();
    setSubmitting(false);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const { error } = await supabase.from('milestones').delete().eq('id', deleteId);
    if (error) { toast.error(error.message); return; }
    setMilestones(prev => prev.filter(m => m.id !== deleteId));
    await logAction('milestone_deleted', 'milestone', deleteId);
    setDeleteId(null);
    toast.success('Milestone deleted');
  };

  const updateCompletion = async (id: string, pct: number) => {
    const newStatus = pct >= 100 ? 'completed' : 'active';
    const { error } = await supabase.from('milestones')
      .update({ completion_percentage: pct, status: newStatus })
      .eq('id', id);
    if (error) { toast.error(error.message); return; }
    setMilestones(prev => prev.map(m => m.id === id ? { ...m, completion_percentage: pct, status: newStatus } : m));
    if (pct >= 100) toast.success('Milestone marked as completed — pending approval');
  };

  const approveMilestone = async (id: string) => {
    if (!user) return;
    const { error } = await supabase.from('milestones').update({
      approval_status: 'approved',
      approved_by: user.id,
      approved_at: new Date().toISOString(),
    }).eq('id', id);
    if (error) { toast.error(error.message); return; }
    setMilestones(prev => prev.map(m => m.id === id ? {
      ...m, approval_status: 'approved', approved_by: user.id, approved_at: new Date().toISOString(),
    } : m));
    await logAction('milestone_approved', 'milestone', id);

    // Notify: milestone approved + invoice auto-generated
    const milestone = milestones.find(m => m.id === id);
    if (milestone?.created_by) {
      await supabase.from('notifications').insert({
        user_id: milestone.created_by,
        title: 'Milestone Approved — Invoice Generated',
        message: `"${milestone.name}" in ${projectName} has been approved. An invoice has been automatically generated.`,
        type: 'success',
        entity_type: 'milestone',
        entity_id: id,
      });
    }

    toast.success('Milestone approved — invoice auto-generated');
  };

  const rejectMilestone = async (id: string) => {
    const { error } = await supabase.from('milestones').update({ approval_status: 'rejected' }).eq('id', id);
    if (error) { toast.error(error.message); return; }
    setMilestones(prev => prev.map(m => m.id === id ? { ...m, approval_status: 'rejected' } : m));
    await logAction('milestone_rejected', 'milestone', id);
    toast.info('Milestone approval rejected');
  };

  if (loading) {
    return <div className="flex items-center justify-center h-40"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>;
  }

  const totalBudget = milestones.reduce((s, m) => s + (m.amount || 0), 0);
  const completedCount = milestones.filter(m => m.status === 'completed').length;
  const approvedCount = milestones.filter(m => m.approval_status === 'approved').length;

  return (
    <div className="space-y-4">
      {/* Summary bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{milestones.length}</span> milestones
            {' · '}<span className="font-medium text-success">{completedCount}</span> completed
            {' · '}<span className="font-medium text-primary">{approvedCount}</span> approved
          </div>
          {totalBudget > 0 && (
            <Badge variant="outline" className="text-xs font-mono">
              Total: ${totalBudget.toLocaleString()}
            </Badge>
          )}
        </div>
        {canManage && (
          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5">
                <Plus className="w-3.5 h-3.5" /> Add Milestone
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>{editingId ? 'Edit Milestone' : 'Create Milestone'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-2">
                <div className="space-y-1.5">
                  <Label>Name *</Label>
                  <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Phase 1 — Discovery" />
                </div>
                <div className="space-y-1.5">
                  <Label>Description</Label>
                  <Textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} placeholder="Milestone details..." />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label>Amount ($)</Label>
                    <Input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Start Date</Label>
                    <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>End Date</Label>
                    <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
                  </div>
                </div>
                <Button onClick={handleSubmit} disabled={submitting} className="w-full">
                  {submitting ? 'Saving...' : editingId ? 'Update Milestone' : 'Create Milestone'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Milestones list */}
      {milestones.length === 0 ? (
        <div className="text-center py-16">
          <MilestoneIcon className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <h3 className="text-lg font-heading font-semibold text-foreground mb-1">No milestones</h3>
          <p className="text-sm text-muted-foreground">Create milestones to track project phases and link them to invoicing</p>
        </div>
      ) : (
        <div className="space-y-2">
          {milestones.map(m => (
            <Card key={m.id} className="border border-border">
              <CardContent className="p-0">
                {/* Header row */}
                <div
                  className="flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => setExpandedId(expandedId === m.id ? null : m.id)}
                >
                  {expandedId === m.id
                    ? <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                    : <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground truncate">{m.name}</p>
                      <Badge variant="outline" className={`text-[10px] capitalize ${statusStyles[m.status] || ''}`}>
                        {m.status.replace('_', ' ')}
                      </Badge>
                      <Badge variant="secondary" className={`text-[10px] capitalize ${approvalStyles[m.approval_status] || ''}`}>
                        {m.approval_status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      {m.amount != null && m.amount > 0 && (
                        <span className="text-xs font-mono text-muted-foreground">${m.amount.toLocaleString()}</span>
                      )}
                      {m.start_date && m.end_date && (
                        <span className="text-xs text-muted-foreground">
                          {new Date(m.start_date).toLocaleDateString()} — {new Date(m.end_date).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 w-[180px]">
                    <Progress value={m.completion_percentage} className="h-2 flex-1" />
                    <span className="text-xs font-medium text-muted-foreground w-[36px] text-right">{m.completion_percentage}%</span>
                  </div>
                </div>

                {/* Expanded detail */}
                {expandedId === m.id && (
                  <div className="px-4 pb-4 pt-0 border-t border-border space-y-3">
                    {m.description && (
                      <p className="text-sm text-muted-foreground pt-3">{m.description}</p>
                    )}

                    {/* Completion slider */}
                    {canManage && m.status !== 'cancelled' && (
                      <div className="space-y-1.5 pt-2">
                        <Label className="text-xs">Completion: {m.completion_percentage}%</Label>
                        <input
                          type="range" min="0" max="100" step="5"
                          value={m.completion_percentage}
                          onChange={e => updateCompletion(m.id, parseInt(e.target.value))}
                          className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                        />
                      </div>
                    )}

                    {/* Approval actions */}
                    {canManage && m.status === 'completed' && m.approval_status === 'pending' && (
                      <div className="flex items-center gap-2 pt-2">
                        <p className="text-xs text-muted-foreground flex-1">
                          <Clock className="w-3 h-3 inline mr-1" />
                          Milestone completed — approve to enable invoicing
                        </p>
                        <Button size="sm" variant="outline" className="gap-1 text-xs text-destructive" onClick={() => rejectMilestone(m.id)}>
                          Reject
                        </Button>
                        <Button size="sm" className="gap-1 text-xs" onClick={() => approveMilestone(m.id)}>
                          <CheckCircle2 className="w-3 h-3" /> Approve
                        </Button>
                      </div>
                    )}

                    {m.approval_status === 'approved' && (
                      <div className="flex items-center gap-1.5 text-xs text-success pt-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approved{m.approved_at ? ` on ${new Date(m.approved_at).toLocaleDateString()}` : ''} — invoice auto-generated
                      </div>
                    )}

                    {/* Edit / Delete */}
                    {canManage && (
                      <div className="flex items-center gap-2 pt-2 border-t border-border">
                        <Button variant="ghost" size="sm" className="gap-1 text-xs" onClick={() => openEdit(m)}>
                          <Edit2 className="w-3 h-3" /> Edit
                        </Button>
                        <Button variant="ghost" size="sm" className="gap-1 text-xs text-destructive" onClick={() => setDeleteId(m.id)}>
                          <Trash2 className="w-3 h-3" /> Delete
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete milestone?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this milestone and unlink any associated tasks and invoices.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
