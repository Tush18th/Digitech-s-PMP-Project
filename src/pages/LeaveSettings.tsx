import { useState, useEffect } from 'react';
// import { supabase } from '@/integrations/supabase/client';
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

  // Mock Data
  const mockLeaveTypes: LeaveType[] = [
    { id: '1', name: 'Casual Leave', code: 'CL', description: 'Personal time off', is_paid: true, is_active: true, allow_half_day: true, allow_hourly: true, requires_document: false, min_days_notice: 2, max_consecutive_days: 3, gender_restriction: null, is_comp_off: false, sort_order: 1 },
    { id: '2', name: 'Sick Leave', code: 'SL', description: 'Medical leave', is_paid: true, is_active: true, allow_half_day: true, allow_hourly: false, requires_document: true, min_days_notice: 0, max_consecutive_days: null, gender_restriction: null, is_comp_off: false, sort_order: 2 },
  ];

  const mockPolicies: LeavePolicy[] = [
    { id: '1', name: 'Standard Policy', leave_type_id: '1', is_active: true, entitlement_model: 'fixed', annual_quota: 12, allocation_frequency: 'yearly', carry_forward_enabled: true, carry_forward_max: 5, encashment_enabled: false, sandwich_enabled: false, sandwich_threshold_days: 2, proration_enabled: true, leave_types: { name: 'Casual Leave', code: 'CL' } },
    { id: '2', name: 'Medical Policy', leave_type_id: '2', is_active: true, entitlement_model: 'fixed', annual_quota: 10, allocation_frequency: 'yearly', carry_forward_enabled: false, carry_forward_max: 0, encashment_enabled: false, sandwich_enabled: true, sandwich_threshold_days: 3, proration_enabled: true, leave_types: { name: 'Sick Leave', code: 'SL' } },
  ];

  useEffect(() => {
    if (!isAdmin) return;
    const fetch = async () => {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 600));

      setLeaveTypes(mockLeaveTypes);
      setPolicies(mockPolicies);
      setLoading(false);
    };
    fetch();
  }, [isAdmin]);

  const handleAddType = async () => {
    if (!typeForm.name || !typeForm.code) { toast.error('Name and code required'); return; }
    setSavingType(true);

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const newType = {
      ...typeForm,
      id: 'lt-' + Date.now(),
      is_active: true,
      requires_document: false,
      max_consecutive_days: null,
      gender_restriction: null,
      is_comp_off: false,
      sort_order: leaveTypes.length + 1,
      allow_hourly: false, // Default
    };

    setLeaveTypes(prev => [...prev, newType]);

    toast.success('Leave type added');
    setTypeDialogOpen(false);
    setTypeForm({ name: '', code: '', description: '', is_paid: true, allow_half_day: true, min_days_notice: 0 });
    setSavingType(false);
  };

  const handleAddPolicy = async () => {
    if (!policyForm.name || !policyForm.leave_type_id) { toast.error('Name and leave type required'); return; }
    setSavingPolicy(true);

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 600));

    const selectedType = leaveTypes.find(t => t.id === policyForm.leave_type_id);
    const newPolicy = {
      ...policyForm,
      id: 'lp-' + Date.now(),
      is_active: true,
      leave_types: selectedType ? { name: selectedType.name, code: selectedType.code } : null,
    };

    setPolicies(prev => [newPolicy, ...prev]);
    toast.success('Leave policy added');
    setPolicyDialogOpen(false);
    setPolicyForm({ name: '', leave_type_id: '', entitlement_model: 'fixed', annual_quota: 0, allocation_frequency: 'yearly', carry_forward_enabled: false, carry_forward_max: 0, encashment_enabled: false, sandwich_enabled: false, sandwich_threshold_days: 2, proration_enabled: true });
    setSavingPolicy(false);
  };

  const toggleTypeActive = async (id: string, current: boolean) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 400));
    setLeaveTypes(prev => prev.map(t => t.id === id ? { ...t, is_active: !current } : t));
  };

  // ... Bradford Config Component ... 

  function BradfordConfig() {
    const [config, setConfig] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      // Mock data
      setTimeout(() => {
        setConfig({
          id: '1',
          low_threshold: 50,
          medium_threshold: 200,
          high_threshold: 400,
          critical_threshold: 600,
          calculation_period_months: 12,
          is_active: true
        });
        setLoading(false);
      }, 500);
    }, []);

    const handleSave = async () => {
      if (!config) return;
      // Simulate API
      await new Promise(resolve => setTimeout(resolve, 600));
      toast.success('Bradford config saved');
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

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Leave Settings</h1>
          <p className="text-muted-foreground text-sm mt-1">Configure leave types and policies</p>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="types">Leave Types</TabsTrigger>
          <TabsTrigger value="policies">Leave Policies</TabsTrigger>
          <TabsTrigger value="bradford">Bradford Score</TabsTrigger>
        </TabsList>

        <TabsContent value="types">
          <div className="flex justify-end mb-4">
            <Button onClick={() => setTypeDialogOpen(true)} size="sm" className="gap-2">
              <Plus className="w-4 h-4" /> Add Leave Type
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {leaveTypes.map(t => (
              <Card key={t.id}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{t.name} ({t.code})</CardTitle>
                  <Switch checked={t.is_active} onCheckedChange={() => toggleTypeActive(t.id, t.is_active)} />
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">{t.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="policies">
          <div className="flex justify-end mb-4">
            <Button onClick={() => setPolicyDialogOpen(true)} size="sm" className="gap-2">
              <Plus className="w-4 h-4" /> Add Policy
            </Button>
          </div>
          <div className="grid gap-4">
            {policies.map(p => (
              <Card key={p.id}>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">{p.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-xs space-y-1">
                    <p>Quota: {p.annual_quota} days</p>
                    <p>Model: {p.entitlement_model}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="bradford">
          <BradfordConfig />
        </TabsContent>
      </Tabs>
    </div>
  );
}
