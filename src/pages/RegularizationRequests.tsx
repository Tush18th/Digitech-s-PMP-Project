import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Loader2, CheckCircle2, XCircle } from 'lucide-react';

interface RegRequest {
  id: string; employee_id: string; date: string;
  original_check_in: string | null; original_check_out: string | null;
  requested_check_in: string; requested_check_out: string;
  reason: string; status: string; rejection_reason: string | null;
  created_at: string;
}

const statusColors: Record<string, string> = {
  pending: 'bg-warning/10 text-warning border-warning/20',
  approved: 'bg-success/10 text-success border-success/20',
  rejected: 'bg-destructive/10 text-destructive border-destructive/20',
  cancelled: 'bg-muted text-muted-foreground border-border',
};

export default function RegularizationRequests() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole('admin') || hasRole('manager');
  const [myRequests, setMyRequests] = useState<RegRequest[]>([]);
  const [allRequests, setAllRequests] = useState<RegRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const [formDate, setFormDate] = useState('');
  const [formCheckIn, setFormCheckIn] = useState('');
  const [formCheckOut, setFormCheckOut] = useState('');
  const [formReason, setFormReason] = useState('');

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectId, setRejectId] = useState('');
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => { fetchData(); }, [user]);

  const fetchData = async () => {
    if (!user) return;
    const [myRes, allRes] = await Promise.all([
      supabase.from('regularization_requests').select('*').eq('employee_id', user.id).order('date', { ascending: false }),
      isAdmin ? supabase.from('regularization_requests').select('*').order('created_at', { ascending: false }).limit(100) : Promise.resolve({ data: [] }),
    ]);
    setMyRequests((myRes.data as any) || []);
    setAllRequests((allRes.data as any) || []);
    setLoading(false);
  };

  const submitRequest = async () => {
    if (!user || !formDate || !formCheckIn || !formCheckOut || !formReason.trim()) {
      toast.error('Fill all fields'); return;
    }
    const checkInISO = new Date(`${formDate}T${formCheckIn}`).toISOString();
    const checkOutISO = new Date(`${formDate}T${formCheckOut}`).toISOString();

    const { error } = await supabase.from('regularization_requests').insert({
      employee_id: user.id, date: formDate,
      requested_check_in: checkInISO, requested_check_out: checkOutISO,
      reason: formReason.trim(),
    });
    if (error) { toast.error(error.message); return; }
    toast.success('Regularization request submitted');
    setCreateOpen(false);
    setFormReason('');
    fetchData();
  };

  const approveRequest = async (id: string) => {
    if (!user) return;
    await supabase.from('regularization_requests').update({ status: 'approved', approved_by: user.id, approved_at: new Date().toISOString() }).eq('id', id);
    toast.success('Approved');
    fetchData();
  };

  const rejectRequest = async () => {
    if (!user || !rejectReason.trim()) { toast.error('Provide reason'); return; }
    await supabase.from('regularization_requests').update({ status: 'rejected', approved_by: user.id, rejection_reason: rejectReason.trim() }).eq('id', rejectId);
    toast.success('Rejected');
    setRejectOpen(false);
    fetchData();
  };

  const fmtDT = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  const renderReq = (r: RegRequest, showActions: boolean) => (
    <div key={r.id} className="flex items-center justify-between p-4">
      <div>
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">{new Date(r.date).toLocaleDateString()}</p>
          <Badge variant="outline" className={`text-[10px] ${statusColors[r.status]}`}>{r.status}</Badge>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">
          Requested: {fmtDT(r.requested_check_in)} – {fmtDT(r.requested_check_out)}
          {r.original_check_in && ` · Original: ${fmtDT(r.original_check_in)}–${r.original_check_out ? fmtDT(r.original_check_out) : '?'}`}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">{r.reason}</p>
        {r.rejection_reason && <p className="text-xs text-destructive mt-0.5">Rejected: {r.rejection_reason}</p>}
      </div>
      {showActions && r.status === 'pending' && isAdmin && (
        <div className="flex gap-1">
          <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => approveRequest(r.id)}><CheckCircle2 className="w-4 h-4" /></Button>
          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => { setRejectId(r.id); setRejectReason(''); setRejectOpen(true); }}><XCircle className="w-4 h-4" /></Button>
        </div>
      )}
    </div>
  );

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Regularization</h1>
          <p className="text-muted-foreground text-sm mt-1">Request corrections for missed or incorrect attendance</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-1.5"><Plus className="w-4 h-4" />New Request</Button>
      </div>

      {isAdmin ? (
        <Tabs defaultValue="my">
          <TabsList className="mb-4">
            <TabsTrigger value="my">My Requests</TabsTrigger>
            <TabsTrigger value="all">All Requests</TabsTrigger>
          </TabsList>
          <TabsContent value="my"><Card><CardContent className="p-0 divide-y divide-border">{myRequests.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No requests</p> : myRequests.map(r => renderReq(r, false))}</CardContent></Card></TabsContent>
          <TabsContent value="all"><Card><CardContent className="p-0 divide-y divide-border">{allRequests.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No requests</p> : allRequests.map(r => renderReq(r, true))}</CardContent></Card></TabsContent>
        </Tabs>
      ) : (
        <Card><CardContent className="p-0 divide-y divide-border">{myRequests.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No requests</p> : myRequests.map(r => renderReq(r, false))}</CardContent></Card>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Regularization Request</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5"><Label>Date *</Label><Input type="date" value={formDate} onChange={e => setFormDate(e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Check-in Time *</Label><Input type="time" value={formCheckIn} onChange={e => setFormCheckIn(e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Check-out Time *</Label><Input type="time" value={formCheckOut} onChange={e => setFormCheckOut(e.target.value)} /></div>
            </div>
            <div className="space-y-1.5"><Label>Reason *</Label><Textarea value={formReason} onChange={e => setFormReason(e.target.value)} rows={3} /></div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button onClick={submitRequest}>Submit</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject Request</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5"><Label>Reason *</Label><Textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} rows={3} /></div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectOpen(false)}>Cancel</Button>
              <Button variant="destructive" onClick={rejectRequest}>Reject</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
