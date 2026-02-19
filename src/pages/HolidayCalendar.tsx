import { useState, useEffect, useMemo, useRef } from 'react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import {
  CalendarDays, Plus, Loader2, Pencil, Trash2, Download, Upload,
  ChevronLeft, ChevronRight, Archive, Eye, MoreHorizontal, Search,
  AlertTriangle, CheckCircle2, Copy, FolderOpen
} from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, addMonths, subMonths, isSameMonth, isSameDay } from 'date-fns';

interface HolidayCalendarEntry {
  id: string;
  name: string;
  year: number;
  start_date: string | null;
  end_date: string | null;
  locations: string[];
  status: string;
  notes: string | null;
  created_by: string | null;
  created_at: string;
}

interface Holiday {
  id: string;
  name: string;
  date: string;
  end_date: string | null;
  classification: string;
  is_optional: boolean;
  is_paid: boolean;
  is_half_day: boolean;
  half_day_part: string | null;
  description: string | null;
  affects_comp_off: boolean;
  affects_overtime: boolean;
  affects_payroll_multiplier: boolean;
  payroll_multiplier: number | null;
  reminder_enabled: boolean;
  reminder_days_before: number | null;
  calendar_id: string | null;
  applicable_locations: string[] | null;
  year: number;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

const CLASSIFICATIONS = [
  { value: 'standard', label: 'Standard', color: 'bg-primary/10 text-primary border-primary/20' },
  { value: 'restricted', label: 'Restricted', color: 'bg-amber-500/10 text-amber-600 border-amber-500/20' },
  { value: 'national', label: 'National', color: 'bg-red-500/10 text-red-600 border-red-500/20' },
];

export default function HolidayCalendar() {
  const { hasRole, user } = useAuth();
  const isAdmin = hasRole('admin');
  const isManager = hasRole('admin') || hasRole('manager');

  const [activeTab, setActiveTab] = useState(isAdmin ? 'admin' : 'list');
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(new Date().getFullYear());
  const [calendars, setCalendars] = useState<HolidayCalendarEntry[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [selectedCalendarId, setSelectedCalendarId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Calendar view state
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  // Dialogs
  const [calendarDialogOpen, setCalendarDialogOpen] = useState(false);
  const [editingCalendar, setEditingCalendar] = useState<HolidayCalendarEntry | null>(null);
  const [holidayDialogOpen, setHolidayDialogOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<Holiday | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [deactivateConfirm, setDeactivateConfirm] = useState<{ type: 'holiday' | 'calendar'; id: string; name: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Calendar form
  const [calForm, setCalForm] = useState({ name: '', year: year, start_date: '', end_date: '', locations: '', status: 'active', notes: '' });

  // Holiday form
  const [holForm, setHolForm] = useState({
    name: '', date: '', end_date: '', classification: 'standard', is_optional: false,
    is_paid: true, is_half_day: false, half_day_part: 'first_half',
    description: '', calendar_id: '', reminder_enabled: false, reminder_days_before: 1,
    affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: 1,
  });

  // Import state
  const [importData, setImportData] = useState<any[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Bulk selection
  const [selectedHolidays, setSelectedHolidays] = useState<Set<string>>(new Set());
  const [bulkActionOpen, setBulkActionOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    // Mock data
    await new Promise(resolve => setTimeout(resolve, 800));

    const currentYear = new Date().getFullYear();
    const mockCalendars: HolidayCalendarEntry[] = [
      { id: '1', name: 'General Holiday List', year: currentYear, start_date: null, end_date: null, locations: ['India'], status: 'active', notes: 'Standard holidays for all employees', created_by: 'mock_user', created_at: new Date().toISOString() },
      { id: '2', name: 'US Holidays', year: currentYear, start_date: null, end_date: null, locations: ['USA'], status: 'active', notes: 'Holidays for US team', created_by: 'mock_user', created_at: new Date().toISOString() },
      { id: '3', name: 'Inactive Calendar', year: currentYear, start_date: null, end_date: null, locations: ['UK'], status: 'inactive', notes: 'Example of an inactive calendar', created_by: 'mock_user', created_at: new Date().toISOString() },
    ];

    const mockAllHolidays: Holiday[] = [
      { id: '1', calendar_id: '1', name: 'New Year', date: `${currentYear}-01-01`, end_date: null, classification: 'national', is_optional: false, is_paid: true, is_half_day: false, half_day_part: null, description: 'New Year Day', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['India'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: '2', calendar_id: '1', name: 'Republic Day', date: `${currentYear}-01-26`, end_date: null, classification: 'national', is_optional: false, is_paid: true, is_half_day: false, half_day_part: null, description: 'Republic Day', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['India'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: '3', calendar_id: '1', name: 'Labor Day', date: `${currentYear}-05-01`, end_date: null, classification: 'standard', is_optional: false, is_paid: true, is_half_day: false, half_day_part: null, description: 'Labor Day', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['India'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: '4', calendar_id: '1', name: 'Independence Day', date: `${currentYear}-08-15`, end_date: null, classification: 'national', is_optional: false, is_paid: true, is_half_day: false, half_day_part: null, description: 'Independence Day', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['India'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: '5', calendar_id: '2', name: 'New Year', date: `${currentYear}-01-01`, end_date: null, classification: 'national', is_optional: false, is_paid: true, is_half_day: false, half_day_part: null, description: 'New Year Day', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['USA'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: '6', calendar_id: '2', name: 'Memorial Day', date: `${currentYear}-05-29`, end_date: null, classification: 'national', is_optional: false, is_paid: true, is_half_day: false, half_day_part: null, description: 'Memorial Day', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['USA'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: '7', calendar_id: '1', name: 'Diwali', date: `${currentYear}-11-12`, end_date: null, classification: 'restricted', is_optional: true, is_paid: true, is_half_day: false, half_day_part: null, description: 'Festival of Lights', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['India'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: '8', calendar_id: '3', name: 'Christmas', date: `${currentYear}-12-25`, end_date: null, classification: 'national', is_optional: false, is_paid: true, is_half_day: false, half_day_part: null, description: 'Christmas Day', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['UK'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
    ];

    setCalendars(mockCalendars);
    if (mockCalendars.length > 0) {
      const defaultCal = mockCalendars.find(c => c.status === 'active') || mockCalendars[0];
      setSelectedCalendarId(defaultCal.id);
      setHolidays(mockAllHolidays.filter(h => h.calendar_id === defaultCal.id));
    } else {
      setHolidays([]);
    }
    setLoading(false);
  };

  // Watch for calendar selection change
  useEffect(() => {
    if (!selectedCalendarId) return;
    const loadHolidaysForCalendar = async () => {
      setLoading(true);
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 300));

      const currentYear = new Date().getFullYear();
      const mockAllHolidays: Holiday[] = [
        { id: '1', calendar_id: '1', name: 'New Year', date: `${currentYear}-01-01`, end_date: null, classification: 'national', is_optional: false, is_paid: true, is_half_day: false, half_day_part: null, description: 'New Year Day', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['India'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '2', calendar_id: '1', name: 'Republic Day', date: `${currentYear}-01-26`, end_date: null, classification: 'national', is_optional: false, is_paid: true, is_half_day: false, half_day_part: null, description: 'Republic Day', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['India'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '3', calendar_id: '1', name: 'Labor Day', date: `${currentYear}-05-01`, end_date: null, classification: 'standard', is_optional: false, is_paid: true, is_half_day: false, half_day_part: null, description: 'Labor Day', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['India'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '4', calendar_id: '1', name: 'Independence Day', date: `${currentYear}-08-15`, end_date: null, classification: 'national', is_optional: false, is_paid: true, is_half_day: false, half_day_part: null, description: 'Independence Day', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['India'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '5', calendar_id: '2', name: 'New Year', date: `${currentYear}-01-01`, end_date: null, classification: 'national', is_optional: false, is_paid: true, is_half_day: false, half_day_part: null, description: 'New Year Day', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['USA'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '6', calendar_id: '2', name: 'Memorial Day', date: `${currentYear}-05-29`, end_date: null, classification: 'national', is_optional: false, is_paid: true, is_half_day: false, half_day_part: null, description: 'Memorial Day', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['USA'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '7', calendar_id: '1', name: 'Diwali', date: `${currentYear}-11-12`, end_date: null, classification: 'restricted', is_optional: true, is_paid: true, is_half_day: false, half_day_part: null, description: 'Festival of Lights', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['India'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '8', calendar_id: '3', name: 'Christmas', date: `${currentYear}-12-25`, end_date: null, classification: 'national', is_optional: false, is_paid: true, is_half_day: false, half_day_part: null, description: 'Christmas Day', affects_comp_off: true, affects_overtime: true, affects_payroll_multiplier: false, payroll_multiplier: null, reminder_enabled: false, reminder_days_before: null, applicable_locations: ['UK'], year: currentYear, is_active: true, created_by: 'mock_user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      ];

      if (selectedCalendarId === 'all') {
        setHolidays(mockAllHolidays);
      } else {
        setHolidays(mockAllHolidays.filter(h => h.calendar_id === selectedCalendarId));
      }
      setLoading(false);
    };
    loadHolidaysForCalendar();
  }, [selectedCalendarId]);

  const filteredHolidays = useMemo(() => {
    let filtered = holidays;
    if (selectedCalendarId !== 'all') {
      filtered = filtered.filter(h => h.calendar_id === selectedCalendarId);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(h => h.name.toLowerCase().includes(q) || h.classification.toLowerCase().includes(q));
    }
    return filtered;
  }, [holidays, selectedCalendarId, searchQuery]);

  const activeHolidays = useMemo(() => filteredHolidays.filter(h => h.is_active), [filteredHolidays]);

  // Audit log helper
  const logAudit = async (entityType: string, entityId: string, action: string, oldValue: any, newValue: any) => {
    // Mock: audit logging
    console.log('Audit Log:', { entityType, entityId, action, oldValue, newValue });
    /*
    await supabase.from('holiday_audit_log' as any).insert({
      entity_type: entityType, entity_id: entityId, action,
      old_value: oldValue, new_value: newValue, performed_by: user?.id,
    } as any);
    */
  };

  // ── Calendar CRUD ──
  const openCalendarDialog = (cal?: HolidayCalendarEntry) => {
    if (cal) {
      setEditingCalendar(cal);
      setCalForm({ name: cal.name, year: cal.year, start_date: cal.start_date || '', end_date: cal.end_date || '', locations: cal.locations.join(', '), status: cal.status, notes: cal.notes || '' });
    } else {
      setEditingCalendar(null);
      setCalForm({ name: '', year, start_date: '', end_date: '', locations: '', status: 'active', notes: '' });
    }
    setCalendarDialogOpen(true);
  };

  const saveCalendar = async () => {
    if (!calForm.name.trim()) { toast.error('Calendar name is required'); return; }
    const locations = calForm.locations.split(',').map(l => l.trim()).filter(Boolean);
    if (locations.length === 0) { toast.error('At least one location is required'); return; }

    // Check for conflicts: only one active calendar per location per year
    if (calForm.status === 'active') {
      const conflicts = calendars.filter(c =>
        c.id !== editingCalendar?.id && c.status === 'active' && c.year === calForm.year &&
        c.locations.some(l => locations.includes(l))
      );
      if (conflicts.length > 0) {
        toast.error(`Conflict: Location(s) already covered by "${conflicts[0].name}" for ${calForm.year}`);
        return;
      }
    }

    setSaving(true);

    // Simulate API
    await new Promise(resolve => setTimeout(resolve, 600));

    if (editingCalendar) {
      setCalendars(prev => prev.map(c => c.id === editingCalendar.id ? { ...c, ...calForm, locations: locations } : c));
      toast.success('Calendar updated');
    } else {
      const newCalendar: HolidayCalendarEntry = {
        id: 'cal-' + Date.now(),
        ...calForm,
        locations: locations,
        created_by: user?.id || 'mock_user',
        created_at: new Date().toISOString(),
      };
      setCalendars(prev => [...prev, newCalendar]);
      toast.success('Calendar created');
      setSelectedCalendarId(newCalendar.id);
    }

    setCalendarDialogOpen(false);
    setCalForm({
      name: '',
      year: new Date().getFullYear(),
      start_date: '',
      end_date: '',
      locations: '',
      status: 'active',
      notes: ''
    });
    setEditingCalendar(null);
    setSaving(false);
  };

  // ── Holiday CRUD ──
  const openHolidayDialog = (hol?: Holiday) => {
    if (hol) {
      setEditingHoliday(hol);
      setHolForm({
        name: hol.name, date: hol.date, end_date: hol.end_date || '', classification: hol.classification,
        is_optional: hol.is_optional, is_paid: hol.is_paid, is_half_day: hol.is_half_day,
        half_day_part: hol.half_day_part || 'first_half', description: hol.description || '',
        calendar_id: hol.calendar_id || '', reminder_enabled: hol.reminder_enabled,
        reminder_days_before: hol.reminder_days_before || 1,
        affects_comp_off: hol.affects_comp_off, affects_overtime: hol.affects_overtime,
        affects_payroll_multiplier: hol.affects_payroll_multiplier, payroll_multiplier: hol.payroll_multiplier || 1,
      });
    } else {
      setEditingHoliday(null);
      setHolForm({
        name: '', date: '', end_date: '', classification: 'standard', is_optional: false,
        is_paid: true, is_half_day: false, half_day_part: 'first_half', description: '',
        calendar_id: calendars.length === 1 ? calendars[0].id : '', reminder_enabled: false,
        reminder_days_before: 1, affects_comp_off: true, affects_overtime: true,
        affects_payroll_multiplier: false, payroll_multiplier: 1,
      });
    }
    setHolidayDialogOpen(true);
  };

  const saveHoliday = async () => {
    if (!holForm.name.trim() || !holForm.date) { toast.error('Name and date are required'); return; }

    // Duplicate check
    const duplicate = holidays.find(h =>
      h.id !== editingHoliday?.id && h.date === holForm.date && h.calendar_id === (holForm.calendar_id || null) && h.is_active
    );
    if (duplicate) { toast.error(`Duplicate: "${duplicate.name}" already exists on this date in this calendar`); return; }

    // Cross-calendar location warning
    if (holForm.calendar_id) {
      const cal = calendars.find(c => c.id === holForm.calendar_id);
      if (cal) {
        const sameDate = holidays.filter(h => h.id !== editingHoliday?.id && h.date === holForm.date && h.calendar_id !== holForm.calendar_id && h.is_active);
        for (const sd of sameDate) {
          const sdCal = calendars.find(c => c.id === sd.calendar_id);
          if (sdCal && sdCal.locations.some(l => cal.locations.includes(l))) {
            toast.warning(`Warning: "${sd.name}" exists on same date in "${sdCal.name}" with overlapping locations`);
          }
        }
      }
    }

    setSaving(true);
    // Simulate API
    await new Promise(resolve => setTimeout(resolve, 600));


    if (editingHoliday) {
      setHolidays(prev => prev.map(h => h.id === editingHoliday.id ? { ...h, ...holForm } : h));
      toast.success('Holiday updated');
    } else {
      const newHoliday: Holiday = {
        id: 'hol-' + Date.now(),
        calendar_id: holForm.calendar_id || selectedCalendarId || '1', // Default to first calendar if none selected
        name: holForm.name,
        date: holForm.date,
        end_date: holForm.end_date || null,
        classification: holForm.classification,
        is_optional: holForm.is_optional,
        is_paid: holForm.is_paid,
        is_half_day: holForm.is_half_day,
        half_day_part: holForm.is_half_day ? holForm.half_day_part : null,
        description: holForm.description || null,
        affects_comp_off: holForm.affects_comp_off,
        affects_overtime: holForm.affects_overtime,
        affects_payroll_multiplier: holForm.affects_payroll_multiplier,
        payroll_multiplier: holForm.affects_payroll_multiplier ? holForm.payroll_multiplier : null,
        reminder_enabled: holForm.reminder_enabled,
        reminder_days_before: holForm.reminder_days_before,
        applicable_locations: calendars.find(c => c.id === (holForm.calendar_id || selectedCalendarId))?.locations || [],
        year: year,
        is_active: true,
        created_by: user?.id || 'mock_user',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setHolidays(prev => [...prev, newHoliday].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
      toast.success('Holiday added');
    }

    setHolidayDialogOpen(false);
    setHolForm({
      name: '', date: '', end_date: '', classification: 'standard', is_optional: false,
      is_paid: true, is_half_day: false, half_day_part: 'first_half', description: '',
      calendar_id: calendars.length === 1 ? calendars[0].id : '', reminder_enabled: false,
      reminder_days_before: 1, affects_comp_off: true, affects_overtime: true,
      affects_payroll_multiplier: false, payroll_multiplier: 1,
    });
    setEditingHoliday(null);
    setSaving(false);
    fetchData();
  };

  const handleDeactivate = async () => {
    if (!deactivateConfirm) return;
    const { type, id } = deactivateConfirm;
    if (type === 'holiday') {
      const old = holidays.find(h => h.id === id);
      // Mock: update local state
      setHolidays(prev => prev.map(h => h.id === id ? { ...h, is_active: false } : h));
      // await supabase.from('holidays').update({ is_active: false, updated_by: user?.id } as any).eq('id', id);
      await logAudit('holiday', id, 'deactivate', old, { is_active: false });
      toast.success('Holiday deactivated');
    } else {
      const old = calendars.find(c => c.id === id);
      // Simulate API
      await new Promise(resolve => setTimeout(resolve, 400));
      setCalendars(prev => prev.map(c => c.id === id ? { ...c, status: 'inactive' } : c));
      toast.success('Calendar deactivated');
    }
    setDeactivateConfirm(null);
    fetchData();
  };

  // ── CSV Import ──
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const lines = text.split('\n').filter(l => l.trim());
      if (lines.length < 2) { toast.error('CSV must have header + data rows'); return; }
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const required = ['calendarname', 'holidayname', 'date', 'type'];
      const missing = required.filter(r => !headers.includes(r));
      if (missing.length) { setImportErrors([`Missing columns: ${missing.join(', ')}`]); setImportData([]); setImportDialogOpen(true); return; }

      const rows: any[] = [];
      const errors: string[] = [];
      for (let i = 1; i < lines.length; i++) {
        const vals = lines[i].split(',').map(v => v.trim());
        const row: any = {};
        headers.forEach((h, idx) => { row[h] = vals[idx] || ''; });
        if (!row.holidayname) { errors.push(`Row ${i}: Missing holiday name`); continue; }
        if (!row.date || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) { errors.push(`Row ${i}: Invalid date format (use YYYY-MM-DD)`); continue; }
        if (!['standard', 'restricted', 'national'].includes(row.type?.toLowerCase())) { errors.push(`Row ${i}: Invalid type "${row.type}"`); continue; }
        rows.push(row);
      }
      setImportData(rows);
      setImportErrors(errors);
      setImportDialogOpen(true);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const executeImport = async () => {
    setSaving(true);
    let imported = 0;
    // Mock: simulate import by updating local state
    await new Promise(resolve => setTimeout(resolve, 1000));
    for (const row of importData) {
      /*
      const cal = calendars.find(c => c.name.toLowerCase() === row.calendarname?.toLowerCase());
      const { error } = await supabase.from('holidays').insert({
        name: row.holidayname, date: row.date, classification: row.type?.toLowerCase(),
        is_paid: row.ispaid?.toLowerCase() !== 'false', is_half_day: row.halfday?.toLowerCase() === 'true',
        calendar_id: cal?.id || null, year, created_by: user?.id,
      });
      if (!error) imported++;
      */
      imported++;
    }
    toast.success(`${imported} holidays imported`);
    setSaving(false);
    setImportDialogOpen(false);
    fetchData();
  };

  // ── CSV Export ──
  const exportCSV = () => {
    const rows = [['CalendarName', 'HolidayName', 'Date', 'Type', 'IsPaid', 'HalfDay', 'Status'].join(',')];
    activeHolidays.forEach(h => {
      const cal = calendars.find(c => c.id === h.calendar_id);
      rows.push([cal?.name || '', h.name, h.date, h.classification, String(h.is_paid), String(h.is_half_day), h.is_active ? 'Active' : 'Inactive'].join(','));
    });
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `holidays-${year}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  // ── Bulk actions ──
  const bulkDeactivate = async () => {
    // Simulate API
    await new Promise(resolve => setTimeout(resolve, 600));
    setHolidays(prev => prev.map(h => selectedHolidays.has(h.id) ? { ...h, is_active: false } : h));
    toast.success(`${selectedHolidays.size} holidays deactivated`);
    setSelectedHolidays(new Set());
    fetchData();
  };

  const bulkChangeClassification = async (classification: string) => {
    // Simulate API
    await new Promise(resolve => setTimeout(resolve, 600));
    setHolidays(prev => prev.map(h => selectedHolidays.has(h.id) ? { ...h, classification } : h));
    toast.success(`${selectedHolidays.size} holidays updated`);
    setSelectedHolidays(new Set());
    fetchData();
  };

  const bulkMoveCalendar = async (calendarId: string) => {
    // Simulate API
    await new Promise(resolve => setTimeout(resolve, 600));
    setHolidays(prev => prev.map(h => selectedHolidays.has(h.id) ? { ...h, calendar_id: calendarId } : h));
    toast.success(`${selectedHolidays.size} holidays moved`);
    setSelectedHolidays(new Set());
    fetchData();
  };

  // ── Calendar view helpers ──
  const monthStart = startOfMonth(calendarMonth);
  const monthEnd = endOfMonth(calendarMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDayOfWeek = getDay(monthStart);
  const holidaysInMonth = activeHolidays.filter(h => {
    const d = new Date(h.date + 'T00:00:00');
    return isSameMonth(d, calendarMonth);
  });

  const classificationBadge = (c: string) => CLASSIFICATIONS.find(cl => cl.value === c)?.color || CLASSIFICATIONS[0].color;

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Holiday Calendar</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isAdmin ? 'Manage organization-wide and location-specific holidays' : `Organization holidays for ${year}`}
          </p>
        </div>
        <div className="flex gap-2 items-center">
          <Select value={String(year)} onValueChange={v => setYear(Number(v))}>
            <SelectTrigger className="w-[100px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[2025, 2026, 2027, 2028].map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          {isAdmin && <TabsTrigger value="admin"><FolderOpen className="w-3.5 h-3.5 mr-1.5" />Calendars</TabsTrigger>}
          {isAdmin && <TabsTrigger value="holidays"><CalendarDays className="w-3.5 h-3.5 mr-1.5" />Holidays</TabsTrigger>}
          <TabsTrigger value="list"><Eye className="w-3.5 h-3.5 mr-1.5" />List View</TabsTrigger>
          <TabsTrigger value="calendar"><CalendarDays className="w-3.5 h-3.5 mr-1.5" />Calendar View</TabsTrigger>
        </TabsList>

        {/* ══════ ADMIN: CALENDARS TAB ══════ */}
        {isAdmin && (
          <TabsContent value="admin" className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-sm text-muted-foreground">{calendars.length} calendar(s) for {year}</p>
              <Button onClick={() => openCalendarDialog()} className="gap-2"><Plus className="w-4 h-4" />New Calendar</Button>
            </div>

            <div className="rounded-lg border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Calendar Name</TableHead>
                    <TableHead>Locations</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Holidays</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[80px]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {calendars.length === 0 && (
                    <TableRow><TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">No calendars created. Create one to start adding holidays.</TableCell></TableRow>
                  )}
                  {calendars.map(cal => (
                    <TableRow key={cal.id}>
                      <TableCell className="font-medium">{cal.name}</TableCell>
                      <TableCell>
                        <div className="flex gap-1 flex-wrap">
                          {cal.locations.map(l => <Badge key={l} variant="outline" className="text-[10px]">{l}</Badge>)}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {cal.start_date && cal.end_date ? `${cal.start_date} → ${cal.end_date}` : `Year ${cal.year}`}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-[10px]">
                          {holidays.filter(h => h.calendar_id === cal.id && h.is_active).length} holidays
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={cal.status === 'active' ? 'default' : 'secondary'} className="text-[10px]">
                          {cal.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="w-4 h-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openCalendarDialog(cal)}><Pencil className="w-3.5 h-3.5 mr-2" />Edit</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setSelectedCalendarId(cal.id); setActiveTab('holidays'); }}><Eye className="w-3.5 h-3.5 mr-2" />View Holidays</DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive" onClick={() => setDeactivateConfirm({ type: 'calendar', id: cal.id, name: cal.name })}>
                              <Archive className="w-3.5 h-3.5 mr-2" />Deactivate
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        )}

        {/* ══════ ADMIN: HOLIDAYS TABLE TAB ══════ */}
        {isAdmin && (
          <TabsContent value="holidays" className="space-y-4">
            <div className="flex justify-between items-center gap-3">
              <div className="flex gap-2 items-center flex-1">
                <div className="relative flex-1 max-w-xs">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search holidays..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-9" />
                </div>
                <Select value={selectedCalendarId} onValueChange={setSelectedCalendarId}>
                  <SelectTrigger className="w-[180px]"><SelectValue placeholder="All Calendars" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Calendars</SelectItem>
                    {calendars.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2">
                {selectedHolidays.size > 0 && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="gap-2">Bulk ({selectedHolidays.size})</Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={bulkDeactivate}><Archive className="w-3.5 h-3.5 mr-2" />Deactivate Selected</DropdownMenuItem>
                      {CLASSIFICATIONS.map(cl => (
                        <DropdownMenuItem key={cl.value} onClick={() => bulkChangeClassification(cl.value)}>Change to {cl.label}</DropdownMenuItem>
                      ))}
                      {calendars.map(c => (
                        <DropdownMenuItem key={c.id} onClick={() => bulkMoveCalendar(c.id)}>Move to {c.name}</DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
                <Button variant="outline" onClick={exportCSV} className="gap-2"><Download className="w-4 h-4" />Export</Button>
                <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="gap-2"><Upload className="w-4 h-4" />Import</Button>
                <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
                <Button onClick={() => openHolidayDialog()} className="gap-2"><Plus className="w-4 h-4" />Add Holiday</Button>
              </div>
            </div>

            <div className="rounded-lg border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <input type="checkbox" className="rounded"
                        checked={selectedHolidays.size === filteredHolidays.length && filteredHolidays.length > 0}
                        onChange={e => {
                          if (e.target.checked) setSelectedHolidays(new Set(filteredHolidays.map(h => h.id)));
                          else setSelectedHolidays(new Set());
                        }}
                      />
                    </TableHead>
                    <TableHead>Holiday</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Calendar</TableHead>
                    <TableHead>Paid</TableHead>
                    <TableHead>Half Day</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[80px]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredHolidays.length === 0 && (
                    <TableRow><TableCell colSpan={9} className="text-center text-sm text-muted-foreground py-8">No holidays found</TableCell></TableRow>
                  )}
                  {filteredHolidays.map(h => {
                    const cal = calendars.find(c => c.id === h.calendar_id);
                    return (
                      <TableRow key={h.id} className={!h.is_active ? 'opacity-50' : ''}>
                        <TableCell>
                          <input type="checkbox" className="rounded" checked={selectedHolidays.has(h.id)}
                            onChange={e => {
                              const next = new Set(selectedHolidays);
                              e.target.checked ? next.add(h.id) : next.delete(h.id);
                              setSelectedHolidays(next);
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-sm">{h.name}</p>
                            {h.description && <p className="text-xs text-muted-foreground truncate max-w-[200px]">{h.description}</p>}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">
                          {format(new Date(h.date + 'T00:00:00'), 'dd MMM yyyy')}
                          <span className="text-muted-foreground text-xs ml-1">
                            ({format(new Date(h.date + 'T00:00:00'), 'EEE')})
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={classificationBadge(h.classification) + ' text-[10px]'}>{h.classification}</Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{cal?.name || '—'}</TableCell>
                        <TableCell>{h.is_paid ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : '—'}</TableCell>
                        <TableCell className="text-sm">{h.is_half_day ? (h.half_day_part === 'first_half' ? '1st Half' : '2nd Half') : '—'}</TableCell>
                        <TableCell>
                          <Badge variant={h.is_active ? 'default' : 'secondary'} className="text-[10px]">{h.is_active ? 'Active' : 'Inactive'}</Badge>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="w-4 h-4" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openHolidayDialog(h)}><Pencil className="w-3.5 h-3.5 mr-2" />Edit</DropdownMenuItem>
                              <DropdownMenuItem className="text-destructive" onClick={() => setDeactivateConfirm({ type: 'holiday', id: h.id, name: h.name })}>
                                <Archive className="w-3.5 h-3.5 mr-2" />{h.is_active ? 'Deactivate' : 'Already Inactive'}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        )}

        {/* ══════ LIST VIEW (Employee/Manager) ══════ */}
        <TabsContent value="list" className="space-y-4">
          <div className="flex gap-2 items-center">
            <Select value={selectedCalendarId} onValueChange={setSelectedCalendarId}>
              <SelectTrigger className="w-[200px]"><SelectValue placeholder="All Calendars" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Calendars</SelectItem>
                {calendars.filter(c => c.status === 'active').map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-9" />
            </div>
          </div>

          {(() => {
            const byMonth: Record<string, Holiday[]> = {};
            activeHolidays.forEach(h => {
              const month = format(new Date(h.date + 'T00:00:00'), 'MMMM');
              (byMonth[month] = byMonth[month] || []).push(h);
            });
            if (Object.keys(byMonth).length === 0) {
              return <Card className="border-dashed"><CardContent className="p-8 text-center text-sm text-muted-foreground">No holidays for {year}</CardContent></Card>;
            }
            return Object.entries(byMonth).map(([month, hols]) => (
              <div key={month}>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">{month}</h3>
                <div className="space-y-2">
                  {hols.map(h => {
                    const cal = calendars.find(c => c.id === h.calendar_id);
                    return (
                      <Card key={h.id} className="border-border">
                        <CardContent className="p-3 flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-lg bg-primary/5 flex flex-col items-center justify-center">
                              <span className="text-lg font-bold text-primary leading-none">{new Date(h.date + 'T00:00:00').getDate()}</span>
                              <span className="text-[9px] text-muted-foreground">{format(new Date(h.date + 'T00:00:00'), 'EEE')}</span>
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-foreground">{h.name}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <Badge variant="outline" className={classificationBadge(h.classification) + ' text-[9px]'}>{h.classification}</Badge>
                                {h.is_optional && <Badge variant="outline" className="text-[9px]">Optional</Badge>}
                                {h.is_half_day && <Badge variant="outline" className="text-[9px]">{h.half_day_part === 'first_half' ? '1st Half' : '2nd Half'}</Badge>}
                                {!h.is_paid && <Badge variant="outline" className="text-[9px] bg-muted">Unpaid</Badge>}
                                {cal && <Badge variant="outline" className="text-[9px]">{cal.name}</Badge>}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            ));
          })()}
        </TabsContent>

        {/* ══════ CALENDAR VIEW ══════ */}
        <TabsContent value="calendar" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={() => setCalendarMonth(subMonths(calendarMonth, 1))}><ChevronLeft className="w-4 h-4" /></Button>
              <h3 className="text-lg font-semibold min-w-[160px] text-center">{format(calendarMonth, 'MMMM yyyy')}</h3>
              <Button variant="outline" size="icon" onClick={() => setCalendarMonth(addMonths(calendarMonth, 1))}><ChevronRight className="w-4 h-4" /></Button>
            </div>
            <Select value={selectedCalendarId} onValueChange={setSelectedCalendarId}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="All Calendars" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Calendars</SelectItem>
                {calendars.filter(c => c.status === 'active').map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-lg border border-border overflow-hidden">
            <div className="grid grid-cols-7 bg-muted/50">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                <div key={d} className="p-2 text-center text-xs font-medium text-muted-foreground border-b border-border">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {Array.from({ length: startDayOfWeek }).map((_, i) => (
                <div key={`empty-${i}`} className="min-h-[90px] border-b border-r border-border bg-muted/20" />
              ))}
              {daysInMonth.map(day => {
                const dayHolidays = holidaysInMonth.filter(h => isSameDay(new Date(h.date + 'T00:00:00'), day));
                const isToday = isSameDay(day, new Date());
                return (
                  <div key={day.toISOString()} className={`min-h-[90px] border-b border-r border-border p-1.5 ${isToday ? 'bg-primary/5' : ''}`}>
                    <span className={`text-xs font-medium ${isToday ? 'bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center' : 'text-muted-foreground'}`}>
                      {day.getDate()}
                    </span>
                    <div className="mt-1 space-y-0.5">
                      {dayHolidays.map(h => (
                        <div key={h.id} className={`text-[10px] px-1.5 py-0.5 rounded truncate ${classificationBadge(h.classification)}`} title={h.name}>
                          {h.name}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* ══════ CALENDAR DIALOG ══════ */}
      <Dialog open={calendarDialogOpen} onOpenChange={setCalendarDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingCalendar ? 'Edit Calendar' : 'New Holiday Calendar'}</DialogTitle>
            <DialogDescription>Create or edit a holiday calendar for specific locations.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Calendar Name *</Label>
              <Input value={calForm.name} onChange={e => setCalForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g., India - HQ" />
            </div>
            <div className="space-y-1.5">
              <Label>Locations * (comma-separated)</Label>
              <Input value={calForm.locations} onChange={e => setCalForm(f => ({ ...f, locations: e.target.value }))} placeholder="e.g., India, Mumbai" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Year</Label>
                <Input type="number" value={calForm.year} onChange={e => setCalForm(f => ({ ...f, year: parseInt(e.target.value) }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Start Date</Label>
                <Input type="date" value={calForm.start_date} onChange={e => setCalForm(f => ({ ...f, start_date: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>End Date</Label>
                <Input type="date" value={calForm.end_date} onChange={e => setCalForm(f => ({ ...f, end_date: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={calForm.status} onValueChange={v => setCalForm(f => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea value={calForm.notes} onChange={e => setCalForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCalendarDialogOpen(false)}>Cancel</Button>
            <Button onClick={saveCalendar} disabled={saving}>{saving ? 'Saving...' : editingCalendar ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ══════ HOLIDAY DIALOG ══════ */}
      <Dialog open={holidayDialogOpen} onOpenChange={setHolidayDialogOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingHoliday ? 'Edit Holiday' : 'Add Holiday'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Holiday Name *</Label>
              <Input value={holForm.name} onChange={e => setHolForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Date *</Label>
                <Input type="date" value={holForm.date} onChange={e => setHolForm(f => ({ ...f, date: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>End Date (multi-day)</Label>
                <Input type="date" value={holForm.end_date} onChange={e => setHolForm(f => ({ ...f, end_date: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Classification *</Label>
                <Select value={holForm.classification} onValueChange={v => setHolForm(f => ({ ...f, classification: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CLASSIFICATIONS.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Calendar</Label>
                <Select value={holForm.calendar_id} onValueChange={v => setHolForm(f => ({ ...f, calendar_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select calendar" /></SelectTrigger>
                  <SelectContent>
                    {calendars.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={holForm.description} onChange={e => setHolForm(f => ({ ...f, description: e.target.value }))} rows={2} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center justify-between">
                <Label>Paid Holiday</Label>
                <Switch checked={holForm.is_paid} onCheckedChange={v => setHolForm(f => ({ ...f, is_paid: v }))} />
              </div>
              <div className="flex items-center justify-between">
                <Label>Optional</Label>
                <Switch checked={holForm.is_optional} onCheckedChange={v => setHolForm(f => ({ ...f, is_optional: v }))} />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Label>Half Day</Label>
              <Switch checked={holForm.is_half_day} onCheckedChange={v => setHolForm(f => ({ ...f, is_half_day: v }))} />
            </div>
            {holForm.is_half_day && (
              <Select value={holForm.half_day_part} onValueChange={v => setHolForm(f => ({ ...f, half_day_part: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="first_half">First Half</SelectItem>
                  <SelectItem value="second_half">Second Half</SelectItem>
                </SelectContent>
              </Select>
            )}
            <div className="border-t border-border pt-3 space-y-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase">Payroll & Compliance</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center justify-between">
                  <Label className="text-sm">Affects Comp Off</Label>
                  <Switch checked={holForm.affects_comp_off} onCheckedChange={v => setHolForm(f => ({ ...f, affects_comp_off: v }))} />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-sm">Affects Overtime</Label>
                  <Switch checked={holForm.affects_overtime} onCheckedChange={v => setHolForm(f => ({ ...f, affects_overtime: v }))} />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-sm">Custom Payroll Multiplier</Label>
                <Switch checked={holForm.affects_payroll_multiplier} onCheckedChange={v => setHolForm(f => ({ ...f, affects_payroll_multiplier: v }))} />
              </div>
              {holForm.affects_payroll_multiplier && (
                <Input type="number" step="0.1" value={holForm.payroll_multiplier} onChange={e => setHolForm(f => ({ ...f, payroll_multiplier: parseFloat(e.target.value) }))} />
              )}
            </div>
            <div className="border-t border-border pt-3 space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm">Email Reminder</Label>
                <Switch checked={holForm.reminder_enabled} onCheckedChange={v => setHolForm(f => ({ ...f, reminder_enabled: v }))} />
              </div>
              {holForm.reminder_enabled && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Days before holiday</Label>
                  <Input type="number" min={1} value={holForm.reminder_days_before} onChange={e => setHolForm(f => ({ ...f, reminder_days_before: parseInt(e.target.value) }))} />
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setHolidayDialogOpen(false)}>Cancel</Button>
            <Button onClick={saveHoliday} disabled={saving}>{saving ? 'Saving...' : editingHoliday ? 'Update' : 'Add Holiday'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ══════ IMPORT DIALOG ══════ */}
      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Import Holidays from CSV</DialogTitle>
            <DialogDescription>Required columns: CalendarName, HolidayName, Date (YYYY-MM-DD), Type. Optional: IsPaid, HalfDay</DialogDescription>
          </DialogHeader>
          {importErrors.length > 0 && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 space-y-1">
              <p className="text-sm font-medium text-destructive flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" />Validation Errors</p>
              {importErrors.map((err, i) => <p key={i} className="text-xs text-destructive/80">{err}</p>)}
            </div>
          )}
          {importData.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">{importData.length} valid row(s) ready to import</p>
              <div className="max-h-[200px] overflow-auto border border-border rounded">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Name</TableHead>
                      <TableHead className="text-xs">Date</TableHead>
                      <TableHead className="text-xs">Type</TableHead>
                      <TableHead className="text-xs">Calendar</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {importData.slice(0, 20).map((row, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-xs">{row.holidayname}</TableCell>
                        <TableCell className="text-xs">{row.date}</TableCell>
                        <TableCell className="text-xs">{row.type}</TableCell>
                        <TableCell className="text-xs">{row.calendarname}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportDialogOpen(false)}>Cancel</Button>
            <Button onClick={executeImport} disabled={saving || importData.length === 0}>
              {saving ? 'Importing...' : `Import ${importData.length} Holidays`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ══════ DEACTIVATE CONFIRM ══════ */}
      <AlertDialog open={!!deactivateConfirm} onOpenChange={() => setDeactivateConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate {deactivateConfirm?.type === 'calendar' ? 'Calendar' : 'Holiday'}?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deactivateConfirm?.name}" will be deactivated (soft-deleted). It can be reactivated later. This action is audit-logged.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeactivate} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Deactivate</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
