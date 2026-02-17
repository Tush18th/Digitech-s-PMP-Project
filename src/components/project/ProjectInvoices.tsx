import { useState, useEffect, useCallback } from 'react';
import { FileText, Loader2, Send, CheckCircle2, Eye, DollarSign, Clock, AlertTriangle, CreditCard, XCircle, Filter, Milestone as MilestoneIcon, Pencil, Save, X, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAuditLog } from '@/hooks/useAuditLog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';

interface Invoice {
  id: string;
  invoice_number: string;
  status: string;
  total_amount: number;
  tax_rate: number;
  notes: string;
  billing_type: string;
  due_date: string | null;
  created_at: string;
  milestone_id: string | null;
  project_id: string;
  payment_date: string | null;
  payment_mode: string | null;
  transaction_reference: string | null;
  cancelled_reason: string | null;
  cancelled_at: string | null;
  triggered_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
}

interface InvoiceItem {
  id: string;
  description: string;
  hours: number;
  rate: number;
  amount: number;
}

interface MilestoneRef {
  id: string;
  name: string;
  completion_percentage: number;
  approval_status: string;
}

interface Props {
  projectId: string;
  projectName: string;
}

const statusColors: Record<string, string> = {
  generated: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  draft: 'bg-muted text-muted-foreground',
  sent: 'bg-accent/80 text-accent-foreground',
  paid: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
  overdue: 'bg-destructive/10 text-destructive border-destructive/20',
  cancelled: 'bg-muted text-muted-foreground line-through',
};

const statusLabels: Record<string, string> = {
  generated: 'Generated',
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue',
  cancelled: 'Cancelled',
};

