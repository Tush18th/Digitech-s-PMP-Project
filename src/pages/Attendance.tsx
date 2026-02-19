import { useState, useEffect, useCallback } from 'react';
import {
  CalendarCheck, Clock, LogIn, LogOut as LogOutIcon, AlertTriangle, Loader2,
  Coffee, Timer, Settings, Users, BarChart3, ChevronRight,
} from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAttendance } from '@/hooks/useAttendance';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import AttendanceAdminPanel from '@/components/attendance/AttendanceAdminPanel';
import { Link } from 'react-router-dom';

interface AttendanceRecord {
  id: string;
  date: string;
  status: string;
  calculated_hours: number;
  paid_hours: number;
  overtime_hours: number;
  late_flag: boolean;
  early_exit_flag: boolean;
  late_minutes: number;
  early_minutes: number;
  correction_status: string;
  correction_reason: string | null;
  auto_generated: boolean;
  is_locked: boolean;
}

interface BreakType {
  id: string;
  name: string;
  category: string;
  max_duration_minutes: number;
  is_paid: boolean;
}

function AttendanceMyView({
  records, loading, totalHours, lateCount, earlyCount, overtimeHours,
  formatTime, openCorrection,
}: {
  records: AttendanceRecord[]; loading: boolean; totalHours: number;
  lateCount: number; earlyCount: number; overtimeHours: number;
  formatTime: (iso: string) => string; openCorrection: (id: string) => void;
}) {
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <div className="p-4 rounded-lg border border-border bg-card">
          <CalendarCheck className="w-5 h-5 text-primary mb-2" />
          <p className="text-2xl font-heading font-bold text-foreground">{records.length}</p>
          <p className="text-xs text-muted-foreground">Days Logged</p>
        </div>
        <div className="p-4 rounded-lg border border-border bg-card">
          <Clock className="w-5 h-5 text-success mb-2" />
          <p className="text-2xl font-heading font-bold text-foreground">{totalHours.toFixed(1)}h</p>
          <p className="text-xs text-muted-foreground">Total Hours</p>
        </div>
        <div className="p-4 rounded-lg border border-border bg-card">
          <Timer className="w-5 h-5 text-accent mb-2" />
          <p className="text-2xl font-heading font-bold text-foreground">{overtimeHours.toFixed(1)}h</p>
          <p className="text-xs text-muted-foreground">Overtime</p>
        </div>
        <div className="p-4 rounded-lg border border-border bg-card">
          <AlertTriangle className="w-5 h-5 text-warning mb-2" />
          <p className="text-2xl font-heading font-bold text-foreground">{lateCount}</p>
          <p className="text-xs text-muted-foreground">Late Check-ins</p>
        </div>
        <div className="p-4 rounded-lg border border-border bg-card">
          <AlertTriangle className="w-5 h-5 text-destructive mb-2" />
          <p className="text-2xl font-heading font-bold text-foreground">{earlyCount}</p>
          <p className="text-xs text-muted-foreground">Early Check-outs</p>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card">
        <div className="p-4 border-b border-border">
          <h2 className="font-heading font-semibold text-foreground">Recent Records</h2>
        </div>
        {loading ? (
          <div className="p-8 text-center"><Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" /></div>
        ) : records.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">No attendance records yet</div>
        ) : (
          <div className="divide-y divide-border">
            {records.map(record => (
              <div key={record.id} className="flex items-center justify-between p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-foreground">
                      {new Date(record.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                    </p>
                    <Badge variant="outline" className={`text-[10px] ${record.status === 'present' ? 'bg-success/10 text-success border-success/20' :
                      record.status === 'half_day' ? 'bg-warning/10 text-warning border-warning/20' :
                        record.status === 'absent' ? 'bg-destructive/10 text-destructive border-destructive/20' :
                          'bg-primary/10 text-primary border-primary/20'
                      }`}>
                      {record.status.replace('_', ' ')}
                    </Badge>
                    {record.late_flag && <Badge variant="outline" className="text-[10px] bg-warning/10 text-warning border-warning/20">Late ({record.late_minutes}m)</Badge>}
                    {record.early_exit_flag && <Badge variant="outline" className="text-[10px] bg-destructive/10 text-destructive border-destructive/20">Early ({record.early_minutes}m)</Badge>}
                    {record.auto_generated && <Badge variant="outline" className="text-[10px] bg-muted text-muted-foreground">Auto</Badge>}
                    {record.is_locked && <Badge variant="outline" className="text-[10px] bg-muted text-muted-foreground">🔒</Badge>}
                    {record.correction_status !== 'none' && (
                      <Badge variant="outline" className={`text-[10px] ${record.correction_status === 'pending' ? 'bg-warning/10 text-warning' :
                        record.correction_status === 'approved' ? 'bg-success/10 text-success' :
                          'bg-destructive/10 text-destructive'
                        }`}>Correction: {record.correction_status}</Badge>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-sm font-medium text-foreground">{record.calculated_hours ? `${record.calculated_hours}h` : '—'}</p>
                    {record.overtime_hours > 0 && (
                      <p className="text-[11px] text-accent">+{record.overtime_hours}h OT</p>
                    )}
                  </div>
                  {!record.is_locked && record.correction_status === 'none' && (record.late_flag || record.early_exit_flag) && (
                    <Button variant="ghost" size="sm" className="text-xs" onClick={() => openCorrection(record.id)}>
                      Request Correction
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export default function Attendance() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole('admin');
  const { isCheckedIn, checkIn, checkOut, activeBreak, startBreak, endBreak, policy } = useAttendance();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [breakTypes, setBreakTypes] = useState<BreakType[]>([]);
  const [loading, setLoading] = useState(true);
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [correctionRecordId, setCorrectionRecordId] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [breakDialogOpen, setBreakDialogOpen] = useState(false);
  const [selectedBreakType, setSelectedBreakType] = useState('');

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));

    const mockRecords: AttendanceRecord[] = Array.from({ length: 10 }).map((_, i) => ({
      id: `att-${i}`,
      date: new Date(Date.now() - i * 86400000).toISOString(),
      status: i === 0 ? 'present' : i === 5 ? 'absent' : 'present',
      calculated_hours: i === 5 ? 0 : 8.5,
      paid_hours: i === 5 ? 0 : 8.5,
      overtime_hours: i === 2 ? 1.5 : 0,
      late_flag: i === 3,
      early_exit_flag: i === 1,
      late_minutes: i === 3 ? 15 : 0,
      early_minutes: i === 1 ? 30 : 0,
      correction_status: i === 4 ? 'pending' : 'none',
      correction_reason: i === 4 ? 'Forgot to check out' : null,
      auto_generated: false,
      is_locked: i > 7,
    }));

    const mockBreakTypes: BreakType[] = [
      { id: '1', name: 'Lunch Break', category: 'lunch', max_duration_minutes: 60, is_paid: false },
      { id: '2', name: 'Tea Break', category: 'tea', max_duration_minutes: 15, is_paid: true },
      { id: '3', name: 'Personal', category: 'personal', max_duration_minutes: 30, is_paid: false },
    ];

    setRecords(mockRecords);
    setBreakTypes(mockBreakTypes);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData, isCheckedIn]);

  const totalHours = records.reduce((sum, r) => sum + (r.calculated_hours || 0), 0);
  const overtimeHours = records.reduce((sum, r) => sum + (r.overtime_hours || 0), 0);
  const lateCount = records.filter(r => r.late_flag).length;
  const earlyCount = records.filter(r => r.early_exit_flag).length;
  const formatTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const handleCheckIn = async () => { await checkIn(); };
  const handleCheckOut = async () => { await checkOut(); };

  const handleStartBreak = async () => {
    if (!selectedBreakType) { toast.error('Select a break type'); return; }
    await startBreak(selectedBreakType);
    setBreakDialogOpen(false);
    setSelectedBreakType('');
  };

  const requestCorrection = async () => {
    if (!correctionReason.trim()) { toast.error('Please provide a reason'); return; }

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 600));

    setRecords(prev => prev.map(r => r.id === correctionRecordId ? { ...r, correction_status: 'pending', correction_reason: correctionReason } : r));
    setCorrectionOpen(false);
    setCorrectionReason('');
    toast.success('Correction request submitted');
  };

  const openCorrection = (id: string) => { setCorrectionRecordId(id); setCorrectionReason(''); setCorrectionOpen(true); };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Attendance</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Policy-driven attendance tracking
            {policy && <span className="text-muted-foreground"> · {policy.name} ({policy.calculation_method === 'first_last' ? 'First→Last' : 'Session'})</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isCheckedIn && !activeBreak && (
            <Button variant="outline" size="sm" onClick={() => setBreakDialogOpen(true)} className="gap-1.5">
              <Coffee className="w-4 h-4" />
              Start Break
            </Button>
          )}
          {activeBreak && (
            <Button variant="outline" size="sm" onClick={endBreak} className="gap-1.5 border-warning text-warning">
              <Coffee className="w-4 h-4" />
              End Break
            </Button>
          )}
          <Button onClick={isCheckedIn ? handleCheckOut : handleCheckIn} className="gap-1.5">
            {isCheckedIn ? <LogOutIcon className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
            {isCheckedIn ? 'Check Out' : 'Check In'}
          </Button>
          {isAdmin && (
            <Link to="/attendance/settings">
              <Button variant="ghost" size="icon"><Settings className="w-4 h-4" /></Button>
            </Link>
          )}
        </div>
      </div>

      {isAdmin ? (
        <Tabs defaultValue="my">
          <TabsList className="mb-4">
            <TabsTrigger value="my">My Attendance</TabsTrigger>
            <TabsTrigger value="admin">All Records (Admin)</TabsTrigger>
          </TabsList>
          <TabsContent value="my">
            <AttendanceMyView records={records} loading={loading} totalHours={totalHours} lateCount={lateCount} earlyCount={earlyCount} overtimeHours={overtimeHours} formatTime={formatTime} openCorrection={openCorrection} />
          </TabsContent>
          <TabsContent value="admin">
            <AttendanceAdminPanel />
          </TabsContent>
        </Tabs>
      ) : (
        <AttendanceMyView records={records} loading={loading} totalHours={totalHours} lateCount={lateCount} earlyCount={earlyCount} overtimeHours={overtimeHours} formatTime={formatTime} openCorrection={openCorrection} />
      )}

      {/* Correction Dialog */}
      <Dialog open={correctionOpen} onOpenChange={setCorrectionOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Request Attendance Correction</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Reason *</Label>
              <Textarea value={correctionReason} onChange={e => setCorrectionReason(e.target.value)} placeholder="Explain why a correction is needed..." rows={3} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCorrectionOpen(false)}>Cancel</Button>
              <Button onClick={requestCorrection}>Submit Request</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Break Dialog */}
      <Dialog open={breakDialogOpen} onOpenChange={setBreakDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Start a Break</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Break Type</Label>
              <Select value={selectedBreakType} onValueChange={setSelectedBreakType}>
                <SelectTrigger><SelectValue placeholder="Select break type" /></SelectTrigger>
                <SelectContent>
                  {breakTypes.map(bt => (
                    <SelectItem key={bt.id} value={bt.id}>
                      {bt.name} ({bt.max_duration_minutes}m, {bt.is_paid ? 'Paid' : 'Unpaid'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setBreakDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleStartBreak}>Start Break</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
