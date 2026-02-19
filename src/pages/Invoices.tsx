import { useState, useEffect, useCallback } from 'react';
import { FileText, Loader2, Send, CheckCircle2, Eye, Download, DollarSign, Clock, Milestone, Trash2, AlertTriangle, CreditCard, XCircle, Filter } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  period_start: string | null;
  period_end: string | null;
  created_at: string;
  created_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
  milestone_id: string | null;
  project_id: string;
  projects: { name: string } | null;
  client_user_id: string | null;
  payment_date: string | null;
  payment_mode: string | null;
  transaction_reference: string | null;
  cancelled_reason: string | null;
  cancelled_at: string | null;
  triggered_by: string | null;
}

interface InvoiceItem {
  id: string;
  description: string;
  hours: number;
  rate: number;
  amount: number;
}

const statusColors: Record<string, string> = {
  generated: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  draft: 'bg-muted text-muted-foreground',
  pending_approval: 'bg-warning/10 text-warning border-warning/20',
  approved: 'bg-primary/10 text-primary border-primary/20',
  sent: 'bg-accent/80 text-accent-foreground',
  paid: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
  overdue: 'bg-destructive/10 text-destructive border-destructive/20',
  cancelled: 'bg-muted text-muted-foreground line-through',
};

const statusLabels: Record<string, string> = {
  generated: 'Generated',
  draft: 'Draft',
  pending_approval: 'Pending Approval',
  approved: 'Approved',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue',
  cancelled: 'Cancelled',
};

