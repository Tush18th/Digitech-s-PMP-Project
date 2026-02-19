import { useState, useEffect } from 'react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, Plus, Loader2, Settings, Pencil } from 'lucide-react';
import { toast } from 'sonner';

interface WorkCalendar {
  id: string;
  name: string;
  is_default: boolean;
  is_active: boolean;
  year_type: string;
  week_start_day: number;
  weekend_type: string;
  fixed_weekends: number[];
  half_day_enabled: boolean;
  half_day_weekday: number | null;
  applicable_locations: string[];
  applicable_departments: string[];
}

const dayNames = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function WorkCalendarSettings() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole('admin') || hasRole('manager');
  const [calendars, setCalendars] = useState<WorkCalendar[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      // Mock data
      await new Promise(resolve => setTimeout(resolve, 600));
      const mockCalendars: WorkCalendar[] = [
        {
          id: '1', name: 'General Shift', is_default: true, is_active: true, year_type: 'calendar', week_start_day: 1, weekend_type: 'fixed', fixed_weekends: [6, 0], half_day_enabled: false, half_day_weekday: null, applicable_locations: ['Head Office'], applicable_departments: ['All']
        },
        {
          id: '2', name: 'US Shift', is_default: false, is_active: true, year_type: 'calendar', week_start_day: 1, weekend_type: 'fixed', fixed_weekends: [6, 0], half_day_enabled: false, half_day_weekday: null, applicable_locations: ['US Office'], applicable_departments: ['US Sales']
        }
      ];
      setCalendars(mockCalendars);
      setLoading(false);
    };
    fetch();
  }, []);

  if (!isAdmin) return <div className="p-6 text-muted-foreground">Admin access required.</div>;
  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="p-6 space-y-6 max-w-[1200px] mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Work Calendars</h1>
          <p className="text-sm text-muted-foreground mt-1">Configure organizational work calendars and week structures</p>
        </div>
      </div>

      <div className="grid gap-4">
        {calendars.map(cal => (
          <Card key={cal.id} className="border-border">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-foreground">{cal.name}</h3>
                    {cal.is_default && <Badge variant="outline" className="text-[9px] bg-primary/10 text-primary border-primary/20">Default</Badge>}
                    <Badge variant="outline" className="text-[9px]">{cal.is_active ? 'Active' : 'Inactive'}</Badge>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm">
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Year Type</p>
                      <p className="font-medium text-foreground capitalize">{cal.year_type}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Week Starts</p>
                      <p className="font-medium text-foreground">{dayNames[cal.week_start_day]}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Weekend Pattern</p>
                      <p className="font-medium text-foreground capitalize">{cal.weekend_type}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Weekends</p>
                      <p className="font-medium text-foreground">{cal.fixed_weekends?.map(d => dayNames[d]).join(', ') || 'None'}</p>
                    </div>
                  </div>
                  {cal.half_day_enabled && (
                    <p className="text-xs text-muted-foreground mt-2">Half day on {dayNames[cal.half_day_weekday || 0]}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {calendars.length === 0 && (
          <Card className="border-dashed"><CardContent className="p-8 text-center text-sm text-muted-foreground">No calendars configured</CardContent></Card>
        )}
      </div>
    </div>
  );
}
