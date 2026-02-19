import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { LogOut, Timer, Search, UserCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useAttendance } from '@/hooks/useAttendance';
import { formatSessionTime } from '@/lib/formatters';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import NotificationBell from '@/components/NotificationBell';
import CheckoutValidationModal from '@/components/CheckoutValidationModal';
import { cn } from '@/lib/utils';

const topTabs = [
  { label: 'My Space', to: '/' },
  { label: 'Team', to: '/team' },
  { label: 'Organization', to: '/organization' },
];

export default function TopBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, signOut } = useAuth();
  const { isCheckedIn, checkInTime, checkOut } = useAttendance();
  const [sessionDuration, setSessionDuration] = useState('00:00:00');
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);

  useEffect(() => {
    if (!isCheckedIn || !checkInTime) return;
    const interval = setInterval(() => {
      setSessionDuration(formatSessionTime(Date.now() - new Date(checkInTime).getTime()));
    }, 1000);
    return () => clearInterval(interval);
  }, [isCheckedIn, checkInTime]);

  const handleCheckoutClick = () => setCheckoutModalOpen(true);
  const handleCheckoutConfirmed = (comment: string, pendingTasks: any[]) => checkOut(comment, pendingTasks);

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : '??';

  return (
    <>
      <header className="h-12 border-b border-border flex items-center justify-between px-5 bg-background shrink-0">
        {/* Left: Top-level tabs */}
        <div className="flex items-center gap-1">
          {topTabs.map(tab => {
            const isActive = tab.to === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(tab.to);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={cn(
                  'px-3 py-1.5 rounded-md text-[13px] font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        {/* Center: Search */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted/60 border border-border w-[260px]">
          <Search className="w-3.5 h-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search..."
            className="bg-transparent text-[13px] text-foreground placeholder:text-muted-foreground outline-none w-full"
          />
          <kbd className="text-[10px] text-muted-foreground bg-background px-1.5 py-0.5 rounded border border-border font-mono">⌘K</kbd>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {isCheckedIn && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-success/10 border border-success/20">
              <Timer className="w-3.5 h-3.5 text-success" />
              <span className="text-[11px] font-mono font-medium text-success">{sessionDuration}</span>
            </div>
          )}

          <NotificationBell />

          <button
            onClick={() => navigate('/my-profile')}
            className="hover:opacity-80 transition-opacity"
          >
            <Avatar className="w-8 h-8 border border-border">
              <AvatarImage src={profile?.avatar_url || undefined} />
              <AvatarFallback className="text-[11px] font-semibold bg-primary/10 text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
          </button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleCheckoutClick}
            disabled={!isCheckedIn}
            className="text-[11px] gap-1 text-muted-foreground hover:text-destructive h-8 px-2"
          >
            <LogOut className="w-3.5 h-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={signOut}
            className="text-[11px] gap-1 text-muted-foreground hover:text-destructive h-8 px-2"
          >
            Sign Out
          </Button>
        </div>
      </header>

      <CheckoutValidationModal
        open={checkoutModalOpen}
        onOpenChange={setCheckoutModalOpen}
        onCheckoutConfirmed={handleCheckoutConfirmed}
      />
    </>
  );
}
