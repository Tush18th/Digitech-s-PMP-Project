import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Clock, Shield, Coffee, MapPin, Wifi, ToggleLeft,
  Save, Plus, Trash2, Loader2,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export default function AttendanceSettings() {
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const isAdmin = hasRole('admin');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Policy state
  const [policy, setPolicy] = useState<any>(null);
  // Shift state
  const [shift, setShift] = useState<any>(null);
  // Break types
  const [breakTypes, setBreakTypes] = useState<any[]>([]);
  // Toggles
  const [toggles, setToggles] = useState<any[]>([]);
  // Geo-fences
  const [geoFences, setGeoFences] = useState<any[]>([]);
  // IP whitelist
  const [ipList, setIpList] = useState<any[]>([]);

  // New item states
  const [newBreakName, setNewBreakName] = useState('');
  const [newBreakCategory, setNewBreakCategory] = useState('personal');
  const [newBreakDuration, setNewBreakDuration] = useState(30);
  const [newBreakPaid, setNewBreakPaid] = useState(false);

  const [newGeoName, setNewGeoName] = useState('');
  const [newGeoLat, setNewGeoLat] = useState('');
  const [newGeoLng, setNewGeoLng] = useState('');
  const [newGeoRadius, setNewGeoRadius] = useState(200);

  const [newIp, setNewIp] = useState('');
  const [newIpLabel, setNewIpLabel] = useState('');

  useEffect(() => {
    if (!isAdmin) { navigate('/attendance'); return; }
    fetchAll();
  }, [isAdmin]);

  const fetchAll = async () => {
    const [pRes, sRes, bRes, tRes, gRes, iRes] = await Promise.all([
      supabase.from('attendance_policies').select('*').eq('is_active', true).order('effective_from', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('attendance_shifts').select('*').eq('is_default', true).limit(1).maybeSingle(),
      supabase.from('break_types').select('*').order('name'),
      supabase.from('attendance_feature_toggles').select('*').order('feature_key'),
      supabase.from('geo_fence_zones').select('*').order('name'),
      supabase.from('ip_whitelist').select('*').order('ip_address'),
    ]);
    setPolicy(pRes.data);
    setShift(sRes.data);
    setBreakTypes(bRes.data || []);
    setToggles(tRes.data || []);
    setGeoFences(gRes.data || []);
    setIpList(iRes.data || []);
    setLoading(false);
  };

  const savePolicy = async () => {
    if (!policy) return;
    setSaving(true);
    const { error } = await supabase.from('attendance_policies').update({
      name: policy.name,
      calculation_method: policy.calculation_method,
      strict_mode: policy.strict_mode,
      full_day_hours: policy.full_day_hours,
      half_day_hours: policy.half_day_hours,
      rounding_rule: policy.rounding_rule,
      rounding_minutes: policy.rounding_minutes,
      grace_late_minutes: policy.grace_late_minutes,
      grace_early_minutes: policy.grace_early_minutes,
      max_daily_hours: policy.max_daily_hours,
      overtime_daily_cap: policy.overtime_daily_cap,
    }).eq('id', policy.id);
    setSaving(false);
    if (error) toast.error('Failed to save policy'); else toast.success('Policy saved');
  };

  const saveShift = async () => {
    if (!shift) return;
    setSaving(true);
    const { error } = await supabase.from('attendance_shifts').update({
      name: shift.name,
      start_time: shift.start_time,
      end_time: shift.end_time,
      is_night_shift: shift.is_night_shift,
      late_night_start: shift.late_night_start,
      late_night_end: shift.late_night_end,
      late_night_multiplier: shift.late_night_multiplier,
    }).eq('id', shift.id);
    setSaving(false);
    if (error) toast.error('Failed to save shift'); else toast.success('Shift saved');
  };

  const toggleFeature = async (id: string, enabled: boolean) => {
    await supabase.from('attendance_feature_toggles').update({ enabled }).eq('id', id);
    setToggles(prev => prev.map(t => t.id === id ? { ...t, enabled } : t));
  };

  const addBreakType = async () => {
    if (!newBreakName.trim()) return;
    const { data, error } = await supabase.from('break_types').insert({
      name: newBreakName, category: newBreakCategory,
      max_duration_minutes: newBreakDuration, is_paid: newBreakPaid,
    }).select().single();
    if (error) { toast.error('Failed to add'); return; }
    setBreakTypes(prev => [...prev, data]);
    setNewBreakName('');
    toast.success('Break type added');
  };

  const deleteBreakType = async (id: string) => {
    await supabase.from('break_types').delete().eq('id', id);
    setBreakTypes(prev => prev.filter(b => b.id !== id));
  };

  const addGeoFence = async () => {
    if (!newGeoName.trim() || !newGeoLat || !newGeoLng) return;
    const { data, error } = await supabase.from('geo_fence_zones').insert({
      name: newGeoName, latitude: parseFloat(newGeoLat),
      longitude: parseFloat(newGeoLng), radius_meters: newGeoRadius,
    }).select().single();
    if (error) { toast.error('Failed to add'); return; }
    setGeoFences(prev => [...prev, data]);
    setNewGeoName(''); setNewGeoLat(''); setNewGeoLng('');
    toast.success('Geo-fence added');
  };

  const deleteGeoFence = async (id: string) => {
    await supabase.from('geo_fence_zones').delete().eq('id', id);
    setGeoFences(prev => prev.filter(g => g.id !== id));
  };

  const addIp = async () => {
    if (!newIp.trim()) return;
    const { data, error } = await supabase.from('ip_whitelist').insert({ ip_address: newIp, label: newIpLabel }).select().single();
    if (error) { toast.error('Failed to add'); return; }
    setIpList(prev => [...prev, data]);
    setNewIp(''); setNewIpLabel('');
    toast.success('IP added');
  };

  const deleteIp = async (id: string) => {
    await supabase.from('ip_whitelist').delete().eq('id', id);
    setIpList(prev => prev.filter(i => i.id !== id));
  };

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate('/attendance')}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Attendance Settings</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Configure policies, shifts, breaks, and validation rules</p>
        </div>
      </div>

      <Tabs defaultValue="policy">
        <TabsList className="mb-4">
          <TabsTrigger value="policy"><Clock className="w-3.5 h-3.5 mr-1.5" />Policy</TabsTrigger>
          <TabsTrigger value="shift"><Clock className="w-3.5 h-3.5 mr-1.5" />Shifts</TabsTrigger>
          <TabsTrigger value="breaks"><Coffee className="w-3.5 h-3.5 mr-1.5" />Breaks</TabsTrigger>
          <TabsTrigger value="geo"><MapPin className="w-3.5 h-3.5 mr-1.5" />Geo-Fencing</TabsTrigger>
          <TabsTrigger value="ip"><Wifi className="w-3.5 h-3.5 mr-1.5" />IP Whitelist</TabsTrigger>
          <TabsTrigger value="toggles"><ToggleLeft className="w-3.5 h-3.5 mr-1.5" />Features</TabsTrigger>
        </TabsList>

        {/* POLICY TAB */}
        <TabsContent value="policy">
          {policy && (
            <Card>
              <CardHeader>
                <CardTitle>Working Hours Policy</CardTitle>
                <CardDescription>Configure calculation method, thresholds, rounding, and grace periods</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Policy Name</Label>
                    <Input value={policy.name} onChange={e => setPolicy({ ...policy, name: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Calculation Method</Label>
                    <Select value={policy.calculation_method} onValueChange={v => setPolicy({ ...policy, calculation_method: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="first_last">First Check-in → Last Check-out</SelectItem>
                        <SelectItem value="session_based">Session-Based (Each Pair)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>Full Day Hours</Label>
                    <Input type="number" step="0.5" value={policy.full_day_hours} onChange={e => setPolicy({ ...policy, full_day_hours: parseFloat(e.target.value) })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Half Day Hours</Label>
                    <Input type="number" step="0.5" value={policy.half_day_hours} onChange={e => setPolicy({ ...policy, half_day_hours: parseFloat(e.target.value) })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Max Daily Hours</Label>
                    <Input type="number" step="0.5" value={policy.max_daily_hours} onChange={e => setPolicy({ ...policy, max_daily_hours: parseFloat(e.target.value) })} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>Rounding Rule</Label>
                    <Select value={policy.rounding_rule} onValueChange={v => setPolicy({ ...policy, rounding_rule: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        <SelectItem value="nearest">Nearest</SelectItem>
                        <SelectItem value="up">Round Up</SelectItem>
                        <SelectItem value="down">Round Down</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Rounding Minutes</Label>
                    <Select value={String(policy.rounding_minutes)} onValueChange={v => setPolicy({ ...policy, rounding_minutes: parseInt(v) })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5 min</SelectItem>
                        <SelectItem value="10">10 min</SelectItem>
                        <SelectItem value="15">15 min</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Overtime Daily Cap (hrs)</Label>
                    <Input type="number" step="0.5" value={policy.overtime_daily_cap || 4} onChange={e => setPolicy({ ...policy, overtime_daily_cap: parseFloat(e.target.value) })} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>Late Grace (minutes)</Label>
                    <Input type="number" value={policy.grace_late_minutes} onChange={e => setPolicy({ ...policy, grace_late_minutes: parseInt(e.target.value) })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Early Exit Grace (minutes)</Label>
                    <Input type="number" value={policy.grace_early_minutes} onChange={e => setPolicy({ ...policy, grace_early_minutes: parseInt(e.target.value) })} />
                  </div>
                  <div className="flex items-end pb-0.5">
                    <div className="flex items-center gap-2">
                      <Switch checked={policy.strict_mode} onCheckedChange={v => setPolicy({ ...policy, strict_mode: v })} />
                      <Label>Strict Mode</Label>
                    </div>
                  </div>
                </div>
                <Button onClick={savePolicy} disabled={saving} className="gap-1.5">
                  <Save className="w-4 h-4" />{saving ? 'Saving...' : 'Save Policy'}
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* SHIFT TAB */}
        <TabsContent value="shift">
          {shift && (
            <Card>
              <CardHeader>
                <CardTitle>Default Shift</CardTitle>
                <CardDescription>Configure working hours and late-night tracking</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>Shift Name</Label>
                    <Input value={shift.name} onChange={e => setShift({ ...shift, name: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Start Time</Label>
                    <Input type="time" value={shift.start_time} onChange={e => setShift({ ...shift, start_time: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>End Time</Label>
                    <Input type="time" value={shift.end_time} onChange={e => setShift({ ...shift, end_time: e.target.value })} />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={shift.is_night_shift} onCheckedChange={v => setShift({ ...shift, is_night_shift: v })} />
                  <Label>Night Shift / Late Night Tracking</Label>
                </div>
                {shift.is_night_shift && (
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label>Late Night Start</Label>
                      <Input type="time" value={shift.late_night_start} onChange={e => setShift({ ...shift, late_night_start: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Late Night End</Label>
                      <Input type="time" value={shift.late_night_end} onChange={e => setShift({ ...shift, late_night_end: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Pay Multiplier</Label>
                      <Input type="number" step="0.1" value={shift.late_night_multiplier} onChange={e => setShift({ ...shift, late_night_multiplier: parseFloat(e.target.value) })} />
                    </div>
                  </div>
                )}
                <Button onClick={saveShift} disabled={saving} className="gap-1.5">
                  <Save className="w-4 h-4" />{saving ? 'Saving...' : 'Save Shift'}
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* BREAKS TAB */}
        <TabsContent value="breaks">
          <Card>
            <CardHeader>
              <CardTitle>Break Types</CardTitle>
              <CardDescription>Manage break categories and duration limits</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="divide-y divide-border rounded border border-border">
                {breakTypes.map(bt => (
                  <div key={bt.id} className="flex items-center justify-between p-3">
                    <div className="flex items-center gap-3">
                      <Coffee className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">{bt.name}</p>
                        <p className="text-xs text-muted-foreground">{bt.category} · {bt.max_duration_minutes}m</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={bt.is_paid ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}>
                        {bt.is_paid ? 'Paid' : 'Unpaid'}
                      </Badge>
                      <Button variant="ghost" size="icon" onClick={() => deleteBreakType(bt.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-5 gap-2 items-end">
                <div className="space-y-1">
                  <Label className="text-xs">Name</Label>
                  <Input value={newBreakName} onChange={e => setNewBreakName(e.target.value)} placeholder="Break name" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Category</Label>
                  <Select value={newBreakCategory} onValueChange={setNewBreakCategory}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="lunch">Lunch</SelectItem>
                      <SelectItem value="personal">Personal</SelectItem>
                      <SelectItem value="official">Official</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Duration (min)</Label>
                  <Input type="number" value={newBreakDuration} onChange={e => setNewBreakDuration(parseInt(e.target.value))} />
                </div>
                <div className="flex items-center gap-2 pb-0.5">
                  <Switch checked={newBreakPaid} onCheckedChange={setNewBreakPaid} />
                  <Label className="text-xs">Paid</Label>
                </div>
                <Button onClick={addBreakType} className="gap-1"><Plus className="w-3.5 h-3.5" />Add</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* GEO TAB */}
        <TabsContent value="geo">
          <Card>
            <CardHeader>
              <CardTitle>Geo-Fence Zones</CardTitle>
              <CardDescription>Define office locations for GPS-based attendance validation</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="divide-y divide-border rounded border border-border">
                {geoFences.length === 0 ? (
                  <p className="p-4 text-sm text-muted-foreground text-center">No geo-fence zones configured</p>
                ) : geoFences.map(g => (
                  <div key={g.id} className="flex items-center justify-between p-3">
                    <div className="flex items-center gap-3">
                      <MapPin className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">{g.name}</p>
                        <p className="text-xs text-muted-foreground">{g.latitude}, {g.longitude} · {g.radius_meters}m radius</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => deleteGeoFence(g.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-5 gap-2 items-end">
                <div className="space-y-1">
                  <Label className="text-xs">Name</Label>
                  <Input value={newGeoName} onChange={e => setNewGeoName(e.target.value)} placeholder="Office name" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Latitude</Label>
                  <Input value={newGeoLat} onChange={e => setNewGeoLat(e.target.value)} placeholder="12.9716" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Longitude</Label>
                  <Input value={newGeoLng} onChange={e => setNewGeoLng(e.target.value)} placeholder="77.5946" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Radius (m)</Label>
                  <Input type="number" value={newGeoRadius} onChange={e => setNewGeoRadius(parseInt(e.target.value))} />
                </div>
                <Button onClick={addGeoFence} className="gap-1"><Plus className="w-3.5 h-3.5" />Add</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* IP TAB */}
        <TabsContent value="ip">
          <Card>
            <CardHeader>
              <CardTitle>IP Whitelist</CardTitle>
              <CardDescription>Restrict attendance to specific IP addresses</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="divide-y divide-border rounded border border-border">
                {ipList.length === 0 ? (
                  <p className="p-4 text-sm text-muted-foreground text-center">No IP restrictions configured</p>
                ) : ipList.map(ip => (
                  <div key={ip.id} className="flex items-center justify-between p-3">
                    <div className="flex items-center gap-3">
                      <Wifi className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium font-mono">{ip.ip_address}</p>
                        {ip.label && <p className="text-xs text-muted-foreground">{ip.label}</p>}
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => deleteIp(ip.id)}><Trash2 className="w-3.5 h-3.5 text-destructive" /></Button>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2 items-end">
                <div className="space-y-1">
                  <Label className="text-xs">IP Address</Label>
                  <Input value={newIp} onChange={e => setNewIp(e.target.value)} placeholder="192.168.1.0/24" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Label (optional)</Label>
                  <Input value={newIpLabel} onChange={e => setNewIpLabel(e.target.value)} placeholder="Main Office" />
                </div>
                <Button onClick={addIp} className="gap-1"><Plus className="w-3.5 h-3.5" />Add</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TOGGLES TAB */}
        <TabsContent value="toggles">
          <Card>
            <CardHeader>
              <CardTitle>Feature Toggles</CardTitle>
              <CardDescription>Enable or disable attendance features system-wide</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-border rounded border border-border">
                {toggles.map(t => (
                  <div key={t.id} className="flex items-center justify-between p-3">
                    <div>
                      <p className="text-sm font-medium">{t.label}</p>
                      <p className="text-xs text-muted-foreground">{t.feature_key}</p>
                    </div>
                    <Switch checked={t.enabled} onCheckedChange={v => toggleFeature(t.id, v)} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
