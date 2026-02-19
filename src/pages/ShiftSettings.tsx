import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  ArrowLeft, Clock, Save, Plus, Pencil, Trash2, Loader2,
  Settings, Zap, RotateCcw, Shield, MoreHorizontal, Users,
  Bell, CalendarDays, AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';

interface Shift {
  id: string; name: string; start_time: string; end_time: string; color: string;
  is_default: boolean; is_night_shift: boolean; active: boolean; description: string | null;
  margin_before_minutes: number; margin_after_minutes: number;
  core_start_time: string; core_end_time: string;
  weekend_source: string; shift_weekends: any;
  provide_allowance: boolean; allowance_min_hours: number;
  eligibility_criteria: any;
  late_night_start: string | null; late_night_end: string | null; late_night_multiplier: number | null;
}

interface ShiftPattern {
  id: string; name: string; description: string | null; pattern_type: string;
  cycle_days: number; pattern_definition: any; max_consecutive_days: number | null;
  mandatory_rest_days: number; is_active: boolean; created_at: string;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function ShiftSettings() {
  const navigate = useNavigate();
  const { hasRole, user } = useAuth();
  const isAdmin = hasRole('admin');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('general');

  // Data
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [mappingConfig, setMappingConfig] = useState<any>(null);
  const [autoConfig, setAutoConfig] = useState<any>(null);
  const [patterns, setPatterns] = useState<ShiftPattern[]>([]);

  // Dialogs
  const [shiftDialogOpen, setShiftDialogOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<Shift | null>(null);
  const [patternDialogOpen, setPatternDialogOpen] = useState(false);
  const [editingPattern, setEditingPattern] = useState<ShiftPattern | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: string; id: string; name: string } | null>(null);

  // Default shift selection
  const [defaultShiftId, setDefaultShiftId] = useState<string>('');

  // Shift form
  const [shiftForm, setShiftForm] = useState({
    name: '', start_time: '09:00', end_time: '18:00', color: '#3b82f6',
    description: '', is_night_shift: false,
    margin_before_minutes: 15, margin_after_minutes: 15,
    core_start_time: '09:00', core_end_time: '18:00',
    weekend_source: 'location', shift_weekends: [0, 6] as number[],
    provide_allowance: false, allowance_min_hours: 0,
    eligibility_criteria: [] as any[],
    late_night_start: '22:00', late_night_end: '06:00', late_night_multiplier: 1.5,
  });

  // Pattern form
  const [patternForm, setPatternForm] = useState({
    name: '', description: '', pattern_type: 'weekly' as string,
    cycle_days: 7, pattern_definition: [] as any[],
    max_consecutive_days: null as number | null, mandatory_rest_days: 1,
  });

  useEffect(() => {
    if (!isAdmin) { navigate('/attendance'); return; }
    fetchAll();
  }, [isAdmin]);

  const fetchAll = async () => {
    setLoading(true);

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));

    const mockShifts: Shift[] = [
      {
        id: '1', name: 'General Shift', start_time: '09:00', end_time: '18:00', color: '#3b82f6',
        is_default: true, is_night_shift: false, active: true, description: 'Standard 9-5 shift',
        margin_before_minutes: 15, margin_after_minutes: 15,
        core_start_time: '10:00', core_end_time: '16:00',
        weekend_source: 'location', shift_weekends: [0, 6],
        provide_allowance: false, allowance_min_hours: 0,
        eligibility_criteria: [],
        late_night_start: null, late_night_end: null, late_night_multiplier: null
      },
      {
        id: '2', name: 'Morning Shift', start_time: '06:00', end_time: '15:00', color: '#10b981',
        is_default: false, is_night_shift: false, active: true, description: 'Early bird shift',
        margin_before_minutes: 15, margin_after_minutes: 15,
        core_start_time: '07:00', core_end_time: '13:00',
        weekend_source: 'location', shift_weekends: [0, 6],
        provide_allowance: true, allowance_min_hours: 8,
        eligibility_criteria: [],
        late_night_start: null, late_night_end: null, late_night_multiplier: null
      },
      {
        id: '3', name: 'Night Shift', start_time: '22:00', end_time: '07:00', color: '#8b5cf6',
        is_default: false, is_night_shift: true, active: true, description: 'Overnight shift',
        margin_before_minutes: 30, margin_after_minutes: 30,
        core_start_time: '23:00', core_end_time: '05:00',
        weekend_source: 'shift', shift_weekends: [5, 6],
        provide_allowance: true, allowance_min_hours: 8,
        eligibility_criteria: [],
        late_night_start: '23:00', late_night_end: '06:00', late_night_multiplier: 1.5
      }
    ];

