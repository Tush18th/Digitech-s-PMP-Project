import { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, isSameDay, isToday } from 'date-fns';

interface ShiftAssignment {
  id: string;
  date: string;
  shift_id: string;
  employee_id: string;
  shift: {
    id: string;
    name: string;
    start_time: string;
    end_time: string;
    is_night_shift: boolean;
    color: string | null;
  };
}

interface ShiftSwapRequest {
  id: string;
  from_employee_id: string;
  to_employee_id: string;
  shift_date: string;
  reason: string;
  status: string;
  created_at: string;
}

export default function ShiftCalendar() {
  const { user } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [shifts, setShifts] = useState<ShiftAssignment[]>([]);
  const [swapRequests, setSwapRequests] = useState<ShiftSwapRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [swapDialogOpen, setSwapDialogOpen] = useState(false);
  const [selectedShift, setSelectedShift] = useState<ShiftAssignment | null>(null);
  const [swapReason, setSwapReason] = useState('');
  const [submittingSwap, setSubmittingSwap] = useState(false);

  const fetchShifts = async () => {
    if (!user) return;
    setLoading(true);

    const start = startOfMonth(currentMonth).toISOString().split('T')[0];
    const end = endOfMonth(currentMonth).toISOString().split('T')[0];

    const [shiftsRes, swapsRes] = await Promise.all([
      supabase
        .from('employee_shift_mappings')
        .select('id, effective_from, shift_id, employee_id, attendance_shifts(id, name, start_time, end_time, is_night_shift, color)')
        .eq('employee_id', user.id)
        .gte('effective_from', start)
        .lte('effective_from', end),
      (supabase as any)
        .from('shift_swap_requests')
        .select('id, from_employee_id, to_employee_id, shift_date, reason, status, created_at')
        .or(`from_employee_id.eq.${user.id},to_employee_id.eq.${user.id}`)
        .gte('shift_date', start)
        .lte('shift_date', end),
    ]);

    const formattedShifts = (shiftsRes.data || []).map((m: any) => ({
      id: m.id,
      date: m.effective_from,
      shift_id: m.shift_id,
      employee_id: m.employee_id,
      shift: m.attendance_shifts,
    }));

    setShifts(formattedShifts);
    setSwapRequests((swapsRes.data || []) as ShiftSwapRequest[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchShifts();
  }, [currentMonth, user]);

  const handleSwapRequest = async () => {
    if (!user || !selectedShift || !swapReason.trim()) {
      toast.error('Please select a shift and provide a reason');
      return;
    }

    setSubmittingSwap(true);
    const { error } = await (supabase as any).from('shift_swap_requests').insert({
      from_employee_id: user.id,
      shift_date: selectedShift.date,
      reason: swapReason.trim(),
      status: 'pending',
    });

    if (error) {
      toast.error('Failed to create swap request');
    } else {
      toast.success('Swap request submitted');
      setSwapDialogOpen(false);
      setSwapReason('');
      setSelectedShift(null);
      await fetchShifts();
    }
    setSubmittingSwap(false);
  };

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  const getShiftForDay = (day: Date) => shifts.find(s => isSameDay(new Date(s.date), day));

  const prevMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-heading font-semibold text-foreground">My Shift Schedule</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={prevMonth}>Prev</Button>
          <span className="px-4 py-2 text-sm font-medium">{format(currentMonth, 'MMMM yyyy')}</span>
          <Button variant="outline" size="sm" onClick={nextMonth}>Next</Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="text-center text-xs font-semibold text-muted-foreground py-2">
            {day}
          </div>
        ))}

        {days.map(day => {
          const shift = getShiftForDay(day);
          const swap = swapRequests.find(s => isSameDay(new Date(s.shift_date), day));
          const isCurrentDay = isToday(day);

          return (
            <div
              key={day.toISOString()}
              className={`p-2 rounded-lg border min-h-24 ${
                isCurrentDay ? 'bg-primary/10 border-primary' : 'bg-card border-border'
              }`}
            >
              <div className="text-xs font-semibold mb-1">{format(day, 'd')}</div>
              {shift ? (
                <div className="space-y-1">
                  <Badge variant="outline" className="text-[10px] bg-accent/10 text-accent border-accent/30">
                    {shift.shift.name}
                  </Badge>
                  <div className="text-[10px] text-muted-foreground space-y-0.5">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {shift.shift.start_time?.slice(0, 5)} - {shift.shift.end_time?.slice(0, 5)}
                    </div>
                  </div>
                  {swap && (
                    <Badge
                      variant="outline"
                      className={`text-[10px] ${
                        swap.status === 'pending'
                          ? 'bg-warning/10 text-warning border-warning/30'
                          : swap.status === 'approved'
                          ? 'bg-success/10 text-success border-success/30'
                          : 'bg-destructive/10 text-destructive border-destructive/30'
                      }`}
                    >
                      {swap.status === 'pending' ? 'Swap pending' : `Swap ${swap.status}`}
                    </Badge>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[10px] h-6 mt-1 px-2"
                    onClick={() => {
                      setSelectedShift(shift);
                      setSwapDialogOpen(true);
                    }}
                  >
                    Request Swap
                  </Button>
                </div>
              ) : (
                <div className="text-[10px] text-muted-foreground">No shift</div>
              )}
            </div>
          );
        })}
      </div>

      <Dialog open={swapDialogOpen} onOpenChange={setSwapDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Shift Swap</DialogTitle>
          </DialogHeader>
          {selectedShift && (
            <div className="space-y-4 mt-4">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-medium text-foreground">
                  {selectedShift.shift.name} - {format(new Date(selectedShift.date), 'MMM d, yyyy')}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {selectedShift.shift.start_time?.slice(0, 5)} - {selectedShift.shift.end_time?.slice(0, 5)}
                </p>
              </div>
              <div className="space-y-2">
                <Label>Reason for swap</Label>
                <Textarea
                  value={swapReason}
                  onChange={e => setSwapReason(e.target.value)}
                  placeholder="Explain why you need to swap this shift..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setSwapDialogOpen(false)}>Cancel</Button>
                <Button onClick={handleSwapRequest} disabled={submittingSwap || !swapReason.trim()}>
                  {submittingSwap ? 'Submitting...' : 'Submit Request'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