export default function ProjectInvoices({ projectId, projectName }: Props) {
  const { user, hasRole } = useAuth();
  const { logAction } = useAuditLog();
  const isAdmin = hasRole('admin');

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [milestones, setMilestones] = useState<MilestoneRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailSheet, setDetailSheet] = useState<Invoice | null>(null);
  const [detailItems, setDetailItems] = useState<InvoiceItem[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  // Edit mode
  const [editing, setEditing] = useState(false);
  const [editNotes, setEditNotes] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editTaxRate, setEditTaxRate] = useState(0);
  const [editItems, setEditItems] = useState<InvoiceItem[]>([]);
  const [saving, setSaving] = useState(false);

  // Dialogs
  const [cancelDialog, setCancelDialog] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [paymentDialog, setPaymentDialog] = useState<string | null>(null);
  const [paymentDate, setPaymentDate] = useState('');
  const [paymentMode, setPaymentMode] = useState('');
  const [transRef, setTransRef] = useState('');

  const fetchData = useCallback(async () => {
    const [invRes, msRes] = await Promise.all([
      supabase.from('invoices').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
      supabase.from('milestones').select('id, name, completion_percentage, approval_status').eq('project_id', projectId).order('sort_order'),
    ]);

    let invList = (invRes.data as unknown as Invoice[]) || [];
    const today = new Date().toISOString().split('T')[0];
    invList = invList.map(inv => {
      if (inv.due_date && inv.due_date < today && ['generated', 'sent'].includes(inv.status)) {
        return { ...inv, status: 'overdue' };
      }
      return inv;
    });

    setInvoices(invList);
    setMilestones((msRes.data as unknown as MilestoneRef[]) || []);
    setLoading(false);
  }, [projectId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const getMilestoneName = (milestoneId: string | null) => {
    if (!milestoneId) return '—';
    return milestones.find(m => m.id === milestoneId)?.name || '—';
  };

  const updateStatus = async (id: string, newStatus: string, actionLabel: string) => {
    if (!isAdmin) { toast.error('Only Super Admin can manage invoices'); return; }
    const updateData: Record<string, unknown> = { status: newStatus };
    if (newStatus === 'approved') {
      updateData.approved_by = user?.id;
      updateData.approved_at = new Date().toISOString();
    }
    await supabase.from('invoices').update(updateData).eq('id', id);
    await logAction(`invoice_${actionLabel}`, 'invoice', id);
    setInvoices(prev => prev.map(i => i.id === id ? { ...i, ...updateData } as Invoice : i));
    if (detailSheet?.id === id) setDetailSheet(prev => prev ? { ...prev, ...updateData } as Invoice : null);
    toast.success(`Invoice ${actionLabel}`);
  };

  const handleCancel = async () => {
    if (!cancelDialog || !cancelReason.trim()) { toast.error('Reason is required'); return; }
    const updateData = {
      status: 'cancelled',
      cancelled_reason: cancelReason,
      cancelled_at: new Date().toISOString(),
    };
    await supabase.from('invoices').update(updateData).eq('id', cancelDialog);
    await logAction('invoice_cancelled', 'invoice', cancelDialog, { reason: cancelReason });
    setInvoices(prev => prev.map(i => i.id === cancelDialog ? { ...i, ...updateData } : i));
    if (detailSheet?.id === cancelDialog) setDetailSheet(prev => prev ? { ...prev, ...updateData } as Invoice : null);
    setCancelDialog(null);
    setCancelReason('');
    toast.success('Invoice cancelled');
  };

  const handleMarkPaid = async () => {
    if (!paymentDialog) return;
    const updateData = {
      status: 'paid',
      payment_date: paymentDate || new Date().toISOString().split('T')[0],
      payment_mode: paymentMode || null,
      transaction_reference: transRef || null,
    };
    await supabase.from('invoices').update(updateData).eq('id', paymentDialog);
    await logAction('invoice_paid', 'invoice', paymentDialog, updateData);
    setInvoices(prev => prev.map(i => i.id === paymentDialog ? { ...i, ...updateData } : i));
    if (detailSheet?.id === paymentDialog) setDetailSheet(prev => prev ? { ...prev, ...updateData } as Invoice : null);
    setPaymentDialog(null);
    setPaymentDate('');
    setPaymentMode('');
    setTransRef('');
    toast.success('Invoice marked as paid');
  };

  const openDetail = async (inv: Invoice) => {
    setDetailSheet(inv);
    setEditing(false);
    setDetailLoading(true);
    const { data } = await supabase.from('invoice_items').select('*').eq('invoice_id', inv.id);
    setDetailItems((data as unknown as InvoiceItem[]) || []);
    setDetailLoading(false);
  };

  const startEditing = () => {
    if (!detailSheet) return;
    setEditNotes(detailSheet.notes || '');
    setEditDueDate(detailSheet.due_date || '');
    setEditTaxRate(detailSheet.tax_rate || 0);
    setEditItems(detailItems.map(i => ({ ...i })));
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
  };

  const addEditItem = () => {
    setEditItems(prev => [...prev, { id: `new-${Date.now()}`, description: '', hours: 0, rate: 0, amount: 0 }]);
  };

  const removeEditItem = (idx: number) => {
    setEditItems(prev => prev.filter((_, i) => i !== idx));
  };

  const updateEditItem = (idx: number, field: keyof InvoiceItem, value: string | number) => {
    setEditItems(prev => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: value };
      if (field === 'hours' || field === 'rate') {
        updated[idx].amount = Number(updated[idx].hours) * Number(updated[idx].rate);
      }
      return updated;
    });
  };

  const handleSaveEdit = async () => {
    if (!detailSheet || !isAdmin) return;
    setSaving(true);

    const subtotal = editItems.reduce((s, i) => s + Number(i.amount), 0);
    const totalAmount = subtotal * (1 + editTaxRate / 100);

    // Update invoice
    const { error: invError } = await supabase.from('invoices').update({
      notes: editNotes,
      due_date: editDueDate || null,
      tax_rate: editTaxRate,
      total_amount: Math.round(totalAmount * 100) / 100,
    }).eq('id', detailSheet.id);

    if (invError) { toast.error('Failed to save invoice'); setSaving(false); return; }

    // Delete existing items and re-insert
    await supabase.from('invoice_items').delete().eq('invoice_id', detailSheet.id);

    if (editItems.length > 0) {
      const itemsToInsert = editItems.map(i => ({
        invoice_id: detailSheet.id,
        description: i.description,
        hours: Number(i.hours),
        rate: Number(i.rate),
        amount: Number(i.amount),
      }));
      await supabase.from('invoice_items').insert(itemsToInsert);
    }

    await logAction('invoice_edited', 'invoice', detailSheet.id, { notes: editNotes, total_amount: totalAmount });

    // Refresh
    const updatedInv = { ...detailSheet, notes: editNotes, due_date: editDueDate || null, tax_rate: editTaxRate, total_amount: Math.round(totalAmount * 100) / 100 };
    setDetailSheet(updatedInv);
    setInvoices(prev => prev.map(i => i.id === detailSheet.id ? updatedInv : i));

    const { data: freshItems } = await supabase.from('invoice_items').select('*').eq('invoice_id', detailSheet.id);
    setDetailItems((freshItems as unknown as InvoiceItem[]) || []);

    setEditing(false);
    setSaving(false);
    toast.success('Invoice updated');
  };

  let filtered = invoices;
  if (statusFilter !== 'all') filtered = filtered.filter(i => i.status === statusFilter);

  const stats = {
    total: invoices.reduce((s, i) => s + i.total_amount, 0),
    paid: invoices.filter(i => i.status === 'paid').reduce((s, i) => s + i.total_amount, 0),
    pending: invoices.filter(i => ['generated', 'sent'].includes(i.status)).reduce((s, i) => s + i.total_amount, 0),
    overdue: invoices.filter(i => i.status === 'overdue').reduce((s, i) => s + i.total_amount, 0),
  };

  if (loading) {
    return <div className="flex items-center justify-center h-40"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>;
  }

  const editSubtotal = editItems.reduce((s, i) => s + Number(i.amount), 0);
  const editTotal = editSubtotal * (1 + editTaxRate / 100);

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">Total</span>
            </div>
            <p className="text-xl font-heading font-bold text-foreground">${stats.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span className="text-xs font-medium text-muted-foreground">Paid</span>
            </div>
            <p className="text-xl font-heading font-bold text-emerald-600">${stats.paid.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="w-4 h-4 text-warning" />
              <span className="text-xs font-medium text-muted-foreground">Pending</span>
            </div>
            <p className="text-xl font-heading font-bold text-warning">${stats.pending.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="w-4 h-4 text-destructive" />
              <span className="text-xs font-medium text-muted-foreground">Overdue</span>
            </div>
            <p className="text-xl font-heading font-bold text-destructive">${stats.overdue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-[150px] text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {Object.entries(statusLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground ml-auto">{filtered.length} invoice{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Invoice List */}
      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <FileText className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <h3 className="text-lg font-heading font-semibold text-foreground mb-1">No invoices yet</h3>
          <p className="text-sm text-muted-foreground">Invoices are auto-generated when milestones are approved at 100% completion.</p>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Milestone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(inv => (
                <TableRow key={inv.id} className="cursor-pointer" onClick={() => openDetail(inv)}>
                  <TableCell className="font-medium text-foreground">#{inv.invoice_number}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <MilestoneIcon className="w-3 h-3 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">{getMilestoneName(inv.milestone_id)}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`text-[10px] ${statusColors[inv.status] || ''}`}>
                      {statusLabels[inv.status] || inv.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-heading font-bold text-foreground">${inv.total_amount.toFixed(2)}</TableCell>
                  <TableCell className={`text-sm ${inv.status === 'overdue' ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
                    {inv.due_date || '—'}
                  </TableCell>
                  <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openDetail(inv)}>
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      {isAdmin && inv.status === 'generated' && (
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => updateStatus(inv.id, 'sent', 'sent')}>
                          <Send className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {isAdmin && (inv.status === 'sent' || inv.status === 'overdue') && (
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-600" onClick={() => { setPaymentDialog(inv.id); setPaymentDate(new Date().toISOString().split('T')[0]); }}>
                          <CreditCard className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {isAdmin && !['paid', 'cancelled'].includes(inv.status) && (
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setCancelDialog(inv.id)}>
                          <XCircle className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Detail Sheet */}
      <Sheet open={!!detailSheet} onOpenChange={o => { if (!o) { setDetailSheet(null); setEditing(false); } }}>
        <SheetContent className="sm:max-w-[580px] overflow-y-auto">
          {detailSheet && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  #{detailSheet.invoice_number}
                  <Badge variant="outline" className={`text-[10px] ${statusColors[detailSheet.status] || ''}`}>
                    {statusLabels[detailSheet.status] || detailSheet.status}
                  </Badge>
                  {isAdmin && !editing && !['paid', 'cancelled'].includes(detailSheet.status) && (
                    <Button variant="outline" size="sm" className="ml-auto gap-1 text-xs h-7" onClick={startEditing}>
                      <Pencil className="w-3 h-3" /> Edit
                    </Button>
                  )}
                </SheetTitle>
              </SheetHeader>

              <div className="mt-6 space-y-6">
                {/* Invoice Info */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Project</p>
                    <p className="font-medium text-foreground">{projectName}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Milestone</p>
                    <p className="font-medium text-foreground">{getMilestoneName(detailSheet.milestone_id)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Created</p>
                    <p className="font-medium text-foreground">{new Date(detailSheet.created_at).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Due Date</p>
                    {editing ? (
                      <Input type="date" value={editDueDate} onChange={e => setEditDueDate(e.target.value)} className="h-8 text-sm mt-1" />
                    ) : (
                      <p className={`font-medium ${detailSheet.status === 'overdue' ? 'text-destructive' : 'text-foreground'}`}>{detailSheet.due_date || '—'}</p>
                    )}
                  </div>
                </div>

                {/* Notes */}
                {(editing || detailSheet.notes) && (
                  <>
                    <Separator />
                    <div>
                      <Label className="text-xs text-muted-foreground">Notes</Label>
                      {editing ? (
                        <Textarea value={editNotes} onChange={e => setEditNotes(e.target.value)} rows={3} className="mt-1 text-sm" placeholder="Invoice notes..." />
                      ) : (
                        <p className="text-sm text-foreground mt-1">{detailSheet.notes || '—'}</p>
                      )}
                    </div>
                  </>
                )}

                {/* Payment info */}
                {detailSheet.status === 'paid' && (
                  <>
                    <Separator />
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Payment Date</p>
                        <p className="font-medium text-emerald-600">{detailSheet.payment_date || '—'}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Payment Mode</p>
                        <p className="font-medium text-foreground">{detailSheet.payment_mode || '—'}</p>
                      </div>
                      {detailSheet.transaction_reference && (
                        <div className="col-span-2">
                          <p className="text-muted-foreground">Transaction Reference</p>
                          <p className="font-medium text-foreground font-mono text-xs">{detailSheet.transaction_reference}</p>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {detailSheet.status === 'cancelled' && detailSheet.cancelled_reason && (
                  <>
                    <Separator />
                    <div className="p-3 rounded-lg bg-destructive/5 border border-destructive/20">
                      <p className="text-xs font-medium text-destructive mb-1">Cancellation Reason</p>
                      <p className="text-sm text-foreground">{detailSheet.cancelled_reason}</p>
                    </div>
                  </>
                )}

                <Separator />

                {/* Line Items */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-medium text-foreground">Line Items</h4>
                    {editing && (
                      <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={addEditItem}>
                        <Plus className="w-3 h-3" /> Add Item
                      </Button>
                    )}
                  </div>

                  {editing ? (
                    <div className="space-y-3">
                      {editItems.map((item, idx) => (
                        <div key={item.id} className="p-3 rounded-lg border border-border bg-muted/30 space-y-2">
                          <div className="flex items-start gap-2">
                            <div className="flex-1">
                              <Label className="text-xs text-muted-foreground">Description</Label>
                              <Input value={item.description} onChange={e => updateEditItem(idx, 'description', e.target.value)} className="h-8 text-sm mt-0.5" />
                            </div>
                            <Button variant="ghost" size="icon" className="h-7 w-7 mt-4 text-destructive" onClick={() => removeEditItem(idx)}>
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <Label className="text-xs text-muted-foreground">Hours</Label>
                              <Input type="number" value={item.hours} onChange={e => updateEditItem(idx, 'hours', parseFloat(e.target.value) || 0)} className="h-8 text-sm mt-0.5" />
                            </div>
                            <div>
                              <Label className="text-xs text-muted-foreground">Rate</Label>
                              <Input type="number" value={item.rate} onChange={e => updateEditItem(idx, 'rate', parseFloat(e.target.value) || 0)} className="h-8 text-sm mt-0.5" />
                            </div>
                            <div>
                              <Label className="text-xs text-muted-foreground">Amount</Label>
                              <Input type="number" value={item.amount} onChange={e => updateEditItem(idx, 'amount', parseFloat(e.target.value) || 0)} className="h-8 text-sm mt-0.5" />
                            </div>
                          </div>
                        </div>
                      ))}
                      {editItems.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-4">No items. Click "Add Item" to create one.</p>
                      )}
                    </div>
                  ) : detailLoading ? (
                    <div className="flex justify-center py-4"><Loader2 className="w-4 h-4 animate-spin" /></div>
                  ) : detailItems.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No line items recorded.</p>
                  ) : (
                    <div className="rounded-md border border-border overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-xs">Description</TableHead>
                            <TableHead className="text-xs text-right">Hours</TableHead>
                            <TableHead className="text-xs text-right">Rate</TableHead>
                            <TableHead className="text-xs text-right">Amount</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {detailItems.map(item => (
                            <TableRow key={item.id}>
                              <TableCell className="text-sm">{item.description}</TableCell>
                              <TableCell className="text-sm text-right">{item.hours}</TableCell>
                              <TableCell className="text-sm text-right">${item.rate.toFixed(2)}</TableCell>
                              <TableCell className="text-sm text-right font-medium">${item.amount.toFixed(2)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>

                <Separator />

                {/* Totals */}
                {editing ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Label className="text-xs text-muted-foreground w-20">Tax Rate %</Label>
                      <Input type="number" value={editTaxRate} onChange={e => setEditTaxRate(parseFloat(e.target.value) || 0)} className="h-8 text-sm w-24" />
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span className="font-medium text-foreground">${editSubtotal.toFixed(2)}</span>
                      </div>
                      {editTaxRate > 0 && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Tax ({editTaxRate}%)</span>
                          <span className="font-medium text-foreground">${(editSubtotal * editTaxRate / 100).toFixed(2)}</span>
                        </div>
                      )}
                      <Separator />
                      <div className="flex justify-between text-base">
                        <span className="font-semibold text-foreground">Total</span>
                        <span className="font-heading font-bold text-foreground">${editTotal.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="font-medium text-foreground">${(detailSheet.total_amount / (1 + detailSheet.tax_rate / 100)).toFixed(2)}</span>
                    </div>
                    {detailSheet.tax_rate > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Tax ({detailSheet.tax_rate}%)</span>
                        <span className="font-medium text-foreground">${(detailSheet.total_amount - detailSheet.total_amount / (1 + detailSheet.tax_rate / 100)).toFixed(2)}</span>
                      </div>
                    )}
                    <Separator />
                    <div className="flex justify-between text-base">
                      <span className="font-semibold text-foreground">Total</span>
                      <span className="font-heading font-bold text-foreground">${detailSheet.total_amount.toFixed(2)}</span>
                    </div>
                  </div>
                )}

                {/* Actions */}
                {editing ? (
                  <>
                    <Separator />
                    <div className="flex gap-2 justify-end">
                      <Button variant="outline" size="sm" className="gap-1" onClick={cancelEditing} disabled={saving}>
                        <X className="w-3.5 h-3.5" /> Discard
                      </Button>
                      <Button size="sm" className="gap-1" onClick={handleSaveEdit} disabled={saving}>
                        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        Save Changes
                      </Button>
                    </div>
                  </>
                ) : isAdmin && detailSheet.status !== 'cancelled' && detailSheet.status !== 'paid' ? (
                  <>
                    <Separator />
                    <div className="flex flex-wrap gap-2">
                      {detailSheet.status === 'generated' && (
                        <Button size="sm" className="gap-1" onClick={() => updateStatus(detailSheet.id, 'sent', 'sent')}>
                          <Send className="w-3.5 h-3.5" /> Send to Client
                        </Button>
                      )}
                      {(detailSheet.status === 'sent' || detailSheet.status === 'overdue') && (
                        <Button size="sm" className="gap-1" onClick={() => { setPaymentDialog(detailSheet.id); setPaymentDate(new Date().toISOString().split('T')[0]); }}>
                          <CreditCard className="w-3.5 h-3.5" /> Mark as Paid
                        </Button>
                      )}
                      <Button size="sm" variant="destructive" className="gap-1" onClick={() => setCancelDialog(detailSheet.id)}>
                        <XCircle className="w-3.5 h-3.5" /> Cancel Invoice
                      </Button>
                    </div>
                  </>
                ) : null}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Cancel Dialog */}
      <Dialog open={!!cancelDialog} onOpenChange={o => { if (!o) { setCancelDialog(null); setCancelReason(''); } }}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader><DialogTitle>Cancel Invoice</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <p className="text-sm text-muted-foreground">This action will be logged in the audit trail.</p>
            <div className="space-y-1.5">
              <Label>Reason *</Label>
              <Textarea value={cancelReason} onChange={e => setCancelReason(e.target.value)} placeholder="Reason for cancellation..." rows={3} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => { setCancelDialog(null); setCancelReason(''); }}>Back</Button>
              <Button variant="destructive" onClick={handleCancel} disabled={!cancelReason.trim()}>Cancel Invoice</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <Dialog open={!!paymentDialog} onOpenChange={o => { if (!o) { setPaymentDialog(null); setPaymentDate(''); setPaymentMode(''); setTransRef(''); } }}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader><DialogTitle>Record Payment</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Payment Date</Label>
              <Input type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Payment Mode</Label>
              <Select value={paymentMode} onValueChange={setPaymentMode}>
                <SelectTrigger><SelectValue placeholder="Select mode" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="credit_card">Credit Card</SelectItem>
                  <SelectItem value="paypal">PayPal</SelectItem>
                  <SelectItem value="stripe">Stripe</SelectItem>
                  <SelectItem value="check">Check</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Transaction Reference</Label>
              <Input value={transRef} onChange={e => setTransRef(e.target.value)} placeholder="e.g. TXN-123456" />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPaymentDialog(null)}>Cancel</Button>
              <Button onClick={handleMarkPaid} className="gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Confirm Payment</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
