import { useState, useEffect } from 'react';
import { Bell, Check, X, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
  entity_type: string | null;
  entity_id: string | null;
}

export default function NotificationBell() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0); // Added state for unreadCount

  useEffect(() => {
    if (!user) return;

    // Mock notifications
    setNotifications([
      { id: '1', title: 'New Task', message: 'You have been assigned a new task', read: false, created_at: new Date().toISOString(), type: 'info' },
      { id: '2', title: 'Project Update', message: 'Project X updated', read: true, created_at: new Date(Date.now() - 86400000).toISOString(), type: 'info' }
    ]);
    setUnreadCount(1); // Set initial unread count based on mock data
    setLoading(false); // Stop loading after mock data is set

    // No realtime subscription for mock data
    return () => { };
  }, [user]);

  const markRead = async (id: string) => { // Renamed from markAsRead to markRead to match existing usage
    // Mock mark as read
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllRead = async () => {
    // Mock mark all read
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  const typeColors: Record<string, string> = {
    budget_alert: 'bg-destructive/10 text-destructive',
    warning: 'bg-warning/10 text-warning',
    ai_insight: 'bg-primary/10 text-primary',
    info: 'bg-muted text-muted-foreground',
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-8 w-8">
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[9px] flex items-center justify-center font-bold">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[360px] p-0" align="end">
        <div className="flex items-center justify-between p-3 border-b border-border">
          <span className="text-sm font-medium">Notifications</span>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" onClick={markAllRead} className="text-xs h-6">
              Mark all read
            </Button>
          )}
        </div>
        <div className="max-h-[360px] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            </div>
          ) : notifications.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No notifications</p>
          ) : (
            notifications.map(n => (
              <div
                key={n.id}
                className={`p-3 border-b border-border last:border-0 hover:bg-muted/30 transition-colors cursor-pointer ${!n.is_read ? 'bg-primary/5' : ''}`}
                onClick={() => !n.is_read && markRead(n.id)}
              >
                <div className="flex items-start gap-2">
                  <Badge variant="outline" className={`text-[9px] shrink-0 mt-0.5 ${typeColors[n.type] || ''}`}>
                    {n.type.replace('_', ' ')}
                  </Badge>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{n.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                    <p className="text-[10px] text-muted-foreground/60 mt-1">
                      {new Date(n.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  {!n.is_read && <div className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1" />}
                </div>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
