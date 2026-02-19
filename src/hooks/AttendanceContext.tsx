import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useAuth } from './useAuth';
import { apiClient } from '../lib/api-client';
import { toast } from 'sonner';

interface AttendancePolicy {
  id: string;
  name: string;
  calculation_method: string;
  strict_mode: boolean;
  full_day_hours: number;
  half_day_hours: number;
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
    try {
      const record = await apiClient.get<any>('/attendance/today');
      if (record) {
        setTodayRecord(record);
        setIsCheckedIn(true);
        setCheckInTime(record.check_in);
        setRecordId(record.id);
      } else {
        setIsCheckedIn(false);
        setCheckInTime(null);
        setRecordId(null);
      }
    } catch (error) {
      console.error('Failed to fetch attendance:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchTodayAttendance(); }, [fetchTodayAttendance]);

  const checkIn = async () => {
    try {
      const result = await apiClient.post<any>('/attendance/check-in');
      setRecordId(result.id);
      setCheckInTime(new Date().toISOString());
      setIsCheckedIn(true);
      toast.success('Checked in successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Check-in failed');
    }
  };

  const checkOut = async (comment?: string, pendingTasks?: PendingTask[]) => {
    try {
      await apiClient.post('/attendance/check-out', { comment, pendingTasks });
      setIsCheckedIn(false);
      setCheckInTime(null);
      setRecordId(null);
      toast.success('Checked out successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Check-out failed');
    }
  };

  const startBreak = async (breakTypeId: string) => {
    try {
      const result = await apiClient.post<any>('/attendance/break/start', { breakTypeId });
      setActiveBreak(result);
      toast.success('Break started');
    } catch (error: any) {
      toast.error(error.message || 'Failed to start break');
    }
  };

  const endBreak = async () => {
    try {
      await apiClient.post('/attendance/break/end');
      setActiveBreak(null);
      toast.success('Break ended');
    } catch (error: any) {
      toast.error(error.message || 'Failed to end break');
    }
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
      activeTimerTaskId,
      activeTimerLogId,
      setActiveTimer, clearActiveTimer,
      refetch: fetchTodayAttendance,
      activeBreak, startBreak, endBreak,
      policy, shift, todayRecord,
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

