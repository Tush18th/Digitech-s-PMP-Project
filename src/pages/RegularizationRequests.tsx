import { useState, useEffect } from 'react';
// import { supabase } from '@/integrations/supabase/client';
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
    // Mock data
    if (!user) return;

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const mockMyRequests: RegRequest[] = [
      {
        id: '1',
        employee_id: user.id || 'curr-user',
        date: new Date(Date.now() - 86400000 * 2).toISOString(),
        original_check_in: null,
        original_check_out: null,
        requested_check_in: new Date(Date.now() - 86400000 * 2 + 32400000).toISOString(), // 9 AM
        requested_check_out: new Date(Date.now() - 86400000 * 2 + 61200000).toISOString(), // 5 PM
        reason: 'Forgot to punch in',
        status: 'pending',
        rejection_reason: null,
        created_at: new Date().toISOString()
      },
      {
        id: '2',
        employee_id: user.id || 'curr-user',
        date: new Date(Date.now() - 86400000 * 5).toISOString(),
        original_check_in: new Date(Date.now() - 86400000 * 5 + 36000000).toISOString(), // 10 AM
        original_check_out: new Date(Date.now() - 86400000 * 5 + 64800000).toISOString(), // 6 PM
        requested_check_in: new Date(Date.now() - 86400000 * 5 + 32400000).toISOString(), // 9 AM
        requested_check_out: new Date(Date.now() - 86400000 * 5 + 61200000).toISOString(), // 5 PM
        reason: 'System issue',
        status: 'approved',
        rejection_reason: null,
        created_at: new Date().toISOString()
      }
    ];

    const mockAllRequests: RegRequest[] = [
      ...mockMyRequests,
      {
        id: '3',
        employee_id: 'emp-2',
        date: new Date(Date.now() - 86400000).toISOString(),
        original_check_in: null,
        original_check_out: null,
        requested_check_in: new Date(Date.now() - 86400000 + 32400000).toISOString(),
        requested_check_out: new Date(Date.now() - 86400000 + 61200000).toISOString(),
        reason: 'Remote work',
        status: 'pending',
        rejection_reason: null,
        created_at: new Date().toISOString()
      }
    ];

    setMyRequests(mockMyRequests);
    setAllRequests(isAdmin ? mockAllRequests : []);
    setLoading(false);
  };

  const submitRequest = async () => {
    if (!user || !formDate || !formCheckIn || !formCheckOut || !formReason.trim()) {
      toast.error('Fill all fields'); return;
    }

    // Mock submission
    toast.success('Regularization request submitted (Mock)');

    // Add to local state for demo
    const newReq: RegRequest = {
      id: Math.random().toString(36).substr(2, 9),
      employee_id: user.id || 'curr-user',
      date: formDate,
      original_check_in: null,
      original_check_out: null,
      requested_check_in: new Date(`${formDate}T${formCheckIn}`).toISOString(),
      requested_check_out: new Date(`${formDate}T${formCheckOut}`).toISOString(),
      reason: formReason.trim(),
      status: 'pending',
      rejection_reason: null,
      created_at: new Date().toISOString()
    };
    setMyRequests([newReq, ...myRequests]);
    if (isAdmin) setAllRequests([newReq, ...allRequests]);

    setCreateOpen(false);
    setFormReason('');
  };

  const approveRequest = async (id: string) => {
    if (!user) return;
    // Mock approval
    toast.success('Approved (Mock)');
    setAllRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'approved' } : r));
    setMyRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'approved' } : r));
  };

  const rejectRequest = async () => {
    if (!user || !rejectReason.trim()) { toast.error('Provide reason'); return; }
    // Mock rejection
    toast.success('Rejected (Mock)');
    setAllRequests(prev => prev.map(r => r.id === rejectId ? { ...r, status: 'rejected', rejection_reason: rejectReason } : r));
    setMyRequests(prev => prev.map(r => r.id === rejectId ? { ...r, status: 'rejected', rejection_reason: rejectReason } : r));

    setRejectOpen(false);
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
