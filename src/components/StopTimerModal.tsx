import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { StopCircle, Clock, AlertTriangle, CheckCircle } from 'lucide-react';

const STOP_REASONS = [
  { value: 'break', label: 'Break' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'blocked', label: 'Blocked / Dependency' },
  { value: 'switched_task', label: 'Switched Task / Context Change' },
  { value: 'end_of_day', label: 'End of Day' },
  { value: 'personal', label: 'Personal' },
  { value: 'other', label: 'Other' },
] as const;

export type StopReason = typeof STOP_REASONS[number]['value'];

interface StopTimerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskTitle: string;
  taskKey?: string;
  startTime: Date | null;
  onConfirm: (reason: StopReason, comment: string, isBillable: boolean, markAsDone?: boolean) => void;
  isSubmitting?: boolean;
  defaultReason?: StopReason;
  showBillable?: boolean;
  defaultBillable?: boolean;
}

function formatTimeHHMM(date: Date): string {
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

function formatDuration(startTime: Date, endTime: Date): string {
  const ms = endTime.getTime() - startTime.getTime();
  const totalMinutes = Math.round(ms / 60000);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export default function StopTimerModal({
  open, onOpenChange, taskTitle, taskKey, startTime, onConfirm,
  isSubmitting, defaultReason, showBillable = true, defaultBillable = true,
}: StopTimerModalProps) {
  const [reason, setReason] = useState<StopReason | ''>('');
  const [comment, setComment] = useState('');
  const [isBillable, setIsBillable] = useState(defaultBillable);
  const [showShortWarning, setShowShortWarning] = useState(false);
  const [markAsDone, setMarkAsDone] = useState(false);

  useEffect(() => {
    if (open && defaultReason) {
      setReason(defaultReason);
    }
  }, [open, defaultReason]);

  const now = new Date();
  const durationMs = startTime ? now.getTime() - startTime.getTime() : 0;
  const isShortEntry = durationMs < 60000;

  const requiresComment = reason === 'other';
  const canSubmit = reason && (!requiresComment || comment.trim().length > 0);

  const handleSubmit = () => {
    if (!canSubmit || !reason) return;
    if (isShortEntry && !showShortWarning) {
      setShowShortWarning(true);
      return;
    }
    onConfirm(reason, comment.trim(), isBillable, markAsDone);
    resetForm();
  };

  const resetForm = () => {
    setReason('');
    setComment('');
    setIsBillable(defaultBillable);
    setShowShortWarning(false);
    setMarkAsDone(false);
  };

  const handleOpenChange = (v: boolean) => {
    if (!v) resetForm();
    onOpenChange(v);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <StopCircle className="w-4 h-4 text-destructive" />
            Stop Timer
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* Task info */}
          <p className="text-sm text-muted-foreground">
            {taskKey && <span className="font-mono text-[11px] text-primary mr-1.5">{taskKey}</span>}
            <span className="font-medium text-foreground">{taskTitle}</span>
          </p>

          {/* Time summary */}
          {startTime && (
            <div className="grid grid-cols-3 gap-3 p-3 rounded-md bg-muted/50 border border-border">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Start</p>
                <p className="text-sm font-mono font-medium text-foreground">{formatTimeHHMM(startTime)}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">End</p>
                <p className="text-sm font-mono font-medium text-foreground">{formatTimeHHMM(now)}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Duration</p>
                <p className="text-sm font-mono font-bold text-foreground">{formatDuration(startTime, now)}</p>
              </div>
            </div>
          )}

          {/* Short entry warning */}
          {showShortWarning && (
            <div className="flex items-center gap-2 p-2.5 rounded-md bg-warning/10 border border-warning/20">
              <AlertTriangle className="w-4 h-4 text-warning shrink-0" />
              <p className="text-xs text-warning">Very short entry (&lt;1 min). Click "Stop & Save" again to confirm.</p>
            </div>
          )}

          {/* Stop Reason */}
          <div className="space-y-1.5">
            <Label>Stop Reason *</Label>
            <Select value={reason} onValueChange={(v) => { setReason(v as StopReason); setShowShortWarning(false); }}>
              <SelectTrigger>
                <SelectValue placeholder="Select a reason..." />
              </SelectTrigger>
              <SelectContent>
                {STOP_REASONS.map(r => (
                  <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Comment */}
          <div className="space-y-1.5">
            <Label>{requiresComment ? 'Comment *' : 'Comment (optional)'}</Label>
            <Textarea
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder={requiresComment ? 'Please describe the reason...' : 'Add details (optional)…'}
              rows={2}
              className="resize-none"
            />
          </div>

          {/* Mark as Done toggle */}
          <div className="flex items-center justify-between p-2.5 rounded-md bg-success/5 border border-success/20">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-success" />
              <div>
                <p className="text-sm font-medium text-foreground">Mark task as Done</p>
                <p className="text-[11px] text-muted-foreground">Complete the task when stopping the timer</p>
              </div>
            </div>
            <Switch checked={markAsDone} onCheckedChange={setMarkAsDone} />
          </div>

          {/* Billable toggle */}
          {showBillable && (
            <div className="flex items-center justify-between p-2.5 rounded-md bg-muted/40 border border-border">
              <div>
                <p className="text-sm font-medium text-foreground">Billable</p>
                <p className="text-[11px] text-muted-foreground">Inherited from task setting</p>
              </div>
              <Switch checked={isBillable} onCheckedChange={setIsBillable} />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit || isSubmitting} variant="destructive" className="gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            {isSubmitting ? 'Stopping...' : markAsDone ? 'Stop & Mark Done' : 'Stop & Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
