import { useState, useEffect } from 'react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Plus, Loader2, CheckCircle2, XCircle, Eye, Briefcase } from 'lucide-react';

interface OnDutyType { id: string; name: string; description: string; requires_document: boolean; allow_future_dates: boolean; active: boolean; }
interface OnDutyRequest {
  id: string; employee_id: string; on_duty_type_id: string; date: string;
  duration_type: string; start_time: string | null; end_time: string | null;
  hours: number | null; reason: string; status: string; rejection_reason: string | null;
  created_at: string;
}

const statusColors: Record<string, string> = {
  pending: 'bg-warning/10 text-warning border-warning/20',
  approved: 'bg-success/10 text-success border-success/20',
  rejected: 'bg-destructive/10 text-destructive border-destructive/20',
  cancelled: 'bg-muted text-muted-foreground border-border',
};

export default function OnDutyRequests() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole('admin') || hasRole('manager');
  const [types, setTypes] = useState<OnDutyType[]>([]);
  const [myRequests, setMyRequests] = useState<OnDutyRequest[]>([]);
  const [allRequests, setAllRequests] = useState<OnDutyRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  // Form state
  const [formType, setFormType] = useState('');
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [formDuration, setFormDuration] = useState('full_day');
  const [formStartTime, setFormStartTime] = useState('');
  const [formEndTime, setFormEndTime] = useState('');
  const [formReason, setFormReason] = useState('');

  // Reject state
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectId, setRejectId] = useState('');
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => { fetchData(); }, [user]);

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    // Mock data
    await new Promise(resolve => setTimeout(resolve, 800));

    const mockTypes: OnDutyType[] = [
      { id: '1', name: 'Client Visit', description: 'Visiting client office', requires_document: false, allow_future_dates: true, active: true },
      { id: '2', name: 'Work From Home', description: 'Working remotely', requires_document: false, allow_future_dates: true, active: true },
    ];

    const mockRequests: OnDutyRequest[] = [
      {
        id: '1', employee_id: user.id, on_duty_type_id: '1', date: new Date().toISOString().split('T')[0],
        duration_type: 'full_day', start_time: null, end_time: null, hours: 8, reason: 'Client meeting', status: 'pending', rejection_reason: null, created_at: new Date().toISOString()
      },
      {
        id: '2', employee_id: user.id, on_duty_type_id: '2', date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
        duration_type: 'half_day', start_time: null, end_time: null, hours: 4, reason: 'Personal reasons', status: 'approved', rejection_reason: null, created_at: new Date(Date.now() - 86400000).toISOString()
      },
    ];

    setTypes(mockTypes);
    setMyRequests(mockRequests);
    setAllRequests(isAdmin ? mockRequests : []);
    setLoading(false);
  };

  const submitRequest = async () => {
    if (!user || !formType || !formReason.trim()) { toast.error('Fill all required fields'); return; }

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));

    const newRequest: OnDutyRequest = {
      id: Math.random().toString(36).substr(2, 9),
      employee_id: user.id,
      on_duty_type_id: formType,
      date: formDate,
      duration_type: formDuration,
      start_time: formDuration === 'hourly' ? formStartTime : null,
      end_time: formDuration === 'hourly' ? formEndTime : null,
      hours: formDuration === 'full_day' ? 8 : 4,
      reason: formReason.trim(),
      status: 'pending',
      rejection_reason: null,
      created_at: new Date().toISOString(),
    };

    setMyRequests([newRequest, ...myRequests]);
    if (isAdmin) setAllRequests([newRequest, ...allRequests]);

    toast.success('On-duty request submitted');
    setCreateOpen(false);
    setFormReason('');
  };

  const approveRequest = async (id: string) => {
    if (!user) return;
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const updateStatus = (reqs: OnDutyRequest[]) => reqs.map(r => r.id === id ? { ...r, status: 'approved', approved_at: new Date().toISOString() } : r);
    setMyRequests(updateStatus(myRequests));
    setAllRequests(updateStatus(allRequests));
    toast.success('Approved');
  };

  const rejectRequest = async () => {
    if (!user || !rejectReason.trim()) { toast.error('Provide reason'); return; }
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const updateStatus = (reqs: OnDutyRequest[]) => reqs.map(r => r.id === rejectId ? { ...r, status: 'rejected', rejection_reason: rejectReason.trim() } : r);
    setMyRequests(updateStatus(myRequests));
    setAllRequests(updateStatus(allRequests));

    toast.success('Rejected');
    setRejectOpen(false);
  };

  const cancelRequest = async (id: string) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const updateStatus = (reqs: OnDutyRequest[]) => reqs.map(r => r.id === id ? { ...r, status: 'cancelled' } : r);
    setMyRequests(updateStatus(myRequests));
    setAllRequests(updateStatus(allRequests));
    toast.success('Cancelled');
  };

  const getTypeName = (typeId: string) => types.find(t => t.id === typeId)?.name || 'Unknown';

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  const renderRequest = (r: OnDutyRequest, showActions: boolean) => (
    <div key={r.id} className="flex items-center justify-between p-4">
      <div>
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">{getTypeName(r.on_duty_type_id)}</p>
          <Badge variant="outline" className={`text-[10px] ${statusColors[r.status]}`}>{r.status}</Badge>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">
          {new Date(r.date).toLocaleDateString()} · {r.duration_type.replace('_', ' ')}
          {r.start_time && ` · ${r.start_time}–${r.end_time}`}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">{r.reason}</p>
        {r.rejection_reason && <p className="text-xs text-destructive mt-0.5">Rejected: {r.rejection_reason}</p>}
      </div>
      <div className="flex items-center gap-1">
        {showActions && r.status === 'pending' && isAdmin && (
          <>
            <Button size="icon" variant="ghost" className="h-7 w-7 text-success" onClick={() => approveRequest(r.id)}><CheckCircle2 className="w-4 h-4" /></Button>
            <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => { setRejectId(r.id); setRejectReason(''); setRejectOpen(true); }}><XCircle className="w-4 h-4" /></Button>
          </>
        )}
        {r.status === 'pending' && r.employee_id === user?.id && (
          <Button variant="ghost" size="sm" className="text-xs" onClick={() => cancelRequest(r.id)}>Cancel</Button>
        )}
      </div>
    </div>
  );

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">On Duty Requests</h1>
          <p className="text-muted-foreground text-sm mt-1">WFH, client visits, deployments & outdoor meetings</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-1.5"><Plus className="w-4 h-4" />New Request</Button>
      </div>

      {isAdmin ? (
        <Tabs defaultValue="my">
          <TabsList className="mb-4">
            <TabsTrigger value="my">My Requests</TabsTrigger>
            <TabsTrigger value="all">All Requests (Admin)</TabsTrigger>
          </TabsList>
          <TabsContent value="my">
            <Card>
              <CardContent className="p-0 divide-y divide-border">
                {myRequests.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No requests</p> : myRequests.map(r => renderRequest(r, false))}
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="all">
            <Card>
              <CardContent className="p-0 divide-y divide-border">
                {allRequests.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No requests</p> : allRequests.map(r => renderRequest(r, true))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      ) : (
        <Card>
          <CardContent className="p-0 divide-y divide-border">
            {myRequests.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No requests</p> : myRequests.map(r => renderRequest(r, false))}
          </CardContent>
        </Card>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New On Duty Request</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Type *</Label>
              <Select value={formType} onValueChange={setFormType}>
                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>{types.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Date *</Label><Input type="date" value={formDate} onChange={e => setFormDate(e.target.value)} /></div>
              <div className="space-y-1.5">
                <Label>Duration *</Label>
                <Select value={formDuration} onValueChange={setFormDuration}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full_day">Full Day</SelectItem>
                    <SelectItem value="half_day">Half Day</SelectItem>
                    <SelectItem value="quarter_day">Quarter Day</SelectItem>
                    <SelectItem value="hourly">Hourly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {formDuration === 'hourly' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Start Time</Label><Input type="time" value={formStartTime} onChange={e => setFormStartTime(e.target.value)} /></div>
                <div className="space-y-1.5"><Label>End Time</Label><Input type="time" value={formEndTime} onChange={e => setFormEndTime(e.target.value)} /></div>
              </div>
            )}
            <div className="space-y-1.5"><Label>Reason *</Label><Textarea value={formReason} onChange={e => setFormReason(e.target.value)} rows={3} /></div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button onClick={submitRequest}>Submit</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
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