    const mockMappingConfig = {
      id: '1',
      view_by_manager: true, view_by_employee: true,
      edit_by_manager: true, edit_by_employee: false,
      edit_past_current_pay_period: false, edit_past_current_year: false,
      allow_dept_view: true, mandatory_reason_for_change: true,
      require_approval_for_change: true,
      notify_on_change_email: true, notify_on_change_feed: true
    };

    const mockAutoConfig = {
      id: '1',
      enabled: false,
      assignment_strategy: 'closest',
      notify_email: false, notify_feed: true,
      applicable_to: 'all',
      require_approval: false
    };

    const mockPatterns: ShiftPattern[] = [
      {
        id: '1', name: 'Weekly Rotation A', description: 'Standard 5-day work week', pattern_type: 'weekly',
        cycle_days: 7, pattern_definition: [], max_consecutive_days: 5,
        mandatory_rest_days: 2, is_active: true, created_at: new Date().toISOString()
      }
    ];

    setShifts(mockShifts);
    const def = mockShifts.find(s => s.is_default);
    if (def) setDefaultShiftId(def.id);
    setMappingConfig(mockMappingConfig);
    setAutoConfig(mockAutoConfig);
    setPatterns(mockPatterns);
    setLoading(false);
  };

  // Audit helper - Mock implementation
  const logAudit = async (entityType: string, entityId: string, action: string, oldVal: any, newVal: any, reason?: string) => {
    console.log(`[Audit] ${action} on ${entityType} ${entityId}`, { oldVal, newVal, reason });
  };

  // ── Default shift ──
  const setDefaultShift = async (shiftId: string) => {
    setSaving(true);

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    setDefaultShiftId(shiftId);
    setShifts(prev => prev.map(s => ({ ...s, is_default: s.id === shiftId })));
    toast.success('Default shift updated');
    setSaving(false);
  };

  // ── Shift CRUD ──
  const openShiftDialog = (shift?: Shift) => {
    if (shift) {
      setEditingShift(shift);
      setShiftForm({
        name: shift.name, start_time: shift.start_time, end_time: shift.end_time,
        color: shift.color || '#3b82f6', description: shift.description || '',
        is_night_shift: shift.is_night_shift,
        margin_before_minutes: shift.margin_before_minutes || 0,
        margin_after_minutes: shift.margin_after_minutes || 0,
        core_start_time: shift.core_start_time || '09:00',
        core_end_time: shift.core_end_time || '18:00',
        weekend_source: shift.weekend_source || 'location',
        shift_weekends: shift.shift_weekends || [0, 6],
        provide_allowance: shift.provide_allowance || false,
        allowance_min_hours: shift.allowance_min_hours || 0,
        eligibility_criteria: shift.eligibility_criteria || [],
        late_night_start: shift.late_night_start || '22:00',
        late_night_end: shift.late_night_end || '06:00',
        late_night_multiplier: shift.late_night_multiplier || 1.5,
      });
    } else {
      setEditingShift(null);
      setShiftForm({
        name: '', start_time: '09:00', end_time: '18:00', color: '#3b82f6',
        description: '', is_night_shift: false,
        margin_before_minutes: 15, margin_after_minutes: 15,
        core_start_time: '09:00', core_end_time: '18:00',
        weekend_source: 'location', shift_weekends: [0, 6],
        provide_allowance: false, allowance_min_hours: 0,
        eligibility_criteria: [],
        late_night_start: '22:00', late_night_end: '06:00', late_night_multiplier: 1.5,
      });
    }
    setShiftDialogOpen(true);
  };

  const saveShift = async () => {
    if (!shiftForm.name.trim()) { toast.error('Shift name is required'); return; }
    setSaving(true);

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));

    const payload: any = {
      name: shiftForm.name, start_time: shiftForm.start_time, end_time: shiftForm.end_time,
      color: shiftForm.color, description: shiftForm.description || null,
      is_night_shift: shiftForm.is_night_shift,
      margin_before_minutes: shiftForm.margin_before_minutes,
      margin_after_minutes: shiftForm.margin_after_minutes,
      core_start_time: shiftForm.core_start_time, core_end_time: shiftForm.core_end_time,
      weekend_source: shiftForm.weekend_source, shift_weekends: shiftForm.shift_weekends,
      provide_allowance: shiftForm.provide_allowance,
      allowance_min_hours: shiftForm.provide_allowance ? shiftForm.allowance_min_hours : 0,
      eligibility_criteria: shiftForm.eligibility_criteria,
      late_night_start: shiftForm.is_night_shift ? shiftForm.late_night_start : null,
      late_night_end: shiftForm.is_night_shift ? shiftForm.late_night_end : null,
      late_night_multiplier: shiftForm.is_night_shift ? shiftForm.late_night_multiplier : null,
      active: true,
    };

    if (editingShift) {
      setShifts(prev => prev.map(s => s.id === editingShift.id ? { ...s, ...payload } : s));
      toast.success('Shift updated');
    } else {
      const newShift = { ...payload, id: 'shift-' + Date.now(), is_default: false };
      setShifts(prev => [...prev, newShift]);
      toast.success('Shift created');
    }
    setSaving(false);
    setShiftDialogOpen(false);
  };

  const deleteShift = async () => {
    if (!deleteConfirm) return;
    const { id } = deleteConfirm;
    const shift = shifts.find(s => s.id === id);
    if (shift?.is_default) { toast.error('Cannot delete default shift'); setDeleteConfirm(null); return; }

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    setShifts(prev => prev.map(s => s.id === id ? { ...s, active: false } : s));
    toast.success('Shift deactivated');
    setDeleteConfirm(null);
  };

  // ── Mapping Config ──
  const saveMappingConfig = async () => {
    if (!mappingConfig?.id) return;
    setSaving(true);

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    toast.success('Shift mapping permissions saved');
    setSaving(false);
  };

  // ── Auto Shift Config ──
  const saveAutoConfig = async () => {
    if (!autoConfig?.id) return;
    setSaving(true);

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    toast.success('Auto shift assignment saved');
    setSaving(false);
  };

  // ── Pattern CRUD ──
  const openPatternDialog = (pattern?: ShiftPattern) => {
    if (pattern) {
      setEditingPattern(pattern);
      setPatternForm({
        name: pattern.name, description: pattern.description || '',
        pattern_type: pattern.pattern_type, cycle_days: pattern.cycle_days,
        pattern_definition: pattern.pattern_definition || [],
        max_consecutive_days: pattern.max_consecutive_days,
        mandatory_rest_days: pattern.mandatory_rest_days,
      });
    } else {
      setEditingPattern(null);
      setPatternForm({
        name: '', description: '', pattern_type: 'weekly', cycle_days: 7,
        pattern_definition: [], max_consecutive_days: null, mandatory_rest_days: 1,
      });
    }
    setPatternDialogOpen(true);
  };

  const savePattern = async () => {
    if (!patternForm.name.trim()) { toast.error('Pattern name is required'); return; }
    setSaving(true);

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));

    const payload: any = {
      name: patternForm.name, description: patternForm.description || null,
      pattern_type: patternForm.pattern_type, cycle_days: patternForm.cycle_days,
      pattern_definition: patternForm.pattern_definition,
      max_consecutive_days: patternForm.max_consecutive_days,
      mandatory_rest_days: patternForm.mandatory_rest_days,
      is_active: true,
      created_at: new Date().toISOString()
    };

    if (editingPattern) {
      setPatterns(prev => prev.map(p => p.id === editingPattern.id ? { ...p, ...payload } : p));
      toast.success('Pattern updated');
    } else {
      const newPattern = { ...payload, id: 'pat-' + Date.now() };
      setPatterns(prev => [...prev, newPattern]);
      toast.success('Pattern created');
    }
    setSaving(false);
    setPatternDialogOpen(false);
  };

  // Pattern definition builder
  const addPatternDay = () => {
    setPatternForm(f => ({
      ...f,
      pattern_definition: [...f.pattern_definition, { day: f.pattern_definition.length + 1, shift_id: shifts[0]?.id || '', type: 'work' }],
    }));
  };

  const updatePatternDay = (idx: number, field: string, value: any) => {
    setPatternForm(f => ({
      ...f,
      pattern_definition: f.pattern_definition.map((d: any, i: number) => i === idx ? { ...d, [field]: value } : d),
    }));
  };

  const removePatternDay = (idx: number) => {
    setPatternForm(f => ({
      ...f,
      pattern_definition: f.pattern_definition.filter((_: any, i: number) => i !== idx),
    }));
  };

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate('/attendance/settings')}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Shift Management</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Configure shifts, auto-assignment, patterns, and permissions</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="general"><Settings className="w-3.5 h-3.5 mr-1.5" />General</TabsTrigger>
          <TabsTrigger value="shifts"><Clock className="w-3.5 h-3.5 mr-1.5" />Manage Shifts</TabsTrigger>
          <TabsTrigger value="auto"><Zap className="w-3.5 h-3.5 mr-1.5" />Auto Assignment</TabsTrigger>
          <TabsTrigger value="patterns"><RotateCcw className="w-3.5 h-3.5 mr-1.5" />Shift Patterns</TabsTrigger>
        </TabsList>

        {/* ══════ GENERAL TAB ══════ */}
        <TabsContent value="general" className="space-y-6">
          {/* Default Shift */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Clock className="w-4 h-4" />Default Work Shift</CardTitle>
              <CardDescription>Select the default shift assigned to new employees and fallback scenarios</CardDescription>
            </CardHeader>
            <CardContent>
              <Select value={defaultShiftId} onValueChange={setDefaultShift}>
                <SelectTrigger className="max-w-md"><SelectValue placeholder="Select default shift" /></SelectTrigger>
                <SelectContent>
                  {shifts.filter(s => s.active).map(s => (
                    <SelectItem key={s.id} value={s.id}>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color || '#3b82f6' }} />
                        {s.name} [{s.start_time} – {s.end_time}]
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Shift Mapping Permissions */}
          {mappingConfig && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Shield className="w-4 h-4" />Shift Mapping Permissions</CardTitle>
                <CardDescription>Define who can view or modify shift assignments</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="rounded-lg border border-border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Permission</TableHead>
                        <TableHead className="text-center w-[140px]">Reporting Manager</TableHead>
                        <TableHead className="text-center w-[140px]">Employee (Self)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell className="text-sm">View shift mapping</TableCell>
                        <TableCell className="text-center"><Switch checked={mappingConfig.view_by_manager} onCheckedChange={v => setMappingConfig({ ...mappingConfig, view_by_manager: v })} /></TableCell>
                        <TableCell className="text-center"><Switch checked={mappingConfig.view_by_employee} onCheckedChange={v => setMappingConfig({ ...mappingConfig, view_by_employee: v })} /></TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="text-sm">Edit shift mapping</TableCell>
                        <TableCell className="text-center"><Switch checked={mappingConfig.edit_by_manager} onCheckedChange={v => setMappingConfig({ ...mappingConfig, edit_by_manager: v })} /></TableCell>
                        <TableCell className="text-center"><Switch checked={mappingConfig.edit_by_employee} onCheckedChange={v => setMappingConfig({ ...mappingConfig, edit_by_employee: v })} /></TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="text-sm">Edit past shifts (current pay period)</TableCell>
                        <TableCell className="text-center" colSpan={2}><Switch checked={mappingConfig.edit_past_current_pay_period} onCheckedChange={v => setMappingConfig({ ...mappingConfig, edit_past_current_pay_period: v })} /></TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="text-sm">Edit past shifts (current calendar year)</TableCell>
                        <TableCell className="text-center" colSpan={2}><Switch checked={mappingConfig.edit_past_current_year} onCheckedChange={v => setMappingConfig({ ...mappingConfig, edit_past_current_year: v })} /></TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Allow employees to view department members' shift schedules</Label>
                    <Switch checked={mappingConfig.allow_dept_view} onCheckedChange={v => setMappingConfig({ ...mappingConfig, allow_dept_view: v })} />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Make reason mandatory for shift change</Label>
                    <Switch checked={mappingConfig.mandatory_reason_for_change} onCheckedChange={v => setMappingConfig({ ...mappingConfig, mandatory_reason_for_change: v })} />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Require approval for shift changes</Label>
                    <Switch checked={mappingConfig.require_approval_for_change} onCheckedChange={v => setMappingConfig({ ...mappingConfig, require_approval_for_change: v })} />
                  </div>
                </div>

                <div className="border-t border-border pt-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Shift Change Notifications</p>
                  <div className="flex gap-4">
                    <div className="flex items-center gap-2">
                      <Switch checked={mappingConfig.notify_on_change_email} onCheckedChange={v => setMappingConfig({ ...mappingConfig, notify_on_change_email: v })} />
                      <Label className="text-sm">Email</Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={mappingConfig.notify_on_change_feed} onCheckedChange={v => setMappingConfig({ ...mappingConfig, notify_on_change_feed: v })} />
                      <Label className="text-sm">Feed Notification</Label>
                    </div>
                  </div>
                </div>

                {/* Shift Allowance */}
                <div className="border-t border-border pt-3 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase">Eligibility for Shift Allowance</p>
                  <p className="text-xs text-muted-foreground">Provide shift allowance only when an employee clocks in at least the minimum hours below</p>
                  <div className="flex items-center gap-2 max-w-xs">
                    <Input type="number" step="0.5" placeholder="00:00 hours" className="w-[120px]" />
                    <span className="text-sm text-muted-foreground">hours</span>
                  </div>
                </div>

                <Button onClick={saveMappingConfig} disabled={saving} className="gap-1.5">
                  <Save className="w-4 h-4" />{saving ? 'Saving...' : 'Save Permissions'}
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ══════ MANAGE SHIFTS TAB ══════ */}
        <TabsContent value="shifts" className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">{shifts.filter(s => s.active).length} active shift(s)</p>
            <Button onClick={() => openShiftDialog()} className="gap-2"><Plus className="w-4 h-4" />Add Shift</Button>
          </div>

          <div className="grid gap-4">
            {shifts.filter(s => s.active).map(s => (
              <Card key={s.id} className="border-border">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-10 rounded-full" style={{ backgroundColor: s.color || '#3b82f6' }} />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-foreground">{s.name}</p>
                          {s.is_default && <Badge variant="default" className="text-[10px]">Default</Badge>}
                          {s.is_night_shift && <Badge variant="outline" className="text-[10px]">Night</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground mt-0.5">
                          {s.start_time} – {s.end_time}
                          {(s.margin_before_minutes > 0 || s.margin_after_minutes > 0) && (
                            <span className="ml-2 text-xs">· Margin: -{s.margin_before_minutes}m / +{s.margin_after_minutes}m</span>
                          )}
                        </p>
                        {s.description && <p className="text-xs text-muted-foreground mt-0.5">{s.description}</p>}
                        <div className="flex gap-2 mt-1.5 flex-wrap">
                          <Badge variant="outline" className="text-[9px]">Core: {s.core_start_time} – {s.core_end_time}</Badge>
                          <Badge variant="outline" className="text-[9px]">Weekend: {s.weekend_source}</Badge>
                          {s.provide_allowance && <Badge variant="outline" className="text-[9px]">Allowance: ≥{s.allowance_min_hours}h</Badge>}
                        </div>
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="w-4 h-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openShiftDialog(s)}><Pencil className="w-3.5 h-3.5 mr-2" />Edit</DropdownMenuItem>
                        {!s.is_default && (
                          <DropdownMenuItem className="text-destructive" onClick={() => setDeleteConfirm({ type: 'shift', id: s.id, name: s.name })}>
                            <Trash2 className="w-3.5 h-3.5 mr-2" />Deactivate
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* ══════ AUTO SHIFT ASSIGNMENT TAB ══════ */}
        <TabsContent value="auto" className="space-y-4">
          {autoConfig && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Zap className="w-4 h-4" />Auto Shift Assignment</CardTitle>
                <CardDescription>Automatically assign shifts to employees in real time based on their check-in time. Only affects current date entries.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div>
                    <p className="font-medium text-sm">Enable Auto Shift Assignment</p>
                    <p className="text-xs text-muted-foreground">System assigns shifts automatically from attendance logs</p>
                  </div>
                  <Switch checked={autoConfig.enabled} onCheckedChange={v => setAutoConfig({ ...autoConfig, enabled: v })} />
                </div>

                {autoConfig.enabled && (
                  <>
                    <div className="space-y-1.5">
                      <Label>Auto-assign shift preference</Label>
                      <Select value={autoConfig.assignment_strategy} onValueChange={v => setAutoConfig({ ...autoConfig, assignment_strategy: v })}>
                        <SelectTrigger className="max-w-md"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="closest">Closest shift (based on time)</SelectItem>
                          <SelectItem value="first_eligible">First eligible shift after check-in</SelectItem>
                          <SelectItem value="strict_window">Strict time window matching</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground mt-1">
                        Example: If shifts are 9AM–6PM and 2PM–10PM, and employee checks in at 12PM, system assigns the Noon shift (closest).
                      </p>
                    </div>

                    <div className="border-t border-border pt-3 space-y-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase">Employee Notifications</p>
                      <div className="flex gap-4">
                        <div className="flex items-center gap-2">
                          <Switch checked={autoConfig.notify_email} onCheckedChange={v => setAutoConfig({ ...autoConfig, notify_email: v })} />
                          <Label className="text-sm">Email</Label>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch checked={autoConfig.notify_feed} onCheckedChange={v => setAutoConfig({ ...autoConfig, notify_feed: v })} />
                          <Label className="text-sm">Feed Notification</Label>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-border pt-3 space-y-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase">Applicability</p>
                      <Select value={autoConfig.applicable_to} onValueChange={v => setAutoConfig({ ...autoConfig, applicable_to: v })}>
                        <SelectTrigger className="max-w-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Users</SelectItem>
                          <SelectItem value="specific">Specific Users</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="text-sm">Require approval for auto-assigned shifts</Label>
                      <Switch checked={autoConfig.require_approval} onCheckedChange={v => setAutoConfig({ ...autoConfig, require_approval: v })} />
                    </div>
                  </>
                )}

                <Button onClick={saveAutoConfig} disabled={saving} className="gap-1.5">
                  <Save className="w-4 h-4" />{saving ? 'Saving...' : 'Save Configuration'}
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ══════ SHIFT PATTERNS TAB ══════ */}
        <TabsContent value="patterns" className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm text-muted-foreground">Define weekly, monthly, or custom shift patterns for automatic scheduling.</p>
            </div>
            <Button onClick={() => openPatternDialog()} className="gap-2"><Plus className="w-4 h-4" />Add Pattern</Button>
          </div>

          {patterns.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-8 text-center">
                <RotateCcw className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm font-medium text-foreground">No shift patterns yet</p>
                <p className="text-xs text-muted-foreground mt-1">Define shift patterns for automatic scheduling and rotation management.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="rounded-lg border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pattern Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Cycle</TableHead>
                    <TableHead>Days Defined</TableHead>
                    <TableHead>Rest Days</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[80px]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {patterns.map(p => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <p className="font-medium text-sm">{p.name}</p>
                        {p.description && <p className="text-xs text-muted-foreground">{p.description}</p>}
                      </TableCell>
                      <TableCell><Badge variant="outline" className="text-[10px]">{p.pattern_type}</Badge></TableCell>
                      <TableCell className="text-sm">{p.cycle_days} days</TableCell>
                      <TableCell className="text-sm">{Array.isArray(p.pattern_definition) ? p.pattern_definition.length : 0}</TableCell>
                      <TableCell className="text-sm">{p.mandatory_rest_days}</TableCell>
                      <TableCell><Badge variant={p.is_active ? 'default' : 'secondary'} className="text-[10px]">{p.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="w-4 h-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openPatternDialog(p)}><Pencil className="w-3.5 h-3.5 mr-2" />Edit</DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive" onClick={() => setDeleteConfirm({ type: 'pattern', id: p.id, name: p.name })}>
                              <Trash2 className="w-3.5 h-3.5 mr-2" />Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* ══════ SHIFT DIALOG ══════ */}
      <Dialog open={shiftDialogOpen} onOpenChange={setShiftDialogOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingShift ? 'Edit Shift' : 'Add Shift'}</DialogTitle>
            <DialogDescription>Configure shift timing, margins, core hours, and allowance rules.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            {/* Identity */}
            <div className="grid grid-cols-[1fr_80px] gap-3">
              <div className="space-y-1.5">
                <Label>Shift Name *</Label>
                <Input value={shiftForm.name} onChange={e => setShiftForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g., Morning Shift" />
              </div>
              <div className="space-y-1.5">
                <Label>Color</Label>
                <Input type="color" value={shiftForm.color} onChange={e => setShiftForm(f => ({ ...f, color: e.target.value }))} className="h-9 p-1" />
              </div>
            </div>

            {/* Timing */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>From *</Label>
                <Input type="time" value={shiftForm.start_time} onChange={e => setShiftForm(f => ({ ...f, start_time: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>To *</Label>
                <Input type="time" value={shiftForm.end_time} onChange={e => setShiftForm(f => ({ ...f, end_time: e.target.value }))} />
              </div>
            </div>

            {/* Shift Margin */}
            <div className="border border-border rounded-lg p-3 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase">Shift Margin</p>
              <p className="text-xs text-muted-foreground">Define boundaries within which payable hours will be calculated</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Before Start (minutes)</Label>
                  <Input type="number" value={shiftForm.margin_before_minutes} onChange={e => setShiftForm(f => ({ ...f, margin_before_minutes: parseInt(e.target.value) || 0 }))} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">After End (minutes)</Label>
                  <Input type="number" value={shiftForm.margin_after_minutes} onChange={e => setShiftForm(f => ({ ...f, margin_after_minutes: parseInt(e.target.value) || 0 }))} />
                </div>
              </div>
            </div>

            {/* Core Working Hours */}
            <div className="border border-border rounded-lg p-3 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase">Core Working Hours</p>
              <p className="text-xs text-muted-foreground">Time frames during which employees must be present</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Core Start</Label>
                  <Input type="time" value={shiftForm.core_start_time} onChange={e => setShiftForm(f => ({ ...f, core_start_time: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Core End</Label>
                  <Input type="time" value={shiftForm.core_end_time} onChange={e => setShiftForm(f => ({ ...f, core_end_time: e.target.value }))} />
                </div>
              </div>
            </div>

            {/* Weekend Source */}
            <div className="space-y-1.5">
              <Label>Weekends are based on</Label>
              <Select value={shiftForm.weekend_source} onValueChange={v => setShiftForm(f => ({ ...f, weekend_source: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="location">Location</SelectItem>
                  <SelectItem value="shift">Shift (overrides location weekends)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {shiftForm.weekend_source === 'shift' && (
              <div className="space-y-1.5">
                <Label className="text-xs">Shift-based Weekends</Label>
                <div className="flex gap-2 flex-wrap">
                  {DAYS.map((d, i) => (
                    <button key={d} onClick={() => {
                      setShiftForm(f => ({
                        ...f,
                        shift_weekends: f.shift_weekends.includes(i)
                          ? f.shift_weekends.filter((x: number) => x !== i)
                          : [...f.shift_weekends, i],
                      }));
                    }} className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${shiftForm.shift_weekends.includes(i) ? 'bg-primary text-primary-foreground border-primary' : 'bg-muted text-muted-foreground border-border'}`}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Night Shift */}
            <div className="flex items-center justify-between">
              <Label>Night Shift / Late Night Tracking</Label>
              <Switch checked={shiftForm.is_night_shift} onCheckedChange={v => setShiftForm(f => ({ ...f, is_night_shift: v }))} />
            </div>
            {shiftForm.is_night_shift && (
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Late Night Start</Label>
                  <Input type="time" value={shiftForm.late_night_start} onChange={e => setShiftForm(f => ({ ...f, late_night_start: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Late Night End</Label>
                  <Input type="time" value={shiftForm.late_night_end} onChange={e => setShiftForm(f => ({ ...f, late_night_end: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Pay Multiplier</Label>
                  <Input type="number" step="0.1" value={shiftForm.late_night_multiplier} onChange={e => setShiftForm(f => ({ ...f, late_night_multiplier: parseFloat(e.target.value) }))} />
                </div>
              </div>
            )}

            {/* Allowance */}
            <div className="flex items-center justify-between">
              <Label>Provide Shift Allowance</Label>
              <Switch checked={shiftForm.provide_allowance} onCheckedChange={v => setShiftForm(f => ({ ...f, provide_allowance: v }))} />
            </div>
            {shiftForm.provide_allowance && (
              <div className="space-y-1.5">
                <Label className="text-xs">Minimum clock-in hours for allowance</Label>
                <Input type="number" step="0.5" value={shiftForm.allowance_min_hours} onChange={e => setShiftForm(f => ({ ...f, allowance_min_hours: parseFloat(e.target.value) || 0 }))} className="max-w-[200px]" />
              </div>
            )}

            {/* Description */}
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={shiftForm.description} onChange={e => setShiftForm(f => ({ ...f, description: e.target.value }))} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShiftDialogOpen(false)}>Cancel</Button>
            <Button onClick={saveShift} disabled={saving}>{saving ? 'Saving...' : editingShift ? 'Update' : 'Create Shift'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ══════ PATTERN DIALOG ══════ */}
      <Dialog open={patternDialogOpen} onOpenChange={setPatternDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPattern ? 'Edit Shift Pattern' : 'Create Shift Pattern'}</DialogTitle>
            <DialogDescription>Define a repeating shift schedule for automatic workforce planning.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Pattern Name *</Label>
                <Input value={patternForm.name} onChange={e => setPatternForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g., Weekly Rotation A" />
              </div>
              <div className="space-y-1.5">
                <Label>Pattern Type</Label>
                <Select value={patternForm.pattern_type} onValueChange={v => setPatternForm(f => ({ ...f, pattern_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="biweekly">Bi-weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Cycle Days</Label>
                <Input type="number" value={patternForm.cycle_days} onChange={e => setPatternForm(f => ({ ...f, cycle_days: parseInt(e.target.value) || 7 }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Max Consecutive Days</Label>
                <Input type="number" value={patternForm.max_consecutive_days ?? ''} onChange={e => setPatternForm(f => ({ ...f, max_consecutive_days: e.target.value ? parseInt(e.target.value) : null }))} placeholder="No limit" />
              </div>
              <div className="space-y-1.5">
                <Label>Mandatory Rest Days</Label>
                <Input type="number" value={patternForm.mandatory_rest_days} onChange={e => setPatternForm(f => ({ ...f, mandatory_rest_days: parseInt(e.target.value) || 1 }))} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={patternForm.description} onChange={e => setPatternForm(f => ({ ...f, description: e.target.value }))} rows={2} />
            </div>

            {/* Pattern Definition */}
            <div className="border border-border rounded-lg p-3 space-y-3">
              <div className="flex justify-between items-center">
                <p className="text-xs font-semibold text-muted-foreground uppercase">Pattern Schedule</p>
                <Button variant="outline" size="sm" onClick={addPatternDay} className="gap-1.5 text-xs"><Plus className="w-3 h-3" />Add Day</Button>
              </div>
              {patternForm.pattern_definition.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">No days defined. Add days to build the rotation pattern.</p>
              ) : (
                <div className="space-y-2">
                  {patternForm.pattern_definition.map((day: any, idx: number) => (
                    <div key={idx} className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] w-[60px] justify-center">Day {idx + 1}</Badge>
                      <Select value={day.type} onValueChange={v => updatePatternDay(idx, 'type', v)}>
                        <SelectTrigger className="w-[100px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="work">Work</SelectItem>
                          <SelectItem value="off">Off</SelectItem>
                        </SelectContent>
                      </Select>
                      {day.type === 'work' && (
                        <Select value={day.shift_id || ''} onValueChange={v => updatePatternDay(idx, 'shift_id', v)}>
                          <SelectTrigger className="flex-1"><SelectValue placeholder="Select shift" /></SelectTrigger>
                          <SelectContent>
                            {shifts.filter(s => s.active).map(s => (
                              <SelectItem key={s.id} value={s.id}>
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                                  {s.name}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => removePatternDay(idx)}>
                        <Trash2 className="w-3 h-3 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPatternDialogOpen(false)}>Cancel</Button>
            <Button onClick={savePattern} disabled={saving}>{saving ? 'Saving...' : editingPattern ? 'Update' : 'Create Pattern'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ══════ DELETE CONFIRM ══════ */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate {deleteConfirm?.type === 'shift' ? 'Shift' : 'Pattern'}?</AlertDialogTitle>
            <AlertDialogDescription>"{deleteConfirm?.name}" will be deactivated. This action is audit-logged.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={deleteShift} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Deactivate</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
