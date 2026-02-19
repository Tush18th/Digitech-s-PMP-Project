import { useState, useEffect } from 'react';
// import { supabase } from '@/integrations/supabase/client';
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
      // Mock data
      await new Promise(resolve => setTimeout(resolve, 800));

      setLeaveTypes([
        { id: '1', name: 'Casual Leave', code: 'CL', color: '#10b981', allow_half_day: true, allow_hourly: true, is_comp_off: false, requires_document: false, min_days_notice: 2 },
        { id: '2', name: 'Sick Leave', code: 'SL', color: '#ef4444', allow_half_day: true, allow_hourly: false, is_comp_off: false, requires_document: true, min_days_notice: 0 },
      ]);

      setBalances([
        { id: '1', leave_type_id: '1', entitled: 12, taken: 4, pending: 1, carried_forward: 0, adjustment: 0, leave_types: { name: 'Casual Leave', code: 'CL', color: '#10b981' } },
        { id: '2', leave_type_id: '2', entitled: 10, taken: 2, pending: 0, carried_forward: 0, adjustment: 0, leave_types: { name: 'Sick Leave', code: 'SL', color: '#ef4444' } },
      ]);

      setRequests([
        { id: '1', employee_id: user.id, leave_type_id: '1', start_date: '2025-05-10', end_date: '2025-05-12', duration_type: 'full_day', total_days: 3, reason: 'Vacation', status: 'approved', created_at: new Date().toISOString(), leave_types: { name: 'Casual Leave', code: 'CL', color: '#10b981' } },
        { id: '2', employee_id: user.id, leave_type_id: '2', start_date: '2025-06-01', end_date: '2025-06-01', duration_type: 'full_day', total_days: 1, reason: 'Fever', status: 'pending', created_at: new Date().toISOString(), leave_types: { name: 'Sick Leave', code: 'SL', color: '#ef4444' } },
      ]);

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

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));

    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffDays = Math.ceil((end.getTime() - start.getTime()) / 86400000) + 1;
    const totalDays = durationType === 'first_half' || durationType === 'second_half' ? 0.5 : diffDays;

    const selectedTypeObj = leaveTypes.find(t => t.id === selectedType);
    const newRequest: LeaveRequest = {
      id: 'req-' + Date.now(),
      employee_id: user!.id,
      leave_type_id: selectedType,
      start_date: startDate,
      end_date: endDate,
      duration_type: durationType,
      total_days: totalDays,
      reason: reason.trim(),
      status: 'pending',
      created_at: new Date().toISOString(),
      leave_types: selectedTypeObj ? { name: selectedTypeObj.name, code: selectedTypeObj.code, color: selectedTypeObj.color } : null,
    };

    setRequests(prev => [newRequest, ...prev]);
    toast.success('Leave request submitted');

    setSubmitting(false);
    setApplyOpen(false);
    setSelectedType('');
    setStartDate('');
    setEndDate('');
    setReason('');
    setDurationType('full_day');
  };

  const handleCancel = async (reqId: string) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    setRequests(prev => prev.map(r => r.id === reqId ? { ...r, status: 'cancelled' } : r));
    toast.success('Leave cancelled');
  };

  // ... rest of component until TeamLeaveRequests ...

  // Admin: Team Leave Requests
  function TeamLeaveRequests() {
    const [requests, setRequests] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      const fetch = async () => {
        // Mock data
        await new Promise(resolve => setTimeout(resolve, 600));
        setRequests([
          { id: '101', employee_id: 'u2', leave_type_id: '1', start_date: '2025-07-01', end_date: '2025-07-05', duration_type: 'full_day', total_days: 5, reason: 'Family trip', status: 'pending', created_at: new Date().toISOString(), leave_types: { name: 'Casual Leave', code: 'CL', color: '#10b981' } },
          { id: '102', employee_id: 'u3', leave_type_id: '2', start_date: '2025-07-10', end_date: '2025-07-10', duration_type: 'first_half', total_days: 0.5, reason: 'Appointment', status: 'approved', created_at: new Date().toISOString(), leave_types: { name: 'Sick Leave', code: 'SL', color: '#ef4444' } },
        ]);
        setLoading(false);
      };
      fetch();
    }, []);

    const handleAction = async (id: string, action: 'approved' | 'rejected') => {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));

      setRequests(prev => prev.map(r => r.id === id ? { ...r, status: action } : r));
      toast.success(`Leave ${action}`);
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

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Leave Management</h1>
          <p className="text-muted-foreground text-sm mt-1">View balances and request time off</p>
        </div>
        <Button onClick={() => setApplyOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" /> Apply Leave
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3 mb-8">
        {balances.map((b) => (
          <Card key={b.id}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">{b.leave_types?.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{b.entitled - b.taken - b.pending}</div>
              <p className="text-xs text-muted-foreground">Available / {b.entitled} days</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">My Requests</TabsTrigger>
          {isAdmin && <TabsTrigger value="team">Team Requests</TabsTrigger>}
        </TabsList>

        <TabsContent value="overview">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent Leave Requests</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex justify-center p-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
              ) : (
                <div className="space-y-4">
                  {requests.map((r) => (
                    <div key={r.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{r.leave_types?.name}</span>
                          <Badge variant="outline" className="text-[10px]">{r.duration_type.replace('_', ' ')}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {r.start_date} — {r.end_date} ({r.total_days} days)
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge>{r.status}</Badge>
                        {r.status === 'pending' && <Button variant="ghost" size="sm" onClick={() => handleCancel(r.id)} className="text-xs text-destructive h-8">Cancel</Button>}
                      </div>
                    </div>
                  ))}
                  {requests.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No leave requests found</p>}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="team">
            <TeamLeaveRequests />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
