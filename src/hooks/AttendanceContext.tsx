import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface AttendancePolicy {
  id: string;
  name: string;
  calculation_method: string;
  strict_mode: boolean;
  full_day_hours: number;
  half_day_hours: number;
  rounding_rule: string;
  rounding_minutes: number;
  grace_late_minutes: number;
  grace_early_minutes: number;
  max_daily_hours: number;
}

interface AttendanceShift {
  id: string;
  name: string;
  start_time: string;
  end_time: string;
}

interface BreakInfo {
  id: string;
  break_type_id: string | null;
  start_time: string;
  end_time: string | null;
  is_paid: boolean;
}

interface PendingTask {
  id: string;
  title: string;
  status: string;
  project_name: string;
}

interface AttendanceContextType {
  isCheckedIn: boolean;
  checkInTime: string | null;
  recordId: string | null;
  isLoading: boolean;
  checkIn: () => Promise<void>;
  checkOut: (comment?: string, pendingTasks?: PendingTask[]) => Promise<void>;
  activeTimerTaskId: string | null;
  activeTimerLogId: string | null;
  setActiveTimer: (taskId: string, logId: string) => void;
  clearActiveTimer: () => void;
  refetch: () => Promise<void>;
  activeBreak: BreakInfo | null;
  startBreak: (breakTypeId: string) => Promise<void>;
  endBreak: () => Promise<void>;
  policy: AttendancePolicy | null;
  shift: AttendanceShift | null;
  todayRecord: any;
  attendanceId: string | null;
}

const AttendanceContext = createContext<AttendanceContextType | null>(null);

