import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Plus, Settings, Shield, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

interface LeaveType {
  id: string; name: string; code: string; description: string; is_paid: boolean; is_active: boolean;
  allow_half_day: boolean; allow_hourly: boolean; requires_document: boolean; min_days_notice: number;
  max_consecutive_days: number | null; gender_restriction: string | null; is_comp_off: boolean; sort_order: number;
}

interface LeavePolicy {
  id: string; name: string; leave_type_id: string; is_active: boolean; entitlement_model: string;
  annual_quota: number; allocation_frequency: string; carry_forward_enabled: boolean; carry_forward_max: number;
  encashment_enabled: boolean; sandwich_enabled: boolean; sandwich_threshold_days: number;
  proration_enabled: boolean; leave_types?: { name: string; code: string } | null;
}

export default function LeaveSettings() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole('admin') || hasRole('manager');
  const [tab, setTab] = useState('types');
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [policies, setPolicies] = useState<LeavePolicy[]>([]);
  const [loading, setLoading] = useState(true);

  // Add type dialog
  const [typeDialogOpen, setTypeDialogOpen] = useState(false);
  const [typeForm, setTypeForm] = useState({ name: '', code: '', description: '', is_paid: true, allow_half_day: true, min_days_notice: 0 });
  const [savingType, setSavingType] = useState(false);

  // Add policy dialog
  const [policyDialogOpen, setPolicyDialogOpen] = useState(false);
  const [policyForm, setPolicyForm] = useState({
    name: '', leave_type_id: '', entitlement_model: 'fixed', annual_quota: 0,
    allocation_frequency: 'yearly', carry_forward_enabled: false, carry_forward_max: 0,
    encashment_enabled: false, sandwich_enabled: false, sandwich_threshold_days: 2, proration_enabled: true,
  });
  const [savingPolicy, setSavingPolicy] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    const fetch = async () => {
      const [typesRes, policiesRes] = await Promise.all([
        supabase.from('leave_types').select('*').order('sort_order'),
        supabase.from('leave_policies').select('*, leave_types:leave_type_id(name, code)').order('created_at', { ascending: false }),
      ]);
      setLeaveTypes((typesRes.data as unknown as LeaveType[]) || []);
      setPolicies((policiesRes.data as unknown as LeavePolicy[]) || []);
      setLoading(false);
    };
    fetch();
  }, [isAdmin]);

  const handleAddType = async () => {
    if (!typeForm.name || !typeForm.code) { toast.error('Name and code required'); return; }
    setSavingType(true);
    const { error } = await supabase.from('leave_types').insert(typeForm);
    if (error) toast.error(error.message);
    else {
      toast.success('Leave type added');
      const { data } = await supabase.from('leave_types').select('*').order('sort_order');
      setLeaveTypes((data as unknown as LeaveType[]) || []);
      setTypeDialogOpen(false);
      setTypeForm({ name: '', code: '', description: '', is_paid: true, allow_half_day: true, min_days_notice: 0 });
    }
    setSavingType(false);
  };

  const handleAddPolicy = async () => {
    if (!policyForm.name || !policyForm.leave_type_id) { toast.error('Name and leave type required'); return; }
    setSavingPolicy(true);
    const { error } = await supabase.from('leave_policies').insert(policyForm);
    if (error) toast.error(error.message);
    else {
      toast.success('Leave policy added');
      const { data } = await supabase.from('leave_policies').select('*, leave_types:leave_type_id(name, code)').order('created_at', { ascending: false });
      setPolicies((data as unknown as LeavePolicy[]) || []);
      setPolicyDialogOpen(false);
      setPolicyForm({ name: '', leave_type_id: '', entitlement_model: 'fixed', annual_quota: 0, allocation_frequency: 'yearly', carry_forward_enabled: false, carry_forward_max: 0, encashment_enabled: false, sandwich_enabled: false, sandwich_threshold_days: 2, proration_enabled: true });
    }
    setSavingPolicy(false);
  };

  const toggleTypeActive = async (id: string, current: boolean) => {
    await supabase.from('leave_types').update({ is_active: !current }).eq('id', id);
    setLeaveTypes(prev => prev.map(t => t.id === id ? { ...t, is_active: !current } : t));
  };

  if (!isAdmin) return <div className="p-6 text-muted-foreground">Admin access required.</div>;
  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      <div>
        <h1 className="text-2xl font-heading font-bold text-foreground">Leave Configuration</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage leave types, policies, entitlements, and rules</p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="types">Leave Types</TabsTrigger>
          <TabsTrigger value="policies">Policies</TabsTrigger>
          <TabsTrigger value="cancellation">Cancellation Rules</TabsTrigger>
          <TabsTrigger value="bradford">Bradford Score</TabsTrigger>
        </TabsList>

        <TabsContent value="types" className="mt-4 space-y-3">
          <div className="flex justify-end">
            <Button onClick={() => setTypeDialogOpen(true)} className="gap-2"><Plus className="w-4 h-4" /> Add Leave Type</Button>
          </div>
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="grid grid-cols-[1fr_60px_60px_60px_60px_80px_60px] gap-2 px-4 py-2.5 bg-muted/30 border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <span>Name</span><span>Code</span><span>Paid</span><span>½ Day</span><span>Hourly</span><span>Notice</span><span>Active</span>
            </div>
            <div className="divide-y divide-border">
              {leaveTypes.map(t => (
                <div key={t.id} className="grid grid-cols-[1fr_60px_60px_60px_60px_80px_60px] gap-2 px-4 py-2.5 items-center text-sm">
                  <div>
                    <span className="font-medium text-foreground">{t.name}</span>
                    {t.gender_restriction && <Badge variant="outline" className="ml-2 text-[8px]">{t.gender_restriction}</Badge>}
                    {t.is_comp_off && <Badge variant="outline" className="ml-2 text-[8px] bg-amber-500/10 text-amber-600">Comp Off</Badge>}
                  </div>
                  <span className="text-xs font-mono">{t.code}</span>
                  <span className="text-xs">{t.is_paid ? '✓' : '—'}</span>
                  <span className="text-xs">{t.allow_half_day ? '✓' : '—'}</span>
                  <span className="text-xs">{t.allow_hourly ? '✓' : '—'}</span>
                  <span className="text-xs">{t.min_days_notice}d</span>
                  <Switch checked={t.is_active} onCheckedChange={() => toggleTypeActive(t.id, t.is_active)} />
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="policies" className="mt-4 space-y-3">
          <div className="flex justify-end">
            <Button onClick={() => setPolicyDialogOpen(true)} className="gap-2"><Plus className="w-4 h-4" /> Add Policy</Button>
          </div>
          <div className="grid gap-3">
            {policies.map(p => (
              <Card key={p.id} className="border-border">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-foreground">{p.name}</h3>
                        <Badge variant="outline" className="text-[9px]">{(p.leave_types as any)?.code}</Badge>
                        <Badge variant="outline" className="text-[9px] capitalize">{p.entitlement_model}</Badge>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-3 text-xs">
                        <div><span className="text-muted-foreground">Quota:</span> <strong>{p.annual_quota} days</strong></div>
                        <div><span className="text-muted-foreground">Frequency:</span> <strong className="capitalize">{p.allocation_frequency}</strong></div>
                        <div><span className="text-muted-foreground">Carry Forward:</span> <strong>{p.carry_forward_enabled ? `${p.carry_forward_max}d max` : 'No'}</strong></div>
                        <div><span className="text-muted-foreground">Encashment:</span> <strong>{p.encashment_enabled ? 'Yes' : 'No'}</strong></div>
                        <div><span className="text-muted-foreground">Sandwich:</span> <strong>{p.sandwich_enabled ? `After ${p.sandwich_threshold_days}d` : 'No'}</strong></div>
                      </div>
                    </div>
                    <Badge variant={p.is_active ? 'default' : 'secondary'} className="text-[9px]">{p.is_active ? 'Active' : 'Inactive'}</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
            {policies.length === 0 && (
              <Card className="border-dashed"><CardContent className="p-8 text-center text-sm text-muted-foreground">No policies configured yet</CardContent></Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="cancellation" className="mt-4">
          <Card><CardContent className="p-6 text-center text-sm text-muted-foreground">Leave cancellation rules configuration — coming soon</CardContent></Card>
        </TabsContent>

        <TabsContent value="bradford" className="mt-4">
          <BradfordConfig />
        </TabsContent>
      </Tabs>

      {/* Add Type Dialog */}
      <Dialog open={typeDialogOpen} onOpenChange={setTypeDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Leave Type</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Name *</Label><Input value={typeForm.name} onChange={e => setTypeForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Code *</Label><Input value={typeForm.code} onChange={e => setTypeForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} maxLength={5} /></div>
            </div>
            <div className="space-y-1.5"><Label>Description</Label><Input value={typeForm.description} onChange={e => setTypeForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div className="flex items-center justify-between"><Label>Paid Leave</Label><Switch checked={typeForm.is_paid} onCheckedChange={v => setTypeForm(f => ({ ...f, is_paid: v }))} /></div>
            <div className="flex items-center justify-between"><Label>Allow Half Day</Label><Switch checked={typeForm.allow_half_day} onCheckedChange={v => setTypeForm(f => ({ ...f, allow_half_day: v }))} /></div>
            <div className="space-y-1.5"><Label>Min Notice (days)</Label><Input type="number" value={typeForm.min_days_notice} onChange={e => setTypeForm(f => ({ ...f, min_days_notice: Number(e.target.value) }))} /></div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setTypeDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleAddType} disabled={savingType}>{savingType ? 'Adding...' : 'Add Type'}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Policy Dialog */}
      <Dialog open={policyDialogOpen} onOpenChange={setPolicyDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Add Leave Policy</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Policy Name *</Label><Input value={policyForm.name} onChange={e => setPolicyForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="space-y-1.5">
                <Label>Leave Type *</Label>
                <Select value={policyForm.leave_type_id} onValueChange={v => setPolicyForm(f => ({ ...f, leave_type_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{leaveTypes.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Entitlement Model</Label>
                <Select value={policyForm.entitlement_model} onValueChange={v => setPolicyForm(f => ({ ...f, entitlement_model: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fixed">Fixed</SelectItem>
                    <SelectItem value="experience_based">Experience-Based</SelectItem>
                    <SelectItem value="grant_based">Grant-Based</SelectItem>
                    <SelectItem value="attendance_based">Attendance-Based</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Annual Quota</Label><Input type="number" value={policyForm.annual_quota} onChange={e => setPolicyForm(f => ({ ...f, annual_quota: Number(e.target.value) }))} /></div>
            </div>
            <div className="space-y-1.5">
              <Label>Allocation Frequency</Label>
              <Select value={policyForm.allocation_frequency} onValueChange={v => setPolicyForm(f => ({ ...f, allocation_frequency: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="yearly">Yearly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between"><Label>Carry Forward</Label><Switch checked={policyForm.carry_forward_enabled} onCheckedChange={v => setPolicyForm(f => ({ ...f, carry_forward_enabled: v }))} /></div>
            {policyForm.carry_forward_enabled && (
              <div className="space-y-1.5"><Label>Max Carry Forward Days</Label><Input type="number" value={policyForm.carry_forward_max} onChange={e => setPolicyForm(f => ({ ...f, carry_forward_max: Number(e.target.value) }))} /></div>
            )}
            <div className="flex items-center justify-between"><Label>Encashment</Label><Switch checked={policyForm.encashment_enabled} onCheckedChange={v => setPolicyForm(f => ({ ...f, encashment_enabled: v }))} /></div>
            <div className="flex items-center justify-between"><Label>Sandwich Policy</Label><Switch checked={policyForm.sandwich_enabled} onCheckedChange={v => setPolicyForm(f => ({ ...f, sandwich_enabled: v }))} /></div>
            {policyForm.sandwich_enabled && (
              <div className="space-y-1.5"><Label>Sandwich Threshold (days)</Label><Input type="number" value={policyForm.sandwich_threshold_days} onChange={e => setPolicyForm(f => ({ ...f, sandwich_threshold_days: Number(e.target.value) }))} /></div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPolicyDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleAddPolicy} disabled={savingPolicy}>{savingPolicy ? 'Adding...' : 'Add Policy'}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BradfordConfig() {
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('bradford_config').select('*').limit(1).single().then(({ data }) => {
      setConfig(data);
      setLoading(false);
    });
  }, []);

  const handleSave = async () => {
    if (!config) return;
    const { error } = await supabase.from('bradford_config').update({
      low_threshold: config.low_threshold,
      medium_threshold: config.medium_threshold,
      high_threshold: config.high_threshold,
      critical_threshold: config.critical_threshold,
      calculation_period_months: config.calculation_period_months,
      is_active: config.is_active,
    }).eq('id', config.id);
    if (error) toast.error(error.message);
    else toast.success('Bradford config saved');
  };

  if (loading) return <div className="p-4"><Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" /></div>;
  if (!config) return <div className="p-4 text-sm text-muted-foreground">No configuration found</div>;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-500" /> Bradford Score Configuration
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <Label>Enable Bradford Score</Label>
          <Switch checked={config.is_active} onCheckedChange={v => setConfig((c: any) => ({ ...c, is_active: v }))} />
        </div>
        <p className="text-xs text-muted-foreground">Formula: S² × D (S = absence instances, D = total days absent)</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="space-y-1.5"><Label className="text-xs">Low (green)</Label><Input type="number" value={config.low_threshold} onChange={e => setConfig((c: any) => ({ ...c, low_threshold: Number(e.target.value) }))} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Medium (amber)</Label><Input type="number" value={config.medium_threshold} onChange={e => setConfig((c: any) => ({ ...c, medium_threshold: Number(e.target.value) }))} /></div>
          <div className="space-y-1.5"><Label className="text-xs">High (orange)</Label><Input type="number" value={config.high_threshold} onChange={e => setConfig((c: any) => ({ ...c, high_threshold: Number(e.target.value) }))} /></div>
          <div className="space-y-1.5"><Label className="text-xs">Critical (red)</Label><Input type="number" value={config.critical_threshold} onChange={e => setConfig((c: any) => ({ ...c, critical_threshold: Number(e.target.value) }))} /></div>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Calculation Period (months)</Label>
          <Input type="number" value={config.calculation_period_months} onChange={e => setConfig((c: any) => ({ ...c, calculation_period_months: Number(e.target.value) }))} className="w-32" />
        </div>
        <Button onClick={handleSave} size="sm">Save Configuration</Button>
      </CardContent>
    </Card>
  );
}
