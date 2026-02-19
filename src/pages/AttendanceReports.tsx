import { useState, useEffect, useCallback } from 'react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  Loader2, Download, BarChart3, Clock, AlertTriangle, TrendingUp,
  CalendarCheck, Coffee, Users,
} from 'lucide-react';

interface SummaryRow {
  employee_id: string;
  full_name: string;
  total_days: number;
  present_days: number;
  half_days: number;
  absent_days: number;
  total_hours: number;
  overtime_hours: number;
  late_count: number;
  early_exit_count: number;
}

interface BreakSummary {
  break_type: string;
  total_breaks: number;
  total_minutes: number;
  paid_minutes: number;
  unpaid_minutes: number;
}

export default function AttendanceReports() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole('admin') || hasRole('manager');
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(); d.setDate(1);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [summaryData, setSummaryData] = useState<SummaryRow[]>([]);
  const [breakData, setBreakData] = useState<BreakSummary[]>([]);
  const [overtimeData, setOvertimeData] = useState<any[]>([]);

  const fetchReports = useCallback(async () => {
    setLoading(true);

    // Mock Attendance Data
    const mockSummary: SummaryRow[] = [
      {
        employee_id: '1',
        full_name: 'John Doe',
        total_days: 22,
        present_days: 20,
        half_days: 1,
        absent_days: 1,
        total_hours: 176,
        overtime_hours: 12,
        late_count: 2,
        early_exit_count: 0
      },
      {
        employee_id: '2',
        full_name: 'Jane Smith',
        total_days: 22,
        present_days: 22,
        half_days: 0,
        absent_days: 0,
        total_hours: 185,
        overtime_hours: 9,
        late_count: 0,
        early_exit_count: 1
      },
      {
        employee_id: '3',
        full_name: 'Mike Johnson',
        total_days: 22,
        present_days: 18,
        half_days: 0,
        absent_days: 4,
        total_hours: 144,
        overtime_hours: 0,
        late_count: 5,
        early_exit_count: 2
      }
    ];

    setSummaryData(mockSummary.sort((a, b) => b.total_hours - a.total_hours));

    // Mock Break Data
    const mockBreaks: BreakSummary[] = [
      { break_type: 'Lunch', total_breaks: 45, total_minutes: 2700, paid_minutes: 0, unpaid_minutes: 2700 },
      { break_type: 'Coffee', total_breaks: 120, total_minutes: 1800, paid_minutes: 1800, unpaid_minutes: 0 },
      { break_type: 'Short Break', total_breaks: 60, total_minutes: 600, paid_minutes: 600, unpaid_minutes: 0 }
    ];
    setBreakData(mockBreaks);

    // Mock Overtime Data
    const mockOvertime: any[] = [
      {
        id: 'ot-1',
        period_date: new Date(Date.now() - 86400000).toISOString(),
        period_type: 'daily',
        regular_hours: 8,
        overtime_hours: 2.5,
        multiplier_applied: 1.5,
        payout_type: 'paid_out',
        status: 'approved'
      },
      {
        id: 'ot-2',
        period_date: new Date(Date.now() - 86400000 * 3).toISOString(),
        period_type: 'daily',
        regular_hours: 8,
        overtime_hours: 1.0,
        multiplier_applied: 1.5,
        payout_type: 'banked',
        status: 'approved'
      }
    ];
    setOvertimeData(mockOvertime);

    setLoading(false);
  }, [startDate, endDate]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const exportCSV = (data: any[], filename: string) => {
    if (!data.length) { toast.error('No data to export'); return; }
    const keys = Object.keys(data[0]);
    const csv = [keys.join(','), ...data.map(row => keys.map(k => `"${row[k] ?? ''}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${filename}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported');
  };

  // Summary stats
  const totalEmployees = summaryData.length;
  const totalHours = summaryData.reduce((s, r) => s + r.total_hours, 0);
  const totalOT = summaryData.reduce((s, r) => s + r.overtime_hours, 0);
  const totalLate = summaryData.reduce((s, r) => s + r.late_count, 0);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Attendance Reports</h1>
          <p className="text-muted-foreground text-sm mt-1">Analytics, summaries & exports</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-end gap-3 mb-6">
        <div className="space-y-1"><Label className="text-xs">From</Label><Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-40" /></div>
        <div className="space-y-1"><Label className="text-xs">To</Label><Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-40" /></div>
        <Button variant="outline" size="sm" onClick={fetchReports} disabled={loading}>
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Refresh'}
        </Button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="p-4 rounded-lg border border-border bg-card">
          <Users className="w-5 h-5 text-primary mb-2" />
          <p className="text-2xl font-heading font-bold">{totalEmployees}</p>
          <p className="text-xs text-muted-foreground">Employees</p>
        </div>
        <div className="p-4 rounded-lg border border-border bg-card">
          <Clock className="w-5 h-5 text-success mb-2" />
          <p className="text-2xl font-heading font-bold">{totalHours.toFixed(0)}h</p>
          <p className="text-xs text-muted-foreground">Total Hours</p>
        </div>
        <div className="p-4 rounded-lg border border-border bg-card">
          <TrendingUp className="w-5 h-5 text-accent mb-2" />
          <p className="text-2xl font-heading font-bold">{totalOT.toFixed(1)}h</p>
          <p className="text-xs text-muted-foreground">Overtime</p>
        </div>
        <div className="p-4 rounded-lg border border-border bg-card">
          <AlertTriangle className="w-5 h-5 text-warning mb-2" />
          <p className="text-2xl font-heading font-bold">{totalLate}</p>
          <p className="text-xs text-muted-foreground">Late Arrivals</p>
        </div>
      </div>

      <Tabs defaultValue="summary">
        <TabsList className="mb-4">
          <TabsTrigger value="summary"><CalendarCheck className="w-3.5 h-3.5 mr-1.5" />Summary</TabsTrigger>
          <TabsTrigger value="overtime"><TrendingUp className="w-3.5 h-3.5 mr-1.5" />Overtime</TabsTrigger>
          <TabsTrigger value="breaks"><Coffee className="w-3.5 h-3.5 mr-1.5" />Breaks</TabsTrigger>
        </TabsList>

        {/* Summary Tab */}
        <TabsContent value="summary">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div><CardTitle>Attendance Summary</CardTitle><CardDescription>Per-employee attendance breakdown</CardDescription></div>
                <Button variant="outline" size="sm" onClick={() => exportCSV(summaryData, `attendance-summary-${startDate}-${endDate}`)} className="gap-1.5"><Download className="w-3.5 h-3.5" />CSV</Button>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="py-8 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
              ) : summaryData.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No data for selected period</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Employee</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-muted-foreground">Days</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-muted-foreground">Present</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-muted-foreground">Half</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-muted-foreground">Absent</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-muted-foreground">Hours</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-muted-foreground">OT</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-muted-foreground">Late</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-muted-foreground">Early</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {summaryData.map(row => (
                        <tr key={row.employee_id}>
                          <td className="py-2.5 px-3 font-medium">{row.full_name}</td>
                          <td className="py-2.5 px-2 text-center">{row.total_days}</td>
                          <td className="py-2.5 px-2 text-center"><Badge variant="outline" className="bg-success/10 text-success text-[10px]">{row.present_days}</Badge></td>
                          <td className="py-2.5 px-2 text-center">{row.half_days || '—'}</td>
                          <td className="py-2.5 px-2 text-center">{row.absent_days ? <Badge variant="outline" className="bg-destructive/10 text-destructive text-[10px]">{row.absent_days}</Badge> : '—'}</td>
                          <td className="py-2.5 px-2 text-center font-medium">{row.total_hours.toFixed(1)}</td>
                          <td className="py-2.5 px-2 text-center text-accent">{row.overtime_hours > 0 ? `+${row.overtime_hours.toFixed(1)}` : '—'}</td>
                          <td className="py-2.5 px-2 text-center">{row.late_count || '—'}</td>
                          <td className="py-2.5 px-2 text-center">{row.early_exit_count || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Overtime Tab */}
        <TabsContent value="overtime">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div><CardTitle>Overtime Report</CardTitle><CardDescription>Daily/weekly/monthly overtime records</CardDescription></div>
                <Button variant="outline" size="sm" onClick={() => exportCSV(overtimeData, `overtime-${startDate}-${endDate}`)} className="gap-1.5"><Download className="w-3.5 h-3.5" />CSV</Button>
              </div>
            </CardHeader>
            <CardContent>
              {overtimeData.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No overtime records</p>
              ) : (
                <div className="divide-y divide-border">
                  {overtimeData.map((r: any) => (
                    <div key={r.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="text-sm font-medium">{new Date(r.period_date).toLocaleDateString()}</p>
                        <p className="text-xs text-muted-foreground">{r.period_type} · Regular: {r.regular_hours}h</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-accent">+{r.overtime_hours}h</p>
                        <p className="text-xs text-muted-foreground">{r.multiplier_applied}x · {r.payout_type.replace('_', ' ')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Breaks Tab */}
        <TabsContent value="breaks">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div><CardTitle>Break Analysis</CardTitle><CardDescription>Break usage by type</CardDescription></div>
                <Button variant="outline" size="sm" onClick={() => exportCSV(breakData, `breaks-${startDate}-${endDate}`)} className="gap-1.5"><Download className="w-3.5 h-3.5" />CSV</Button>
              </div>
            </CardHeader>
            <CardContent>
              {breakData.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No break data</p>
              ) : (
                <div className="grid gap-4">
                  {breakData.map(b => (
                    <div key={b.break_type} className="flex items-center justify-between p-4 rounded-lg border border-border">
                      <div className="flex items-center gap-3">
                        <Coffee className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{b.break_type}</p>
                          <p className="text-xs text-muted-foreground">{b.total_breaks} breaks taken</p>
                        </div>
                      </div>
                      <div className="flex gap-4 text-sm">
                        <div className="text-center">
                          <p className="font-medium">{b.total_minutes}m</p>
                          <p className="text-[10px] text-muted-foreground">Total</p>
                        </div>
                        <div className="text-center">
                          <p className="font-medium text-success">{b.paid_minutes}m</p>
                          <p className="text-[10px] text-muted-foreground">Paid</p>
                        </div>
                        <div className="text-center">
                          <p className="font-medium text-destructive">{b.unpaid_minutes}m</p>
                          <p className="text-[10px] text-muted-foreground">Unpaid</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
