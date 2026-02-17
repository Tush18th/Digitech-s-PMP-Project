import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ShiftCalendar from '@/components/shift/ShiftCalendar';
import ShiftSwapManager from '@/components/shift/ShiftSwapManager';
import { useAuth } from '@/hooks/useAuth';

export default function MyShifts() {
  const { hasRole } = useAuth();
  const isManager = hasRole('manager') || hasRole('admin');

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-heading font-bold text-foreground">My Shifts</h1>
        <p className="text-sm text-muted-foreground mt-1">View your scheduled shifts and request swaps</p>
      </div>

      <Tabs defaultValue="calendar" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="calendar">Calendar</TabsTrigger>
          <TabsTrigger value="swaps">Swap Requests</TabsTrigger>
          {isManager && <TabsTrigger value="pending">Pending Approvals</TabsTrigger>}
        </TabsList>

        <TabsContent value="calendar">
          <ShiftCalendar />
        </TabsContent>

        <TabsContent value="swaps">
          <ShiftSwapManager />
        </TabsContent>

        {isManager && (
          <TabsContent value="pending">
            <ShiftSwapManager />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
