import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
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
import { toast } from 'sonner';
import { Plus, Save, Trash2, Loader2, Clock, TrendingUp, AlertTriangle, Settings } from 'lucide-react';

interface OvertimePolicy {
  id: string;
  name: string;
  is_active: boolean;
  daily_threshold: number;
  daily_multiplier: number;
  daily_cap: number | null;
  weekly_threshold: number | null;
  weekly_multiplier: number;
  weekly_cap: number | null;
  monthly_threshold: number | null;
  monthly_multiplier: number;
  monthly_cap: number | null;
  weekend_multiplier: number;
  holiday_multiplier: number;
  priority_order: number;
  effective_from: string;
  version: number;
}

interface OvertimeRecord {
  id: string;
  employee_id: string;
  period_type: string;
  period_date: string;
  regular_hours: number;
  overtime_hours: number;
  multiplier_applied: number;
  payout_type: string;
  is_locked: boolean;
}

interface OvertimeAlert {
  id: string;
  employee_id: string;
  alert_type: string;
  threshold_value: number;
  current_value: number;
  message: string;
  is_acknowledged: boolean;
  created_at: string;
}

export default function OvertimeManagement() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole('admin') || hasRole('manager');
  const [policies, setPolicies] = useState<OvertimePolicy[]>([]);
  const [records, setRecords] = useState<OvertimeRecord[]>([]);
  const [alerts, setAlerts] = useState<OvertimeAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [editPolicy, setEditPolicy] = useState<OvertimePolicy | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [polRes, recRes, alertRes] = await Promise.all([
      supabase.from('overtime_policies').select('*').order('priority_order'),
      supabase.from('overtime_records').select('*').order('period_date', { ascending: false }).limit(50),
      supabase.from('overtime_alerts').select('*').eq('is_acknowledged', false).order('created_at', { ascending: false }).limit(20),
    ]);
    setPolicies((polRes.data as any) || []);
    setRecords((recRes.data as any) || []);
    setAlerts((alertRes.data as any) || []);
    setLoading(false);
  };

  const openNew = () => {
    setEditPolicy({
      id: '', name: '', is_active: true, daily_threshold: 8, daily_multiplier: 1.5,
      daily_cap: null, weekly_threshold: null, weekly_multiplier: 1.5, weekly_cap: null,
      monthly_threshold: null, monthly_multiplier: 1.5, monthly_cap: null,
      weekend_multiplier: 2.0, holiday_multiplier: 2.0, priority_order: 0,
      effective_from: new Date().toISOString().split('T')[0], version: 1,
    });
    setDialogOpen(true);
  };

  const openEdit = (p: OvertimePolicy) => {
    setEditPolicy({ ...p });
    setDialogOpen(true);
  };

  const savePolicy = async () => {
    if (!editPolicy || !editPolicy.name.trim()) { toast.error('Name is required'); return; }
    const payload = {
      name: editPolicy.name, is_active: editPolicy.is_active,
      daily_threshold: editPolicy.daily_threshold, daily_multiplier: editPolicy.daily_multiplier,
      daily_cap: editPolicy.daily_cap, weekly_threshold: editPolicy.weekly_threshold,
      weekly_multiplier: editPolicy.weekly_multiplier, weekly_cap: editPolicy.weekly_cap,
      monthly_threshold: editPolicy.monthly_threshold, monthly_multiplier: editPolicy.monthly_multiplier,
      monthly_cap: editPolicy.monthly_cap, weekend_multiplier: editPolicy.weekend_multiplier,
      holiday_multiplier: editPolicy.holiday_multiplier, priority_order: editPolicy.priority_order,
      effective_from: editPolicy.effective_from,
    };
    if (editPolicy.id) {
      await supabase.from('overtime_policies').update(payload).eq('id', editPolicy.id);
    } else {
      await supabase.from('overtime_policies').insert(payload);
    }
    toast.success('Overtime policy saved');
    setDialogOpen(false);
    fetchData();
  };

  const deletePolicy = async (id: string) => {
    await supabase.from('overtime_policies').delete().eq('id', id);
    setPolicies(prev => prev.filter(p => p.id !== id));
    toast.success('Policy deleted');
  };

  const acknowledgeAlert = async (id: string) => {
    await supabase.from('overtime_alerts').update({ is_acknowledged: true }).eq('id', id);
    setAlerts(prev => prev.filter(a => a.id !== id));
  };

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Overtime Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Configure overtime policies, track records, and manage alerts</p>
        </div>
        {isAdmin && <Button onClick={openNew} className="gap-1.5"><Plus className="w-4 h-4" />New Policy</Button>}
      </div>

      {/* Alerts Banner */}
      {alerts.length > 0 && (
        <div className="mb-6 space-y-2">
          {alerts.map(alert => (
            <div key={alert.id} className="flex items-center justify-between p-3 rounded-lg border border-warning/30 bg-warning/5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-warning" />
                <p className="text-sm text-foreground">{alert.message}</p>
                <Badge variant="outline" className="text-[10px]">{alert.alert_type.replace('_', ' ')}</Badge>
              </div>
              <Button variant="ghost" size="sm" onClick={() => acknowledgeAlert(alert.id)}>Dismiss</Button>
            </div>
          ))}
        </div>
      )}

      <Tabs defaultValue="policies">
        <TabsList className="mb-4">
          <TabsTrigger value="policies"><Settings className="w-3.5 h-3.5 mr-1.5" />Policies</TabsTrigger>
          <TabsTrigger value="records"><Clock className="w-3.5 h-3.5 mr-1.5" />Records</TabsTrigger>
        </TabsList>

        <TabsContent value="policies">
          <div className="grid gap-4">
            {policies.length === 0 ? (
              <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">No overtime policies configured</CardContent></Card>
            ) : policies.map(p => (
              <Card key={p.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base">{p.name}</CardTitle>
                      <Badge variant="outline" className={p.is_active ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}>
                        {p.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">v{p.version}</Badge>
                    </div>
                    {isAdmin && (
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>Edit</Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => deletePolicy(p.id)}>
                          <Trash2 className="w-3.5 h-3.5 text-destructive" />
                        </Button>
                      </div>
                    )}
                  </div>
                  <CardDescription>Priority: {p.priority_order} · Effective: {p.effective_from}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div className="p-3 rounded bg-muted/30 border border-border">
                      <p className="text-xs text-muted-foreground">Daily</p>
                      <p className="font-medium">&gt;{p.daily_threshold}h → {p.daily_multiplier}x</p>
                      {p.daily_cap && <p className="text-xs text-muted-foreground">Cap: {p.daily_cap}h</p>}
                    </div>
                    <div className="p-3 rounded bg-muted/30 border border-border">
                      <p className="text-xs text-muted-foreground">Weekly</p>
                      <p className="font-medium">{p.weekly_threshold ? `>${p.weekly_threshold}h → ${p.weekly_multiplier}x` : 'Not set'}</p>
                    </div>
                    <div className="p-3 rounded bg-muted/30 border border-border">
                      <p className="text-xs text-muted-foreground">Weekend</p>
                      <p className="font-medium">{p.weekend_multiplier}x</p>
                    </div>
                    <div className="p-3 rounded bg-muted/30 border border-border">
                      <p className="text-xs text-muted-foreground">Holiday</p>
                      <p className="font-medium">{p.holiday_multiplier}x</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="records">
          <Card>
            <CardHeader>
              <CardTitle>Overtime Records</CardTitle>
              <CardDescription>Calculated overtime per employee per period</CardDescription>
            </CardHeader>
            <CardContent>
              {records.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No overtime records yet</p>
              ) : (
                <div className="divide-y divide-border">
                  {records.map(r => (
                    <div key={r.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="text-sm font-medium">{new Date(r.period_date).toLocaleDateString()}</p>
                        <p className="text-xs text-muted-foreground">{r.period_type} · Regular: {r.regular_hours}h</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-sm font-medium text-accent">+{r.overtime_hours}h OT</p>
                          <p className="text-xs text-muted-foreground">{r.multiplier_applied}x · {r.payout_type.replace('_', ' ')}</p>
                        </div>
                        {r.is_locked && <Badge variant="outline" className="text-[10px]">🔒</Badge>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit/Create Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editPolicy?.id ? 'Edit' : 'Create'} Overtime Policy</DialogTitle>
          </DialogHeader>
          {editPolicy && (
            <div className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Policy Name</Label>
                  <Input value={editPolicy.name} onChange={e => setEditPolicy({ ...editPolicy, name: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Priority Order</Label>
                  <Input type="number" value={editPolicy.priority_order} onChange={e => setEditPolicy({ ...editPolicy, priority_order: parseInt(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Effective From</Label>
                  <Input type="date" value={editPolicy.effective_from} onChange={e => setEditPolicy({ ...editPolicy, effective_from: e.target.value })} />
                </div>
                <div className="flex items-end pb-1">
                  <div className="flex items-center gap-2">
                    <Switch checked={editPolicy.is_active} onCheckedChange={v => setEditPolicy({ ...editPolicy, is_active: v })} />
                    <Label>Active</Label>
                  </div>
                </div>
              </div>
              <div className="border-t border-border pt-4">
                <p className="text-sm font-medium mb-3">Daily Overtime</p>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1"><Label className="text-xs">Threshold (hrs)</Label><Input type="number" step="0.5" value={editPolicy.daily_threshold} onChange={e => setEditPolicy({ ...editPolicy, daily_threshold: parseFloat(e.target.value) })} /></div>
                  <div className="space-y-1"><Label className="text-xs">Multiplier</Label><Input type="number" step="0.1" value={editPolicy.daily_multiplier} onChange={e => setEditPolicy({ ...editPolicy, daily_multiplier: parseFloat(e.target.value) })} /></div>
                  <div className="space-y-1"><Label className="text-xs">Cap (hrs)</Label><Input type="number" step="0.5" value={editPolicy.daily_cap || ''} onChange={e => setEditPolicy({ ...editPolicy, daily_cap: e.target.value ? parseFloat(e.target.value) : null })} placeholder="No cap" /></div>
                </div>
              </div>
              <div className="border-t border-border pt-4">
                <p className="text-sm font-medium mb-3">Weekly Overtime</p>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1"><Label className="text-xs">Threshold (hrs)</Label><Input type="number" step="0.5" value={editPolicy.weekly_threshold || ''} onChange={e => setEditPolicy({ ...editPolicy, weekly_threshold: e.target.value ? parseFloat(e.target.value) : null })} placeholder="Not set" /></div>
                  <div className="space-y-1"><Label className="text-xs">Multiplier</Label><Input type="number" step="0.1" value={editPolicy.weekly_multiplier} onChange={e => setEditPolicy({ ...editPolicy, weekly_multiplier: parseFloat(e.target.value) })} /></div>
                  <div className="space-y-1"><Label className="text-xs">Cap (hrs)</Label><Input type="number" step="0.5" value={editPolicy.weekly_cap || ''} onChange={e => setEditPolicy({ ...editPolicy, weekly_cap: e.target.value ? parseFloat(e.target.value) : null })} placeholder="No cap" /></div>
                </div>
              </div>
              <div className="border-t border-border pt-4">
                <p className="text-sm font-medium mb-3">Special Multipliers</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1"><Label className="text-xs">Weekend</Label><Input type="number" step="0.1" value={editPolicy.weekend_multiplier} onChange={e => setEditPolicy({ ...editPolicy, weekend_multiplier: parseFloat(e.target.value) })} /></div>
                  <div className="space-y-1"><Label className="text-xs">Holiday</Label><Input type="number" step="0.1" value={editPolicy.holiday_multiplier} onChange={e => setEditPolicy({ ...editPolicy, holiday_multiplier: parseFloat(e.target.value) })} /></div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button onClick={savePolicy} className="gap-1.5"><Save className="w-4 h-4" />Save</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
