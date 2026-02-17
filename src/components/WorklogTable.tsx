import { useState, useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Clock, Filter, ChevronDown, ChevronUp } from 'lucide-react';

export interface WorklogEntry {
  id: string;
  start_time: string;
  end_time: string | null;
  duration_minutes: number;
  stop_reason: string | null;
  stop_comment: string | null;
  notes: string | null;
  approval_status: string;
  user_id: string;
  is_manual: boolean;
  is_billable: boolean;
  user_name: string;
}

interface WorklogTableProps {
  worklogs: WorklogEntry[];
  members: { user_id: string; full_name: string }[];
  hourlyRate?: number;
  onRequestCorrection?: (logId: string) => void;
  onApprove?: (logId: string) => void;
  onReject?: (logId: string) => void;
  canApprove?: boolean;
}

const approvalColors: Record<string, string> = {
  pending: 'bg-warning/10 text-warning',
  approved: 'bg-success/10 text-success',
  rejected: 'bg-destructive/10 text-destructive',
};

const stopReasonLabels: Record<string, string> = {
  break: 'Break',
  meeting: 'Meeting',
  blocked: 'Blocked',
  switched_task: 'Switched Task',
  end_of_day: 'End of Day',
  personal: 'Personal',
  other: 'Other',
};

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function WorklogTable({
  worklogs, members, hourlyRate, onRequestCorrection, onApprove, onReject, canApprove,
}: WorklogTableProps) {
  const [filterUser, setFilterUser] = useState('all');
  const [filterApproval, setFilterApproval] = useState('all');
  const [filterBillable, setFilterBillable] = useState('all');
  const [filterReason, setFilterReason] = useState('all');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let result = worklogs;
    if (filterUser !== 'all') result = result.filter(w => w.user_id === filterUser);
    if (filterApproval !== 'all') result = result.filter(w => w.approval_status === filterApproval);
    if (filterBillable !== 'all') result = result.filter(w => filterBillable === 'billable' ? w.is_billable : !w.is_billable);
    if (filterReason !== 'all') result = result.filter(w => w.stop_reason === filterReason);
    if (filterDateFrom) result = result.filter(w => w.start_time >= filterDateFrom);
    if (filterDateTo) result = result.filter(w => w.start_time <= filterDateTo + 'T23:59:59Z');
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(w =>
        w.user_name.toLowerCase().includes(q) ||
        (w.stop_comment || '').toLowerCase().includes(q) ||
        (w.notes || '').toLowerCase().includes(q) ||
        (w.stop_reason && stopReasonLabels[w.stop_reason]?.toLowerCase().includes(q))
      );
    }
    return result;
  }, [worklogs, filterUser, filterApproval, filterBillable, filterReason, filterDateFrom, filterDateTo, searchQuery]);

  const totalMinutes = filtered.reduce((sum, w) => sum + (w.duration_minutes || 0), 0);
  const billableMinutes = filtered.filter(w => w.is_billable && w.approval_status === 'approved').reduce((sum, w) => sum + (w.duration_minutes || 0), 0);
  const costEstimate = hourlyRate ? (billableMinutes / 60) * hourlyRate : null;

  return (
    <div className="space-y-3">
      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Filter className="w-3 h-3" />
        </div>
        <Select value={filterUser} onValueChange={setFilterUser}>
          <SelectTrigger className="w-[130px] h-7 text-[11px]"><SelectValue placeholder="User" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All users</SelectItem>
            {members.map(m => <SelectItem key={m.user_id} value={m.user_id}>{m.full_name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterApproval} onValueChange={setFilterApproval}>
          <SelectTrigger className="w-[110px] h-7 text-[11px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterBillable} onValueChange={setFilterBillable}>
          <SelectTrigger className="w-[110px] h-7 text-[11px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="billable">Billable</SelectItem>
            <SelectItem value="non_billable">Non-billable</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterReason} onValueChange={setFilterReason}>
          <SelectTrigger className="w-[120px] h-7 text-[11px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All reasons</SelectItem>
            {Object.entries(stopReasonLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input type="date" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} className="w-[120px] h-7 text-[11px]" />
        <Input type="date" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} className="w-[120px] h-7 text-[11px]" />
        <Input
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search..."
          className="w-[140px] h-7 text-[11px]"
        />
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="text-[11px] w-[80px]">Date</TableHead>
              <TableHead className="text-[11px]">User</TableHead>
              <TableHead className="text-[11px] w-[70px]">Start</TableHead>
              <TableHead className="text-[11px] w-[70px]">End</TableHead>
              <TableHead className="text-[11px] w-[70px]">Duration</TableHead>
              <TableHead className="text-[11px]">Stop Reason</TableHead>
              <TableHead className="text-[11px]">Comment</TableHead>
              <TableHead className="text-[11px] w-[60px]">Billable</TableHead>
              <TableHead className="text-[11px] w-[80px]">Status</TableHead>
              <TableHead className="text-[11px] w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center text-sm text-muted-foreground py-8">
                  No worklogs found
                </TableCell>
              </TableRow>
            ) : filtered.map(w => (
              <TableRow key={w.id} className="hover:bg-muted/20">
                <TableCell className="text-[11px] text-muted-foreground">{formatDate(w.start_time)}</TableCell>
                <TableCell className="text-[11px] font-medium">{w.user_name}</TableCell>
                <TableCell className="text-[11px] font-mono">{formatTime(w.start_time)}</TableCell>
                <TableCell className="text-[11px] font-mono">{w.end_time ? formatTime(w.end_time) : '—'}</TableCell>
                <TableCell className="text-[11px] font-medium">{formatDuration(w.duration_minutes)}</TableCell>
                <TableCell>
                  {w.stop_reason ? (
                    <Badge variant="outline" className="text-[9px]">{stopReasonLabels[w.stop_reason] || w.stop_reason}</Badge>
                  ) : <span className="text-[10px] text-muted-foreground">—</span>}
                </TableCell>
                <TableCell className="max-w-[140px]">
                  {(w.stop_comment || w.notes) ? (
                    <div>
                      <p className="text-[11px] text-muted-foreground truncate">{w.stop_comment || w.notes}</p>
                      {(w.stop_comment || w.notes || '').length > 30 && (
                        <button
                          onClick={() => setExpandedId(expandedId === w.id ? null : w.id)}
                          className="text-[9px] text-primary hover:underline flex items-center gap-0.5"
                        >
                          {expandedId === w.id ? <><ChevronUp className="w-2.5 h-2.5" /> Less</> : <><ChevronDown className="w-2.5 h-2.5" /> More</>}
                        </button>
                      )}
                      {expandedId === w.id && <p className="text-[11px] text-muted-foreground mt-1 whitespace-pre-wrap">{w.stop_comment || w.notes}</p>}
                    </div>
                  ) : <span className="text-[10px] text-muted-foreground">—</span>}
                </TableCell>
                <TableCell>
                  <span className={`text-[10px] ${w.is_billable ? 'text-success' : 'text-muted-foreground'}`}>
                    {w.is_billable ? '✓' : '✗'}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={`text-[9px] ${approvalColors[w.approval_status] || ''}`}>
                    {w.approval_status}
                  </Badge>
                  {!w.end_time && <Badge variant="outline" className="text-[8px] bg-success/10 text-success ml-1 animate-pulse">Live</Badge>}
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    {onRequestCorrection && w.approval_status !== 'approved' && (
                      <Button variant="ghost" size="sm" className="h-5 text-[9px] px-1.5" onClick={() => onRequestCorrection(w.id)}>
                        Correct
                      </Button>
                    )}
                    {canApprove && w.approval_status === 'pending' && (
                      <>
                        {onApprove && <Button variant="ghost" size="sm" className="h-5 text-[9px] px-1.5 text-success" onClick={() => onApprove(w.id)}>✓</Button>}
                        {onReject && <Button variant="ghost" size="sm" className="h-5 text-[9px] px-1.5 text-destructive" onClick={() => onReject(w.id)}>✗</Button>}
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Footer summary */}
      <div className="flex items-center justify-between px-3 py-2.5 rounded-md bg-muted/40 border border-border text-xs">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3 h-3 text-muted-foreground" />
            <span className="text-muted-foreground">Total:</span>
            <span className="font-medium text-foreground">{formatDuration(totalMinutes)}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Billable:</span>
            <span className="font-medium text-foreground ml-1">{formatDuration(billableMinutes)}</span>
          </div>
        </div>
        {costEstimate !== null && (
          <div>
            <span className="text-muted-foreground">Estimated cost:</span>
            <span className="font-heading font-bold text-foreground ml-1">${costEstimate.toFixed(2)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
