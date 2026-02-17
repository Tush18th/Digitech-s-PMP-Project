import { NavLink, useLocation } from 'react-router-dom';
import digitechLogo from '@/assets/18th-digitech-logo.png';
import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Clock,
  BarChart3,
  Users,
  CalendarCheck,
  Shield,
  CheckCircle2,
  ScrollText,
  GanttChart,
  BookOpen,
  Briefcase,
  Building2,
  Contact,
  FileText,
  MoreHorizontal,
  TreePalm,
  CalendarHeart,
  Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useState, useRef, useEffect } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface NavItem {
  to: string;
  icon: LucideIcon;
  label: string;
  show: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export default function AppSidebar() {
  const location = useLocation();
  const { hasRole, roles } = useAuth();
  const [showMore, setShowMore] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  const isAdmin = hasRole('admin');
  const isManager = hasRole('admin') || hasRole('manager');
  const isClient = roles.length === 1 && roles[0] === 'client';

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setShowMore(false);
    };
    if (showMore) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showMore]);

  useEffect(() => { setShowMore(false); }, [location.pathname]);

  /* ── Primary (always visible in icon rail) ── */
  const primaryNav: NavItem[] = [
    { to: '/', icon: LayoutDashboard, label: 'Home', show: true },
    { to: '/projects', icon: FolderKanban, label: 'Projects', show: true },
    { to: '/tasks', icon: CheckSquare, label: 'My Tasks', show: !isClient },
    { to: '/attendance', icon: CalendarCheck, label: 'Attendance', show: !isClient },
    { to: '/time-logs', icon: Clock, label: 'Time Logs', show: !isClient },
    { to: '/leave', icon: TreePalm, label: 'Leave', show: !isClient },
    { to: '/approvals', icon: CheckCircle2, label: 'Approvals', show: isManager },
    { to: '/reports', icon: BarChart3, label: 'Reports', show: true },
  ];

  /* ── Secondary (grouped in More flyout) ── */
  const secondaryGroups: NavGroup[] = [
    {
      title: 'Finance',
      items: [
        { to: '/invoices', icon: FileText, label: 'Invoices', show: isManager },
        { to: '/clients', icon: Building2, label: 'Clients', show: isManager },
        { to: '/portfolios', icon: Briefcase, label: 'Portfolios', show: isManager },
        { to: '/portfolio', icon: GanttChart, label: 'Timeline', show: isManager },
        { to: '/resource-capacity', icon: Users, label: 'Capacity', show: isManager },
      ],
    },
    {
      title: 'Attendance',
      items: [
        { to: '/attendance/overtime', icon: Clock, label: 'Overtime', show: !isClient },
        { to: '/attendance/on-duty', icon: Briefcase, label: 'On Duty', show: !isClient },
        { to: '/attendance/regularization', icon: CheckSquare, label: 'Regularize', show: !isClient },
        { to: '/attendance/reports', icon: CalendarCheck, label: 'Att. Reports', show: isManager },
        { to: '/attendance/payroll', icon: Clock, label: 'Payroll', show: isAdmin },
      ],
    },
    {
      title: 'Shifts & Calendar',
      items: [
        { to: '/my-shifts', icon: Clock, label: 'My Shifts', show: !isClient },
        { to: '/shifts', icon: Settings, label: 'Shift Config', show: isAdmin },
        { to: '/holidays', icon: CalendarHeart, label: 'Holidays', show: true },
        { to: '/work-calendar', icon: CalendarCheck, label: 'Work Calendar', show: isAdmin },
        { to: '/leave/settings', icon: TreePalm, label: 'Leave Config', show: isAdmin },
      ],
    },
    {
      title: 'People',
      items: [
        { to: '/team', icon: Users, label: 'My Team', show: !isClient },
        { to: '/teams', icon: Users, label: 'Teams', show: isManager },
        { to: '/user-directory', icon: Contact, label: 'Directory', show: isManager },
        { to: '/roles', icon: Shield, label: 'Roles', show: isAdmin },
      ],
    },
    {
      title: 'System',
      items: [
        { to: '/audit-logs', icon: ScrollText, label: 'Audit Logs', show: isAdmin },
        { to: '/organization', icon: Building2, label: 'Organization', show: isAdmin },
        { to: '/seed-data', icon: BarChart3, label: 'Seed Data', show: isAdmin },
        { to: '/features', icon: BookOpen, label: 'Features CMS', show: true },
      ],
    },
  ];

  const allSecondaryItems = secondaryGroups.flatMap(g => g.items);
  const isSecondaryActive = allSecondaryItems.some(
    item => item.show && location.pathname.startsWith(item.to)
  );

  const isActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  const renderNavItem = (item: NavItem) => {
    const active = isActive(item.to);
    return (
      <Tooltip key={item.to} delayDuration={400}>
        <TooltipTrigger asChild>
          <NavLink
            to={item.to}
            className={cn(
              'flex flex-col items-center gap-0.5 px-1 py-2 rounded-md text-[10px] font-medium transition-all duration-150 w-full',
              active
                ? 'bg-sidebar-accent text-sidebar-primary'
                : 'text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-foreground'
            )}
          >
            <item.icon
              className={cn('w-[18px] h-[18px] shrink-0', active && 'text-sidebar-primary')}
              strokeWidth={active ? 2.2 : 1.8}
            />
            <span className="truncate max-w-full leading-tight">{item.label}</span>
          </NavLink>
        </TooltipTrigger>
        <TooltipContent side="right" className="text-xs font-medium">
          {item.label}
        </TooltipContent>
      </Tooltip>
    );
  };

  return (
    <aside className="w-[68px] h-screen flex flex-col bg-sidebar border-r border-sidebar-border shrink-0 relative">
      {/* Logo */}
      <div className="h-14 flex items-center justify-center border-b border-sidebar-border shrink-0">
        <img src={digitechLogo} alt="18th Digitech" className="h-7 w-auto" />
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 py-1.5 px-1 space-y-0.5 overflow-y-auto scrollbar-thin">
        {primaryNav.filter(i => i.show).map(renderNavItem)}
      </nav>

      {/* More toggle */}
      <div className="px-1 pb-2 pt-1 border-t border-sidebar-border shrink-0" ref={moreRef}>
        <Tooltip delayDuration={400}>
          <TooltipTrigger asChild>
            <button
              onClick={() => setShowMore(!showMore)}
              className={cn(
                'flex flex-col items-center gap-0.5 px-1 py-2 rounded-md text-[10px] font-medium transition-all w-full',
                showMore || isSecondaryActive
                  ? 'bg-sidebar-accent text-sidebar-primary'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent/50'
              )}
            >
              <MoreHorizontal className="w-[18px] h-[18px]" strokeWidth={1.8} />
              <span>More</span>
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" className="text-xs font-medium">
            More modules
          </TooltipContent>
        </Tooltip>

        {/* Grouped flyout */}
        {showMore && (
          <div className="absolute left-[68px] bottom-0 w-[230px] max-h-[80vh] bg-popover border border-border rounded-tr-xl rounded-br-xl shadow-xl overflow-y-auto scrollbar-thin z-50">
            <div className="p-2">
              {secondaryGroups.map(group => {
                const visible = group.items.filter(i => i.show);
                if (visible.length === 0) return null;
                return (
                  <div key={group.title} className="mb-1">
                    <p className="px-2.5 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {group.title}
                    </p>
                    {visible.map(item => {
                      const active = isActive(item.to);
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          className={cn(
                            'flex items-center gap-2.5 px-2.5 py-[7px] rounded-md text-[13px] font-medium transition-all',
                            active
                              ? 'bg-accent text-accent-foreground'
                              : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                          )}
                        >
                          <item.icon
                            className={cn('w-4 h-4 shrink-0', active && 'text-primary')}
                            strokeWidth={active ? 2.2 : 1.8}
                          />
                          {item.label}
                        </NavLink>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
