import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { ArrowLeft, Save, Plus, Trash2, Lock, Unlock, Loader2, Calendar, Clock, UserCheck, AlertTriangle } from 'lucide-react';

export default function PayrollSettings() {
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole('admin');

  const [loading, setLoading] = useState(true);
  const [payPeriods, setPayPeriods] = useState<any[]>([]);
  const [locks, setLocks] = useState<any[]>([]);
  const [absenceConfigs, setAbsenceConfigs] = useState<any[]>([]);
  const [defaultGroups, setDefaultGroups] = useState<any[]>([]);

  // Pay period form
  const [ppOpen, setPpOpen] = useState(false);
  const [ppForm, setPpForm] = useState<any>(null);

  // Lock form
  const [lockOpen, setLockOpen] = useState(false);
  const [lockStart, setLockStart] = useState('');
  const [lockEnd, setLockEnd] = useState('');
  const [lockPeriodId, setLockPeriodId] = useState('');

  // Absence config form
  const [absOpen, setAbsOpen] = useState(false);
  const [absForm, setAbsForm] = useState<any>(null);

  // Present-by-default form
  const [pbdOpen, setPbdOpen] = useState(false);
  const [pbdForm, setPbdForm] = useState<any>(null);

  useEffect(() => {
    if (!isAdmin) { navigate('/attendance'); return; }
    fetchAll();
  }, [isAdmin]);

  const fetchAll = async () => {
    // Mock data
    await new Promise(resolve => setTimeout(resolve, 800));

    const mockPayPeriods = [
      { id: '1', name: 'Monthly Standard', cycle_type: 'monthly', start_day: 1, end_day: 31, processing_date: 28, report_generation_date: 30, is_active: true, created_at: new Date().toISOString() },
      { id: '2', name: 'Contractors Bi-Weekly', cycle_type: 'biweekly', start_day: 1, end_day: 15, processing_date: 16, report_generation_date: 17, is_active: true, created_at: new Date().toISOString() }
    ];

    const mockLocks = [
      { id: '1', pay_period_id: '1', period_start: '2024-01-01', period_end: '2024-01-31', is_locked: true, locked_at: new Date().toISOString(), locked_by: user?.id }
    ];

    const mockAbsenceConfigs = [
      { id: '1', name: 'Standard Absence', run_time: '23:55', process_same_day: true, auto_convert_to_leave: false, send_email_notification: true, is_active: true }
    ];

    const mockDefaultGroups = [
      { id: '1', name: 'HQ Staff', effective_from: '2024-01-01', effective_to: null, apply_to_all: true, reason: 'Office Policy', is_active: true }
    ];

    setPayPeriods(mockPayPeriods);
    setLocks(mockLocks);
    setAbsenceConfigs(mockAbsenceConfigs);
    setDefaultGroups(mockDefaultGroups);
    setLoading(false);
  };

  // Pay Period CRUD
  // Pay Period CRUD
  const openNewPP = () => {
    setPpForm({ id: '', name: '', cycle_type: 'monthly', start_day: 1, end_day: 31, processing_date: 5, report_generation_date: 3, auto_reject_pending: false, auto_convert_absence_to_leave: false, include_leave_encashment: false, is_active: true });
    setPpOpen(true);
  };
  const savePP = async () => {
    if (!ppForm?.name.trim()) { toast.error('Name required'); return; }

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const { id, ...payload } = ppForm;
    if (id) {
      setPayPeriods(prev => prev.map(p => p.id === id ? { ...p, ...payload } : p));
    } else {
      const newPP = { ...payload, id: 'pp-' + Date.now(), created_at: new Date().toISOString() };
      setPayPeriods(prev => [newPP, ...prev]);
    }
    toast.success('Pay period saved');
    setPpOpen(false);
  };
  const deletePP = async (id: string) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));
    setPayPeriods(prev => prev.filter(p => p.id !== id));
    toast.success('Deleted');
  };

  // Payroll Lock
  const createLock = async () => {
    if (!user || !lockStart || !lockEnd) { toast.error('Select dates'); return; }

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const newLock = { id: 'lock-' + Date.now(), pay_period_id: lockPeriodId || null, period_start: lockStart, period_end: lockEnd, locked_by: user.id, is_locked: true, locked_at: new Date().toISOString() };
    setLocks(prev => [newLock, ...prev]);
    toast.success('Period locked');
    setLockOpen(false);
  };
  const unlockPeriod = async (id: string) => {
    if (!user) return;

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    setLocks(prev => prev.map(l => l.id === id ? { ...l, is_locked: false, unlocked_at: new Date().toISOString(), unlocked_by: user.id, unlock_reason: 'Admin unlock' } : l));
    toast.success('Unlocked');
  };

  // Absence Scheduler
  const openNewAbs = () => {
    setAbsForm({ id: '', name: 'Default Absence Scheduler', is_active: true, run_time: '23:00', process_same_day: false, auto_convert_to_leave: false, send_email_notification: true });
    setAbsOpen(true);
  };
  const saveAbs = async () => {
    if (!absForm?.name.trim()) { toast.error('Name required'); return; }

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const { id, ...payload } = absForm;
    if (id) {
      setAbsenceConfigs(prev => prev.map(a => a.id === id ? { ...a, ...payload } : a));
    } else {
      const newAbs = { ...payload, id: 'abs-' + Date.now(), created_at: new Date().toISOString() };
      setAbsenceConfigs(prev => [newAbs, ...prev]);
    }
    toast.success('Saved');
    setAbsOpen(false);
  };

  // Present by Default
  const openNewPBD = () => {
    setPbdForm({ id: '', name: '', is_active: true, effective_from: new Date().toISOString().split('T')[0], effective_to: '', apply_to_all: true, reason: '' });
    setPbdOpen(true);
  };
  const savePBD = async () => {
    if (!pbdForm?.name.trim() || !pbdForm.reason.trim()) { toast.error('Name and reason required'); return; }

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const { id, ...payload } = pbdForm;
    if (!payload.effective_to) payload.effective_to = null;

    if (id) {
      setDefaultGroups(prev => prev.map(g => g.id === id ? { ...g, ...payload } : g));
    } else {
      const newPBD = { ...payload, id: 'pbd-' + Date.now(), created_at: new Date().toISOString() };
      setDefaultGroups(prev => [newPBD, ...prev]);
    }
    toast.success('Saved');
    setPbdOpen(false);
  };

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate('/attendance')}><ArrowLeft className="w-4 h-4" /></Button>
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Payroll & Automation</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Pay periods, payroll locking, absence scheduler & auto-present</p>
        </div>
      </div>

      <Tabs defaultValue="pay_periods">
        <TabsList className="mb-4">
          <TabsTrigger value="pay_periods"><Calendar className="w-3.5 h-3.5 mr-1.5" />Pay Periods</TabsTrigger>
          <TabsTrigger value="locks"><Lock className="w-3.5 h-3.5 mr-1.5" />Payroll Locks</TabsTrigger>
          <TabsTrigger value="absence"><Clock className="w-3.5 h-3.5 mr-1.5" />Absence Scheduler</TabsTrigger>
          <TabsTrigger value="pbd"><UserCheck className="w-3.5 h-3.5 mr-1.5" />Present by Default</TabsTrigger>
        </TabsList>

        {/* Pay Periods */}
        <TabsContent value="pay_periods">
          <div className="flex justify-end mb-3"><Button size="sm" onClick={openNewPP} className="gap-1.5"><Plus className="w-3.5 h-3.5" />Add</Button></div>
          <Card>
            <CardContent className="p-0 divide-y divide-border">
              {payPeriods.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No pay periods</p> : payPeriods.map(pp => (
                <div key={pp.id} className="flex items-center justify-between p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{pp.name}</p>
                      <Badge variant="outline" className={pp.is_active ? 'bg-success/10 text-success text-[10px]' : 'text-[10px]'}>{pp.is_active ? 'Active' : 'Inactive'}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{pp.cycle_type} · Day {pp.start_day}–{pp.end_day} · Process: Day {pp.processing_date}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => { setPpForm({ ...pp }); setPpOpen(true); }}>Edit</Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => deletePP(pp.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payroll Locks */}
        <TabsContent value="locks">
          <div className="flex justify-end mb-3"><Button size="sm" onClick={() => { setLockStart(''); setLockEnd(''); setLockPeriodId(''); setLockOpen(true); }} className="gap-1.5"><Lock className="w-3.5 h-3.5" />Lock Period</Button></div>
          <Card>
            <CardContent className="p-0 divide-y divide-border">
              {locks.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No locks</p> : locks.map(l => (
                <div key={l.id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-sm font-medium">{new Date(l.period_start).toLocaleDateString()} – {new Date(l.period_end).toLocaleDateString()}</p>
                    <p className="text-xs text-muted-foreground">Locked: {new Date(l.locked_at).toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={l.is_locked ? 'bg-destructive/10 text-destructive text-[10px]' : 'bg-success/10 text-success text-[10px]'}>
                      {l.is_locked ? '🔒 Locked' : '🔓 Unlocked'}
                    </Badge>
                    {l.is_locked && <Button variant="ghost" size="sm" onClick={() => unlockPeriod(l.id)}><Unlock className="w-3.5 h-3.5 mr-1" />Unlock</Button>}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Absence Scheduler */}
        <TabsContent value="absence">
          <div className="flex justify-end mb-3"><Button size="sm" onClick={openNewAbs} className="gap-1.5"><Plus className="w-3.5 h-3.5" />Add</Button></div>
          <div className="grid gap-4">
            {absenceConfigs.length === 0 ? <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">No schedulers configured</CardContent></Card> : absenceConfigs.map(a => (
              <Card key={a.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base">{a.name}</CardTitle>
                      <Badge variant="outline" className={a.is_active ? 'bg-success/10 text-success text-[10px]' : 'text-[10px]'}>{a.is_active ? 'Active' : 'Inactive'}</Badge>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => { setAbsForm({ ...a }); setAbsOpen(true); }}>Edit</Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-3 text-sm">
                    <div><span className="text-muted-foreground text-xs">Run Time:</span> <span className="font-medium">{a.run_time}</span></div>
                    <div><span className="text-muted-foreground text-xs">Same Day:</span> <span className="font-medium">{a.process_same_day ? 'Yes' : 'No'}</span></div>
                    <div><span className="text-muted-foreground text-xs">Auto Leave:</span> <span className="font-medium">{a.auto_convert_to_leave ? 'Yes' : 'No'}</span></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Present by Default */}
        <TabsContent value="pbd">
          <div className="flex justify-end mb-3"><Button size="sm" onClick={openNewPBD} className="gap-1.5"><Plus className="w-3.5 h-3.5" />Add Group</Button></div>
          <Card>
            <CardContent className="p-0 divide-y divide-border">
              {defaultGroups.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No groups</p> : defaultGroups.map(g => (
                <div key={g.id} className="flex items-center justify-between p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{g.name}</p>
                      <Badge variant="outline" className={g.is_active ? 'bg-success/10 text-success text-[10px]' : 'text-[10px]'}>{g.is_active ? 'Active' : 'Inactive'}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {g.effective_from} {g.effective_to ? `– ${g.effective_to}` : '→ ongoing'} · {g.apply_to_all ? 'All employees' : 'Selected'}
                    </p>
                    <p className="text-xs text-muted-foreground">{g.reason}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => { setPbdForm({ ...g }); setPbdOpen(true); }}>Edit</Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Pay Period Dialog */}
      <Dialog open={ppOpen} onOpenChange={setPpOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{ppForm?.id ? 'Edit' : 'New'} Pay Period</DialogTitle></DialogHeader>
          {ppForm && (
            <div className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Name</Label><Input value={ppForm.name} onChange={e => setPpForm({ ...ppForm, name: e.target.value })} /></div>
                <div className="space-y-1.5">
                  <Label>Cycle</Label>
                  <Select value={ppForm.cycle_type} onValueChange={v => setPpForm({ ...ppForm, cycle_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="biweekly">Bi-weekly</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-3">
                <div className="space-y-1"><Label className="text-xs">Start Day</Label><Input type="number" min={1} max={31} value={ppForm.start_day} onChange={e => setPpForm({ ...ppForm, start_day: parseInt(e.target.value) })} /></div>
                <div className="space-y-1"><Label className="text-xs">End Day</Label><Input type="number" min={1} max={31} value={ppForm.end_day} onChange={e => setPpForm({ ...ppForm, end_day: parseInt(e.target.value) })} /></div>
                <div className="space-y-1"><Label className="text-xs">Processing Day</Label><Input type="number" min={1} max={31} value={ppForm.processing_date} onChange={e => setPpForm({ ...ppForm, processing_date: parseInt(e.target.value) })} /></div>
                <div className="space-y-1"><Label className="text-xs">Report Day</Label><Input type="number" min={1} max={31} value={ppForm.report_generation_date} onChange={e => setPpForm({ ...ppForm, report_generation_date: parseInt(e.target.value) })} /></div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2"><Switch checked={ppForm.auto_reject_pending} onCheckedChange={v => setPpForm({ ...ppForm, auto_reject_pending: v })} /><Label className="text-sm">Auto-reject pending approvals</Label></div>
                <div className="flex items-center gap-2"><Switch checked={ppForm.auto_convert_absence_to_leave} onCheckedChange={v => setPpForm({ ...ppForm, auto_convert_absence_to_leave: v })} /><Label className="text-sm">Auto-convert absence to leave</Label></div>
                <div className="flex items-center gap-2"><Switch checked={ppForm.include_leave_encashment} onCheckedChange={v => setPpForm({ ...ppForm, include_leave_encashment: v })} /><Label className="text-sm">Include leave encashment</Label></div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setPpOpen(false)}>Cancel</Button>
                <Button onClick={savePP}><Save className="w-4 h-4 mr-1" />Save</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Lock Dialog */}
      <Dialog open={lockOpen} onOpenChange={setLockOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Lock Payroll Period</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Start Date</Label><Input type="date" value={lockStart} onChange={e => setLockStart(e.target.value)} /></div>
              <div className="space-y-1.5"><Label>End Date</Label><Input type="date" value={lockEnd} onChange={e => setLockEnd(e.target.value)} /></div>
            </div>
            {payPeriods.length > 0 && (
              <div className="space-y-1.5">
                <Label>Link to Pay Period (optional)</Label>
                <Select value={lockPeriodId} onValueChange={setLockPeriodId}>
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>{payPeriods.map(pp => <SelectItem key={pp.id} value={pp.id}>{pp.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            <div className="p-3 rounded bg-warning/5 border border-warning/20 text-sm text-foreground flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-warning mt-0.5 shrink-0" />
              <p>Locking will prevent any edits to attendance, time logs, and overtime records within this period.</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setLockOpen(false)}>Cancel</Button>
              <Button onClick={createLock} className="gap-1.5"><Lock className="w-4 h-4" />Lock</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Absence Scheduler Dialog */}
      <Dialog open={absOpen} onOpenChange={setAbsOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{absForm?.id ? 'Edit' : 'New'} Absence Scheduler</DialogTitle></DialogHeader>
          {absForm && (
            <div className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Name</Label><Input value={absForm.name} onChange={e => setAbsForm({ ...absForm, name: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Run Time</Label><Input type="time" value={absForm.run_time} onChange={e => setAbsForm({ ...absForm, run_time: e.target.value })} /></div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2"><Switch checked={absForm.is_active} onCheckedChange={v => setAbsForm({ ...absForm, is_active: v })} /><Label className="text-sm">Active</Label></div>
                <div className="flex items-center gap-2"><Switch checked={absForm.process_same_day} onCheckedChange={v => setAbsForm({ ...absForm, process_same_day: v })} /><Label className="text-sm">Process same day</Label></div>
                <div className="flex items-center gap-2"><Switch checked={absForm.auto_convert_to_leave} onCheckedChange={v => setAbsForm({ ...absForm, auto_convert_to_leave: v })} /><Label className="text-sm">Auto-convert absence to leave</Label></div>
                <div className="flex items-center gap-2"><Switch checked={absForm.send_email_notification} onCheckedChange={v => setAbsForm({ ...absForm, send_email_notification: v })} /><Label className="text-sm">Send email notifications</Label></div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setAbsOpen(false)}>Cancel</Button>
                <Button onClick={saveAbs}><Save className="w-4 h-4 mr-1" />Save</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Present by Default Dialog */}
      <Dialog open={pbdOpen} onOpenChange={setPbdOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{pbdForm?.id ? 'Edit' : 'New'} Present by Default Group</DialogTitle></DialogHeader>
          {pbdForm && (
            <div className="space-y-4 mt-2">
              <div className="space-y-1.5"><Label>Group Name *</Label><Input value={pbdForm.name} onChange={e => setPbdForm({ ...pbdForm, name: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Effective From</Label><Input type="date" value={pbdForm.effective_from} onChange={e => setPbdForm({ ...pbdForm, effective_from: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Effective To</Label><Input type="date" value={pbdForm.effective_to || ''} onChange={e => setPbdForm({ ...pbdForm, effective_to: e.target.value })} /></div>
              </div>
              <div className="flex items-center gap-2"><Switch checked={pbdForm.apply_to_all} onCheckedChange={v => setPbdForm({ ...pbdForm, apply_to_all: v })} /><Label className="text-sm">Apply to all employees</Label></div>
              <div className="space-y-1.5"><Label>Reason *</Label><Textarea value={pbdForm.reason} onChange={e => setPbdForm({ ...pbdForm, reason: e.target.value })} rows={2} /></div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setPbdOpen(false)}>Cancel</Button>
                <Button onClick={savePBD}><Save className="w-4 h-4 mr-1" />Save</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
