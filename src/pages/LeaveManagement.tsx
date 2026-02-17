import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar, Plus, Clock, TrendingUp, AlertTriangle, FileText, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface LeaveType {
  id: string;
  name: string;
  code: string;
  color: string;
  allow_half_day: boolean;
  allow_hourly: boolean;
  is_comp_off: boolean;
  requires_document: boolean;
  min_days_notice: number;
}

interface LeaveBalance {
  id: string;
  leave_type_id: string;
  entitled: number;
  taken: number;
  pending: number;
  carried_forward: number;
  adjustment: number;
  leave_types?: { name: string; code: string; color: string } | null;
}

interface LeaveRequest {
  id: string;
  employee_id: string;
  leave_type_id: string;
  start_date: string;
  end_date: string;
  duration_type: string;
  total_days: number;
  reason: string;
  status: string;
  created_at: string;
  leave_types?: { name: string; code: string; color: string } | null;
}

export default function LeaveManagement() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole('admin') || hasRole('manager');
  const [activeTab, setActiveTab] = useState('overview');
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [applyOpen, setApplyOpen] = useState(false);

  // Apply leave form
  const [selectedType, setSelectedType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [durationType, setDurationType] = useState('full_day');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const currentYear = new Date().getFullYear();
      const [typesRes, balancesRes, requestsRes] = await Promise.all([
        supabase.from('leave_types').select('*').eq('is_active', true).order('sort_order'),
        supabase.from('leave_balances').select('*, leave_types:leave_type_id(name, code, color)').eq('employee_id', user.id).eq('year', currentYear),
        supabase.from('leave_requests').select('*, leave_types:leave_type_id(name, code, color)').eq('employee_id', user.id).order('created_at', { ascending: false }).limit(50),
      ]);
      setLeaveTypes((typesRes.data as unknown as LeaveType[]) || []);
      setBalances((balancesRes.data as unknown as LeaveBalance[]) || []);
      setRequests((requestsRes.data as unknown as LeaveRequest[]) || []);
      setLoading(false);
    };
    fetchData();
  }, [user]);

  const handleApply = async () => {
    if (!selectedType || !startDate || !endDate || !reason.trim()) {
      toast.error('Please fill all required fields');
      return;
    }
    setSubmitting(true);

    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffDays = Math.ceil((end.getTime() - start.getTime()) / 86400000) + 1;
    const totalDays = durationType === 'first_half' || durationType === 'second_half' ? 0.5 : diffDays;

    const { error } = await supabase.from('leave_requests').insert({
      employee_id: user!.id,
      leave_type_id: selectedType,
      start_date: startDate,
      end_date: endDate,
      duration_type: durationType,
      total_days: totalDays,
      original_days: totalDays,
      reason: reason.trim(),
    });

    if (error) {
      toast.error('Failed to apply: ' + error.message);
    } else {
      toast.success('Leave request submitted');
      // Refresh requests
      const { data } = await supabase.from('leave_requests').select('*, leave_types:leave_type_id(name, code, color)').eq('employee_id', user!.id).order('created_at', { ascending: false }).limit(50);
      setRequests((data as unknown as LeaveRequest[]) || []);
    }
    setSubmitting(false);
    setApplyOpen(false);
    setSelectedType('');
    setStartDate('');
    setEndDate('');
    setReason('');
    setDurationType('full_day');
  };

  const handleCancel = async (reqId: string) => {
    const { error } = await supabase.from('leave_requests').update({
      status: 'cancelled',
      cancelled_at: new Date().toISOString(),
      cancelled_by: user!.id,
    }).eq('id', reqId);
    if (error) {
      toast.error('Failed to cancel');
    } else {
      toast.success('Leave cancelled');
      setRequests(prev => prev.map(r => r.id === reqId ? { ...r, status: 'cancelled' } : r));
    }
  };

  const statusColor = (s: string) => {
    switch (s) {
      case 'approved': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
      case 'rejected': return 'bg-red-500/10 text-red-600 border-red-500/20';
      case 'cancelled': return 'bg-muted text-muted-foreground border-border';
      default: return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Leave Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your leaves, balances, and requests</p>
        </div>
        <Button onClick={() => setApplyOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" /> Apply Leave
        </Button>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        {balances.map(b => {
          const available = b.entitled + b.carried_forward + b.adjustment - b.taken - b.pending;
          return (
            <Card key={b.id} className="border-border">
              <CardContent className="p-3 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground truncate">{(b.leave_types as any)?.code || '—'}</p>
                <p className="text-2xl font-bold text-foreground mt-1">{available}</p>
                <p className="text-[10px] text-muted-foreground">of {b.entitled} entitled</p>
              </CardContent>
            </Card>
          );
        })}
        {balances.length === 0 && (
          <Card className="col-span-full border-dashed">
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              No leave balances allocated yet. Contact your admin.
            </CardContent>
          </Card>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview">My Requests</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          {isAdmin && <TabsTrigger value="team">Team Leaves</TabsTrigger>}
        </TabsList>

        <TabsContent value="overview" className="space-y-3 mt-4">
          {requests.filter(r => r.status === 'pending').length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-8 text-center text-sm text-muted-foreground">No pending requests</CardContent>
            </Card>
          ) : (
            requests.filter(r => r.status === 'pending').map(r => (
              <Card key={r.id} className="border-border">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{(r.leave_types as any)?.name}</p>
                      <p className="text-xs text-muted-foreground">{r.start_date} → {r.end_date} · {r.total_days} day(s)</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className={statusColor(r.status)}>{r.status}</Badge>
                    <Button variant="ghost" size="sm" className="text-destructive text-xs" onClick={() => handleCancel(r.id)}>Cancel</Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="grid grid-cols-[1fr_120px_120px_80px_80px_80px] gap-2 px-4 py-2.5 bg-muted/30 border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <span>Type</span><span>From</span><span>To</span><span>Days</span><span>Status</span><span>Applied</span>
            </div>
            <div className="divide-y divide-border max-h-[500px] overflow-y-auto">
              {requests.map(r => (
                <div key={r.id} className="grid grid-cols-[1fr_120px_120px_80px_80px_80px] gap-2 px-4 py-2.5 items-center text-sm">
                  <span className="font-medium text-foreground">{(r.leave_types as any)?.name}</span>
                  <span className="text-xs text-muted-foreground">{r.start_date}</span>
                  <span className="text-xs text-muted-foreground">{r.end_date}</span>
                  <span className="text-xs font-medium">{r.total_days}</span>
                  <Badge variant="outline" className={cn(statusColor(r.status), 'text-[9px]')}>{r.status}</Badge>
                  <span className="text-[10px] text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</span>
                </div>
              ))}
              {requests.length === 0 && (
                <div className="p-8 text-center text-sm text-muted-foreground">No leave history</div>
              )}
            </div>
          </div>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="team" className="mt-4">
            <TeamLeaveRequests />
          </TabsContent>
        )}
      </Tabs>

      {/* Apply Leave Dialog */}
      <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Apply for Leave</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Leave Type *</Label>
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  {leaveTypes.filter(t => !t.is_comp_off).map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.name} ({t.code})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>From *</Label>
                <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>To *</Label>
                <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Duration</Label>
              <Select value={durationType} onValueChange={setDurationType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="full_day">Full Day</SelectItem>
                  <SelectItem value="first_half">First Half</SelectItem>
                  <SelectItem value="second_half">Second Half</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Reason *</Label>
              <Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Reason for leave..." rows={3} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setApplyOpen(false)}>Cancel</Button>
              <Button onClick={handleApply} disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Request'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}


// Admin: Team Leave Requests
function TeamLeaveRequests() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from('leave_requests')
        .select('*, leave_types:leave_type_id(name, code, color)')
        .order('created_at', { ascending: false }).limit(100);
      setRequests(data || []);
      setLoading(false);
    };
    fetch();
  }, []);

  const handleAction = async (id: string, action: 'approved' | 'rejected') => {
    const { error } = await supabase.from('leave_requests').update({
      status: action,
      approved_at: new Date().toISOString(),
    }).eq('id', id);
    if (error) toast.error('Failed');
    else {
      toast.success(`Leave ${action}`);
      setRequests(prev => prev.map(r => r.id === id ? { ...r, status: action } : r));
    }
  };

  if (loading) return <div className="p-4 text-center"><Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" /></div>;

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="grid grid-cols-[1fr_120px_120px_80px_100px_120px] gap-2 px-4 py-2.5 bg-muted/30 border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        <span>Type</span><span>From</span><span>To</span><span>Days</span><span>Status</span><span>Actions</span>
      </div>
      <div className="divide-y divide-border max-h-[500px] overflow-y-auto">
        {requests.map(r => (
          <div key={r.id} className="grid grid-cols-[1fr_120px_120px_80px_100px_120px] gap-2 px-4 py-2.5 items-center text-sm">
            <span className="font-medium text-foreground">{r.leave_types?.name}</span>
            <span className="text-xs text-muted-foreground">{r.start_date}</span>
            <span className="text-xs text-muted-foreground">{r.end_date}</span>
            <span className="text-xs font-medium">{r.total_days}</span>
            <Badge variant="outline" className="text-[9px]">{r.status}</Badge>
            <div className="flex gap-1">
              {r.status === 'pending' && (
                <>
                  <Button size="sm" variant="ghost" className="text-xs text-emerald-600 h-7" onClick={() => handleAction(r.id, 'approved')}>Approve</Button>
                  <Button size="sm" variant="ghost" className="text-xs text-red-600 h-7" onClick={() => handleAction(r.id, 'rejected')}>Reject</Button>
                </>
              )}
            </div>
          </div>
        ))}
        {requests.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No team leave requests</div>}
      </div>
    </div>
  );
}
