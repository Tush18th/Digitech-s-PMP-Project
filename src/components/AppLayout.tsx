import { Outlet } from 'react-router-dom';
import AppSidebar from '@/components/AppSidebar';
import TopBar from '@/components/TopBar';
import ActiveTimerBar from '@/components/ActiveTimerBar';
import CheckInOverlay from '@/components/CheckInOverlay';
import { useAttendance } from '@/hooks/useAttendance';

export default function AppLayout() {
  const { isCheckedIn, isLoading } = useAttendance();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <AppSidebar />
      <div className="flex-1 flex flex-col overflow-hidden relative">
        <TopBar />
        <ActiveTimerBar />
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          <Outlet />
        </main>

        {/* Check-in gate: blocks all content until user checks in */}
        {!isCheckedIn && <CheckInOverlay />}
      </div>
    </div>
  );
}