export function AttendanceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState<string | null>(null);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTimerTaskId, setActiveTimerTaskId] = useState<string | null>(null);
  const [activeTimerLogId, setActiveTimerLogId] = useState<string | null>(null);
  const [activeBreak, setActiveBreak] = useState<BreakInfo | null>(null);
  const [policy, setPolicy] = useState<AttendancePolicy | null>(null);
  const [shift, setShift] = useState<AttendanceShift | null>(null);
  const [todayRecord, setTodayRecord] = useState<any>(null);

  const fetchTodayAttendance = useCallback(async () => {
    if (!user) { setIsLoading(false); return; }
    const today = new Date().toISOString().split('T')[0];

    // Fetch policy, shift, and today's record in parallel
    const [policyRes, shiftRes, recordRes, timerRes] = await Promise.all([
      supabase.from('attendance_policies').select('*').eq('is_active', true).order('effective_from', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('attendance_shifts').select('*').eq('is_default', true).limit(1).maybeSingle(),
      supabase.from('attendance_records').select('*').eq('employee_id', user.id).eq('date', today).maybeSingle(),
      supabase.from('time_logs').select('id, task_id').eq('user_id', user.id).is('end_time', null).limit(1).maybeSingle(),
    ]);

    if (policyRes.data) setPolicy(policyRes.data as any);
    if (shiftRes.data) setShift(shiftRes.data as any);

    if (recordRes.data) {
      setTodayRecord(recordRes.data);
      setRecordId(recordRes.data.id);

      // Check if there's an active session (check-in without check-out)
      const { data: punches } = await supabase
        .from('attendance_punches')
        .select('*')
        .eq('record_id', recordRes.data.id)
        .order('punch_time', { ascending: true });

      const lastPunch = punches?.[punches.length - 1];
      const firstCheckIn = punches?.find(p => p.punch_type === 'check_in');

      if (lastPunch?.punch_type === 'check_in') {
        setIsCheckedIn(true);
        setCheckInTime(firstCheckIn?.punch_time || lastPunch.punch_time);
      } else {
        setIsCheckedIn(false);
        setCheckInTime(firstCheckIn?.punch_time || null);
      }

      // Check for active break
      const { data: activeBreakData } = await supabase
        .from('break_records')
        .select('*')
        .eq('record_id', recordRes.data.id)
        .is('end_time', null)
        .limit(1)
        .maybeSingle();

      setActiveBreak(activeBreakData as BreakInfo | null);
    } else {
      setIsCheckedIn(false);
      setCheckInTime(null);
      setRecordId(null);
      setTodayRecord(null);
      setActiveBreak(null);
    }

    if (timerRes.data) {
      setActiveTimerTaskId(timerRes.data.task_id);
      setActiveTimerLogId(timerRes.data.id);
    } else {
      setActiveTimerTaskId(null);
      setActiveTimerLogId(null);
    }

    setIsLoading(false);
  }, [user]);

  useEffect(() => { fetchTodayAttendance(); }, [fetchTodayAttendance]);

  const applyRounding = (time: Date, rule: string, minutes: number): Date => {
    if (rule === 'none') return time;
    const ms = minutes * 60000;
    const rounded = new Date(time);
    if (rule === 'up') {
      rounded.setTime(Math.ceil(time.getTime() / ms) * ms);
    } else if (rule === 'down') {
      rounded.setTime(Math.floor(time.getTime() / ms) * ms);
    } else {
      rounded.setTime(Math.round(time.getTime() / ms) * ms);
    }
    return rounded;
  };

  const calculateHours = async (recId: string) => {
    if (!policy) return;

    const { data: punches } = await supabase
      .from('attendance_punches')
      .select('*')
      .eq('record_id', recId)
      .order('punch_time', { ascending: true });

    if (!punches || punches.length === 0) return;

    let totalMs = 0;

    if (policy.calculation_method === 'first_last') {
      const firstIn = punches.find(p => p.punch_type === 'check_in');
      const lastOut = [...punches].reverse().find(p => p.punch_type === 'check_out');
      if (firstIn && lastOut) {
        let start = new Date(firstIn.punch_time);
        let end = new Date(lastOut.punch_time);
        start = applyRounding(start, policy.rounding_rule, policy.rounding_minutes);
        end = applyRounding(end, policy.rounding_rule, policy.rounding_minutes);
        totalMs = end.getTime() - start.getTime();
      }
    } else {
      // Session-based
      for (let i = 0; i < punches.length - 1; i += 2) {
        if (punches[i].punch_type === 'check_in' && punches[i + 1]?.punch_type === 'check_out') {
          let start = applyRounding(new Date(punches[i].punch_time), policy.rounding_rule, policy.rounding_minutes);
          let end = applyRounding(new Date(punches[i + 1].punch_time), policy.rounding_rule, policy.rounding_minutes);
          totalMs += end.getTime() - start.getTime();
        }
      }
    }

    // Subtract unpaid breaks
    const { data: breaks } = await supabase
      .from('break_records')
      .select('*')
      .eq('record_id', recId)
      .not('end_time', 'is', null);

    if (breaks) {
      for (const br of breaks) {
        if (!br.is_paid && br.end_time) {
          totalMs -= new Date(br.end_time).getTime() - new Date(br.start_time).getTime();
        }
      }
    }

    const totalHours = Math.max(0, totalMs / 3600000);
    const capped = Math.min(totalHours, policy.max_daily_hours);
    const overtime = Math.max(0, capped - policy.full_day_hours);

    // Determine status
    let status = 'present';
    if (capped < policy.half_day_hours) {
      status = 'absent';
    } else if (capped < policy.full_day_hours) {
      status = 'half_day';
    }

    // Check late/early
    const firstIn = punches.find(p => p.punch_type === 'check_in');
    let lateFlag = false;
    let lateMinutes = 0;
    if (firstIn && shift) {
      const checkInDate = new Date(firstIn.punch_time);
      const [sh, sm] = shift.start_time.split(':').map(Number);
      const shiftStart = new Date(checkInDate);
      shiftStart.setHours(sh, sm, 0, 0);
      const graceEnd = new Date(shiftStart.getTime() + policy.grace_late_minutes * 60000);
      if (checkInDate > graceEnd) {
        lateFlag = true;
        lateMinutes = Math.round((checkInDate.getTime() - shiftStart.getTime()) / 60000);
      }
    }

    await supabase.from('attendance_records').update({
      calculated_hours: Number(capped.toFixed(2)),
      paid_hours: Number(capped.toFixed(2)),
      overtime_hours: Number(overtime.toFixed(2)),
      status,
      late_flag: lateFlag,
      late_minutes: lateMinutes,
    }).eq('id', recId);
  };

  const checkIn = async () => {
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];

    let recId = recordId;

    // Create record if not exists
    if (!recId) {
      const { data: existingRecord } = await supabase
        .from('attendance_records')
        .select('id')
        .eq('employee_id', user.id)
        .eq('date', today)
        .maybeSingle();

      if (existingRecord) {
        recId = existingRecord.id;
      } else {
        const insertData: any = { employee_id: user.id, date: today };
        if (policy) insertData.policy_id = policy.id;
        if (shift) insertData.shift_id = shift.id;

        const { data, error } = await supabase
          .from('attendance_records')
          .insert(insertData)
          .select()
          .single();

        if (error) {
          toast.error('Failed to check in: ' + error.message);
          return;
        }
        recId = data.id;
      }
    }

    // Create check-in punch
    const { error: punchError } = await supabase
      .from('attendance_punches')
      .insert({
        record_id: recId,
        punch_type: 'check_in',
        source: 'web',
      });

    if (punchError) {
      toast.error('Failed to record check-in: ' + punchError.message);
      return;
    }

    setRecordId(recId);
    setCheckInTime(new Date().toISOString());
    setIsCheckedIn(true);
    toast.success('Checked in successfully!');
  };

  const checkOut = async (comment?: string, pendingTasks?: PendingTask[]) => {
    if (!recordId || !user) return;

    // End any active break first
    if (activeBreak) {
      await supabase.from('break_records').update({
        end_time: new Date().toISOString(),
        duration_minutes: Math.round((Date.now() - new Date(activeBreak.start_time).getTime()) / 60000),
      }).eq('id', activeBreak.id);
      setActiveBreak(null);
    }

    // Create check-out punch
    const { error: punchError } = await supabase
      .from('attendance_punches')
      .insert({
        record_id: recordId,
        punch_type: 'check_out',
        source: 'web',
      });

    if (punchError) {
      toast.error('Failed to record check-out: ' + punchError.message);
      return;
    }

    // Calculate hours
    await calculateHours(recordId);

    // Check early exit
    if (shift) {
      const now = new Date();
      const [eh, em] = shift.end_time.split(':').map(Number);
      const shiftEnd = new Date(now);
      shiftEnd.setHours(eh, em, 0, 0);
      const graceStart = new Date(shiftEnd.getTime() - (policy?.grace_early_minutes || 0) * 60000);
      if (now < graceStart) {
        const earlyMins = Math.round((shiftEnd.getTime() - now.getTime()) / 60000);
        await supabase.from('attendance_records').update({
          early_exit_flag: true,
          early_minutes: earlyMins,
        }).eq('id', recordId);
      }
    }

    // Handle pending tasks / checkout log (legacy compatibility)
    if (comment && pendingTasks && pendingTasks.length > 0) {
      await supabase.from('checkout_logs').insert({
        user_id: user.id,
        attendance_id: recordId,
        comment,
        pending_tasks: pendingTasks.map(t => ({ id: t.id, title: t.title, status: t.status })) as any,
        notification_sent: true,
      });

      const { data: admins } = await supabase.from('user_roles')
        .select('user_id')
        .in('role', ['admin', 'manager']);

      if (admins && admins.length > 0) {
        const notifications = admins
          .filter(a => a.user_id !== user.id)
          .map(a => ({
            user_id: a.user_id,
            title: 'Checkout with Incomplete Tasks',
            message: `User checked out with ${pendingTasks.length} incomplete task(s). Comment: "${comment}"`,
            type: 'warning',
            entity_type: 'attendance',
            entity_id: recordId,
          }));
        if (notifications.length > 0) {
          await supabase.from('notifications').insert(notifications);
        }
      }
    }

    // Fetch final calculated hours for toast
    const { data: finalRecord } = await supabase
      .from('attendance_records')
      .select('calculated_hours')
      .eq('id', recordId)
      .single();

    setIsCheckedIn(false);
    toast.success(`Checked out. Total: ${finalRecord?.calculated_hours || 0}h`);
    await fetchTodayAttendance();
  };

  const startBreak = async (breakTypeId: string) => {
    if (!recordId) return;

    // Get break type info
    const { data: breakType } = await supabase
      .from('break_types')
      .select('is_paid')
      .eq('id', breakTypeId)
      .single();

    const { data, error } = await supabase
      .from('break_records')
      .insert({
        record_id: recordId,
        break_type_id: breakTypeId,
        is_paid: breakType?.is_paid || false,
      })
      .select()
      .single();

    if (error) {
      toast.error('Failed to start break');
      return;
    }

    setActiveBreak(data as any);
    toast.success('Break started');
  };

  const endBreak = async () => {
    if (!activeBreak) return;

    const duration = Math.round((Date.now() - new Date(activeBreak.start_time).getTime()) / 60000);

    await supabase.from('break_records').update({
      end_time: new Date().toISOString(),
      duration_minutes: duration,
    }).eq('id', activeBreak.id);

    setActiveBreak(null);
    toast.success(`Break ended (${duration} min)`);
  };

  const clearActiveTimer = () => {
    setActiveTimerTaskId(null);
    setActiveTimerLogId(null);
  };

  const setActiveTimer = (taskId: string, logId: string) => {
    setActiveTimerTaskId(taskId);
    setActiveTimerLogId(logId);
  };

  return (
    <AttendanceContext.Provider value={{
      isCheckedIn, checkInTime, recordId, isLoading,
      checkIn, checkOut,
      activeTimerTaskId, activeTimerLogId,
      setActiveTimer, clearActiveTimer,
      refetch: fetchTodayAttendance,
      activeBreak, startBreak, endBreak,
      policy, shift, todayRecord,
      // Legacy compat
      attendanceId: recordId,
    }}>
      {children}
    </AttendanceContext.Provider>
  );
}

export function useAttendance() {
  const ctx = useContext(AttendanceContext);
  if (!ctx) throw new Error('useAttendance must be used within AttendanceProvider');
  return ctx;
}