export default function Invoices() {
  const { user, hasRole } = useAuth();
  const { logAction } = useAuditLog();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailSheet, setDetailSheet] = useState<Invoice | null>(null);
  const [detailItems, setDetailItems] = useState<InvoiceItem[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [cancelDialog, setCancelDialog] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [paymentDialog, setPaymentDialog] = useState<string | null>(null);
  const [paymentDate, setPaymentDate] = useState('');
  const [paymentMode, setPaymentMode] = useState('');
  const [transRef, setTransRef] = useState('');

  const isAdmin = hasRole('admin');

  const fetchAll = useCallback(async () => {
    // Mock data
    await new Promise(resolve => setTimeout(resolve, 800));

    const mockInvoices: Invoice[] = [
      {
        id: '1', invoice_number: 'INV-2024-001', status: 'paid', total_amount: 5000, tax_rate: 10, notes: 'Web development services', billing_type: 'milestone',
        due_date: '2024-02-15', period_start: null, period_end: null, created_at: '2024-01-15T10:00:00Z', created_by: 'u1', approved_by: 'u1', approved_at: '2024-01-16T10:00:00Z',
        milestone_id: 'm1', project_id: '1', projects: { name: 'Website Redesign' }, client_user_id: 'c1',
        payment_date: '2024-02-10', payment_mode: 'bank_transfer', transaction_reference: 'TXN-12345', cancelled_reason: null, cancelled_at: null, triggered_by: null
      },
      {
        id: '2', invoice_number: 'INV-2024-002', status: 'sent', total_amount: 2500, tax_rate: 10, notes: 'Mobile app design', billing_type: 'milestone',
        due_date: '2024-03-01', period_start: null, period_end: null, created_at: '2024-02-10T10:00:00Z', created_by: 'u1', approved_by: 'u1', approved_at: '2024-02-11T10:00:00Z',
        milestone_id: 'm2', project_id: '2', projects: { name: 'Mobile App Launch' }, client_user_id: 'c2',
        payment_date: null, payment_mode: null, transaction_reference: null, cancelled_reason: null, cancelled_at: null, triggered_by: null
      },
      {
        id: '3', invoice_number: 'INV-2024-003', status: 'generated', total_amount: 1200, tax_rate: 10, notes: 'Consulting', billing_type: 'hourly',
        due_date: '2024-03-15', period_start: '2024-02-01', period_end: '2024-02-28', created_at: '2024-03-01T10:00:00Z', created_by: 'u1', approved_by: null, approved_at: null,
        milestone_id: null, project_id: '1', projects: { name: 'Website Redesign' }, client_user_id: 'c1',
        payment_date: null, payment_mode: null, transaction_reference: null, cancelled_reason: null, cancelled_at: null, triggered_by: null
      }
    ];

    let invList = mockInvoices;

    // Auto-detect overdue invoices
    const today = new Date().toISOString().split('T')[0];
    invList = invList.map(inv => {
      if (inv.due_date && inv.due_date < today && ['generated', 'sent', 'approved'].includes(inv.status)) {
        return { ...inv, status: 'overdue' };
      }
      return inv;
    });

    setInvoices(invList);
    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const projects = [...new Map(invoices.map(i => [i.project_id, i.projects?.name || 'Unknown'])).entries()].map(([id, name]) => ({ id, name }));

  const updateStatus = async (id: string, newStatus: string, actionLabel: string) => {
    if (!isAdmin) { toast.error('Only Super Admin can manage invoices'); return; }

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const updateData: any = { status: newStatus };
    if (newStatus === 'approved') {
      updateData.approved_by = user?.id;
      updateData.approved_at = new Date().toISOString();
    }

    await logAction(`invoice_${actionLabel}`, 'invoice', id);
    setInvoices(prev => prev.map(i => i.id === id ? { ...i, ...updateData } : i));
    if (detailSheet?.id === id) setDetailSheet(prev => prev ? { ...prev, ...updateData } : null);
    toast.success(`Invoice ${actionLabel}`);
  };

  const handleCancel = async () => {
    if (!cancelDialog || !cancelReason.trim()) { toast.error('Reason is required'); return; }

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 600));

    await logAction('invoice_cancelled', 'invoice', cancelDialog, { reason: cancelReason });
    setInvoices(prev => prev.map(i => i.id === cancelDialog ? { ...i, status: 'cancelled', cancelled_reason: cancelReason } : i));
    if (detailSheet?.id === cancelDialog) setDetailSheet(prev => prev ? { ...prev, status: 'cancelled', cancelled_reason: cancelReason } : null);
    setCancelDialog(null);
    setCancelReason('');
    toast.success('Invoice cancelled');
  };

  const handleMarkPaid = async () => {
    if (!paymentDialog) return;

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const updateData = {
      status: 'paid',
      payment_date: paymentDate || new Date().toISOString().split('T')[0],
      payment_mode: paymentMode || null,
      transaction_reference: transRef || null,
    };
    await logAction('invoice_paid', 'invoice', paymentDialog, updateData);
    setInvoices(prev => prev.map(i => i.id === paymentDialog ? { ...i, ...updateData } : i));
    if (detailSheet?.id === paymentDialog) setDetailSheet(prev => prev ? { ...prev, ...updateData } : null);
    setPaymentDialog(null);
    setPaymentDate('');
    setPaymentMode('');
    setTransRef('');
    toast.success('Invoice marked as paid');
  };

  const openDetail = async (inv: Invoice) => {
    setDetailSheet(inv);
    setDetailLoading(true);

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 400));

    const mockItems: InvoiceItem[] = [
      { id: '1', description: 'Design - Homepage', hours: 10, rate: 50, amount: 500 },
      { id: '2', description: 'Design - Dashboard', hours: 20, rate: 50, amount: 1000 },
    ];
    setDetailItems(mockItems);
    setDetailLoading(false);
  };

  let filteredInvoices = invoices;
  if (statusFilter !== 'all') filteredInvoices = filteredInvoices.filter(i => i.status === statusFilter);
  if (projectFilter !== 'all') filteredInvoices = filteredInvoices.filter(i => i.project_id === projectFilter);

  const stats = {
    total: invoices.reduce((s, i) => s + i.total_amount, 0),
    paid: invoices.filter(i => i.status === 'paid').reduce((s, i) => s + i.total_amount, 0),
    pending: invoices.filter(i => ['generated', 'sent', 'approved'].includes(i.status)).reduce((s, i) => s + i.total_amount, 0),
    overdue: invoices.filter(i => i.status === 'overdue').reduce((s, i) => s + i.total_amount, 0),
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-heading font-bold text-foreground">Invoices</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Invoices are auto-generated when milestones are approved · {invoices.length} total
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1.5"><DollarSign className="w-4 h-4" /> Total Revenue</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-heading font-bold text-foreground">${stats.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Paid</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-heading font-bold text-emerald-600">${stats.paid.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1.5"><Clock className="w-4 h-4" /> Pending</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-heading font-bold text-warning">${stats.pending.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Overdue</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-heading font-bold text-destructive">${stats.overdue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p></CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-[150px] text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {Object.entries(statusLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={projectFilter} onValueChange={setProjectFilter}>
          <SelectTrigger className="h-8 w-[180px] text-xs"><SelectValue placeholder="Project" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Projects</SelectItem>
            {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Invoice List */}
      {filteredInvoices.length === 0 ? (
        <div className="text-center py-16">
          <FileText className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <h3 className="text-lg font-heading font-semibold text-foreground mb-1">No invoices</h3>
          <p className="text-sm text-muted-foreground">
            Invoices are automatically generated when milestones are approved.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Project</TableHead>
                <TableHead>Milestone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInvoices.map(inv => (
                <TableRow key={inv.id} className="cursor-pointer" onClick={() => openDetail(inv)}>
                  <TableCell className="font-medium text-foreground">#{inv.invoice_number}</TableCell>
                  <TableCell className="text-muted-foreground">{inv.projects?.name || '—'}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px] gap-1">
                      <Milestone className="w-3 h-3" /> {inv.billing_type === 'milestone' ? 'Milestone' : 'Hourly'}
                    </Badge>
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
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Detail Sheet */}
      <Sheet open={!!detailSheet} onOpenChange={(o) => { if (!o) setDetailSheet(null); }}>
        <SheetContent className="sm:max-w-[540px] overflow-y-auto">
          {detailSheet && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  #{detailSheet.invoice_number}
                  <Badge variant="outline" className={`text-[10px] ${statusColors[detailSheet.status] || ''}`}>
                    {statusLabels[detailSheet.status] || detailSheet.status}
                  </Badge>
                </SheetTitle>
              </SheetHeader>

              <div className="mt-6 space-y-6">
                {/* Meta */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Project</p>
                    <p className="font-medium text-foreground">{detailSheet.projects?.name}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Billing Type</p>
                    <p className="font-medium text-foreground capitalize">{detailSheet.billing_type || 'milestone'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Created</p>
                    <p className="font-medium text-foreground">{new Date(detailSheet.created_at).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Due Date</p>
                    <p className={`font-medium ${detailSheet.status === 'overdue' ? 'text-destructive' : 'text-foreground'}`}>{detailSheet.due_date || '—'}</p>
                  </div>
                </div>

                {/* Payment Info */}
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

                {/* Cancellation Info */}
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
                  <h4 className="text-sm font-medium text-foreground mb-3">Line Items</h4>
                  {detailLoading ? (
                    <div className="flex justify-center py-4"><Loader2 className="w-4 h-4 animate-spin" /></div>
                  ) : detailItems.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No line items recorded.</p>
                  ) : (
                    <div className="rounded-md border border-border overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-xs">Description</TableHead>
                            <TableHead className="text-xs text-right">Amount</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {detailItems.map(item => (
                            <TableRow key={item.id}>
                              <TableCell className="text-sm">{item.description}</TableCell>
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

                {detailSheet.notes && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Notes</p>
                      <p className="text-sm text-foreground">{detailSheet.notes}</p>
                    </div>
                  </>
                )}

                {/* Actions - Super Admin only */}
                {isAdmin && detailSheet.status !== 'cancelled' && detailSheet.status !== 'paid' && (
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
                )}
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
            <p className="text-sm text-muted-foreground">This action will be logged in the audit trail. Please provide a reason.</p>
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
              <Button variant="outline" onClick={() => { setPaymentDialog(null); }}>Cancel</Button>
              <Button onClick={handleMarkPaid} className="gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Confirm Payment</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
