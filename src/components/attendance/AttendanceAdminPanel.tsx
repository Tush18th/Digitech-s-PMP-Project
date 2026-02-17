import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Pencil, Search, History } from 'lucide-react';
import { toast } from 'sonner';

interface AttendanceRow {
  id: string;
  user_id: string;
  date: string;
  check_in: string;
  check_out: string | null;
  total_hours: number | null;
  is_late: boolean;
  is_early_checkout: boolean;
  profiles?: { full_name: string; email: string } | null;
}

interface AuditEntry {
  id: string;
  attendance_id: string;
  edited_by: string;
  original_check_in: string | null;
  original_check_out: string | null;
  original_total_hours: number | null;
  new_check_in: string | null;
  new_check_out: string | null;
  new_total_hours: number | null;
  reason: string;
  created_at: string;
}

export default function AttendanceAdminPanel() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole('admin');
  const [records, setRecords] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [userFilter, setUserFilter] = useState('all');
  const [dateSearch, setDateSearch] = useState('');
  const [users, setUsers] = useState<{ user_id: string; full_name: string }[]>([]);

  // Edit state
  const [editOpen, setEditOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<AttendanceRow | null>(null);
  const [editCheckIn, setEditCheckIn] = useState('');
  const [editCheckOut, setEditCheckOut] = useState('');
  const [editReason, setEditReason] = useState('');
  const [saving, setSaving] = useState(false);

  // Audit log state
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    const fetchData = async () => {
      const [attendanceRes, profilesRes] = await Promise.all([
        supabase.from('attendance').select('*, profiles:user_id(full_name, email)').order('date', { ascending: false }).limit(100),
        supabase.from('profiles').select('user_id, full_name'),
      ]);
      setRecords((attendanceRes.data as unknown as AttendanceRow[]) || []);
      setUsers(profilesRes.data || []);
      setLoading(false);
    };
    fetchData();
  }, [isAdmin]);

  const filtered = records.filter(r => {
    const matchUser = userFilter === 'all' || r.user_id === userFilter;
    const matchDate = !dateSearch || r.date.includes(dateSearch);
    return matchUser && matchDate;
  });

  const openEdit = (record: AttendanceRow) => {
    setEditRecord(record);
    setEditCheckIn(record.check_in.slice(0, 16));
    setEditCheckOut(record.check_out?.slice(0, 16) || '');
    setEditReason('');
    setEditOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editRecord || !editReason.trim()) {
      toast.error('Correction reason is mandatory');
      return;
    }
    setSaving(true);

    const newCheckIn = editCheckIn ? new Date(editCheckIn).toISOString() : editRecord.check_in;
    const newCheckOut = editCheckOut ? new Date(editCheckOut).toISOString() : null;
    const newTotalHours = newCheckOut
      ? Number(((new Date(newCheckOut).getTime() - new Date(newCheckIn).getTime()) / 3600000).toFixed(2))
      : null;

    // Insert audit log first
    await supabase.from('attendance_audit_log').insert({
      attendance_id: editRecord.id,
      edited_by: user!.id,
      original_check_in: editRecord.check_in,
      original_check_out: editRecord.check_out,
      original_total_hours: editRecord.total_hours,
      new_check_in: newCheckIn,
      new_check_out: newCheckOut,
      new_total_hours: newTotalHours,
      reason: editReason.trim(),
    });

    // Update attendance record
    const { error } = await supabase.from('attendance').update({
      check_in: newCheckIn,
      check_out: newCheckOut,
      total_hours: newTotalHours,
    }).eq('id', editRecord.id);

    if (error) {
      toast.error('Failed to update: ' + error.message);
    } else {
      toast.success('Attendance record updated');
      setRecords(prev => prev.map(r =>
        r.id === editRecord.id
          ? { ...r, check_in: newCheckIn, check_out: newCheckOut, total_hours: newTotalHours }
          : r
      ));
    }

    setSaving(false);
    setEditOpen(false);
  };

  const viewAuditLog = async (attendanceId: string) => {
    setAuditLoading(true);
    setAuditOpen(true);
    const { data } = await supabase.from('attendance_audit_log')
      .select('*')
      .eq('attendance_id', attendanceId)
      .order('created_at', { ascending: false });
    setAuditLogs((data as unknown as AuditEntry[]) || []);
    setAuditLoading(false);
  };

  const getUserName = (userId: string) => {
    const u = users.find(u => u.user_id === userId);
    return u?.full_name || 'Unknown';
  };

  const formatTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (!isAdmin) return <div className="p-6 text-muted-foreground">Admin access required.</div>;
  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-heading font-semibold text-foreground">All Attendance Records (Admin)</h2>
      </div>

      <div className="flex flex-wrap gap-3">
        <Select value={userFilter} onValueChange={setUserFilter}>
          <SelectTrigger className="w-[200px]"><SelectValue placeholder="Filter by user" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Users</SelectItem>
            {users.map(u => <SelectItem key={u.user_id} value={u.user_id}>{u.full_name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input type="date" value={dateSearch} onChange={e => setDateSearch(e.target.value)} className="w-[180px]" placeholder="Filter by date" />
      </div>

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="grid grid-cols-[1fr_100px_100px_100px_80px_60px_60px] gap-2 px-4 py-2.5 bg-muted/30 border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          <span>User</span>
          <span>Date</span>
          <span>Check In</span>
          <span>Check Out</span>
          <span>Hours</span>
          <span>Edit</span>
          <span>Audit</span>
        </div>
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">No records found</div>
        ) : (
          <div className="divide-y divide-border max-h-[500px] overflow-y-auto">
            {filtered.map(r => (
              <div key={r.id} className="grid grid-cols-[1fr_100px_100px_100px_80px_60px_60px] gap-2 px-4 py-2.5 items-center text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="truncate text-foreground font-medium">{(r.profiles as any)?.full_name || getUserName(r.user_id)}</span>
                  {r.is_late && <Badge variant="outline" className="text-[9px] bg-warning/10 text-warning border-warning/20 shrink-0">Late</Badge>}
                </div>
                <span className="text-muted-foreground text-xs">{r.date}</span>
                <span className="text-xs">{formatTime(r.check_in)}</span>
                <span className="text-xs">{r.check_out ? formatTime(r.check_out) : '—'}</span>
                <span className="text-xs font-medium">{r.total_hours ? `${r.total_hours}h` : '—'}</span>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(r)}>
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => viewAuditLog(r.id)}>
                  <History className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Attendance Record</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <p className="text-sm text-muted-foreground">
              Editing record for <strong>{editRecord && getUserName(editRecord.user_id)}</strong> on {editRecord?.date}
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Check In</Label>
                <Input type="datetime-local" value={editCheckIn} onChange={e => setEditCheckIn(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Check Out</Label>
                <Input type="datetime-local" value={editCheckOut} onChange={e => setEditCheckOut(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Correction Reason *</Label>
              <Textarea value={editReason} onChange={e => setEditReason(e.target.value)} placeholder="Mandatory reason for this edit..." rows={3} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveEdit} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Audit Log Dialog */}
      <Dialog open={auditOpen} onOpenChange={setAuditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Attendance Edit History</DialogTitle></DialogHeader>
          {auditLoading ? (
            <div className="p-4 text-center"><Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" /></div>
          ) : auditLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground p-4">No edits recorded for this entry.</p>
          ) : (
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {auditLogs.map(log => (
                <div key={log.id} className="rounded-md border border-border p-3 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="font-medium text-foreground">Edited by: {getUserName(log.edited_by)}</span>
                    <span className="text-muted-foreground">{new Date(log.created_at).toLocaleString()}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                    <span>Original In: {log.original_check_in ? formatTime(log.original_check_in) : '—'}</span>
                    <span>New In: {log.new_check_in ? formatTime(log.new_check_in) : '—'}</span>
                    <span>Original Out: {log.original_check_out ? formatTime(log.original_check_out) : '—'}</span>
                    <span>New Out: {log.new_check_out ? formatTime(log.new_check_out) : '—'}</span>
                  </div>
                  <p className="text-foreground"><strong>Reason:</strong> {log.reason}</p>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
