import { useState, useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MessageSquare, Clock, Activity, GitBranch, UserCheck, CalendarDays, ArrowDown } from 'lucide-react';

export interface FeedItem {
  id: string;
  type: 'comment' | 'worklog' | 'status_change' | 'assignment_change' | 'date_change' | 'dependency_change';
  timestamp: string;
  actor: string;
  content: string;
  meta?: Record<string, any>;
}

interface ActivityFeedProps {
  items: FeedItem[];
}

const typeConfig: Record<string, { icon: any; label: string; color: string }> = {
  comment: { icon: MessageSquare, label: 'Comment', color: 'bg-primary/10 text-primary' },
  worklog: { icon: Clock, label: 'Worklog', color: 'bg-success/10 text-success' },
  status_change: { icon: Activity, label: 'Status Change', color: 'bg-warning/10 text-warning' },
  assignment_change: { icon: UserCheck, label: 'Assignment', color: 'bg-accent text-accent-foreground' },
  date_change: { icon: CalendarDays, label: 'Date Change', color: 'bg-muted text-muted-foreground' },
  dependency_change: { icon: GitBranch, label: 'Dependency', color: 'bg-primary/10 text-primary' },
};

const approvalColors: Record<string, string> = {
  pending: 'bg-warning/10 text-warning',
  approved: 'bg-success/10 text-success',
  rejected: 'bg-destructive/10 text-destructive',
};

const stopReasonLabels: Record<string, string> = {
  break: 'Break', meeting: 'Meeting', blocked: 'Blocked',
  switched_task: 'Switched Task', end_of_day: 'End of Day',
  personal: 'Personal', other: 'Other',
};

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

type FilterType = 'all' | 'comments' | 'worklog' | 'system';

export default function ActivityFeed({ items }: ActivityFeedProps) {
  const [filter, setFilter] = useState<FilterType>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    if (filter === 'comments') return items.filter(i => i.type === 'comment');
    if (filter === 'worklog') return items.filter(i => i.type === 'worklog');
    return items.filter(i => !['comment', 'worklog'].includes(i.type));
  }, [items, filter]);

  const filterChips: { key: FilterType; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: items.length },
    { key: 'comments', label: 'Comments', count: items.filter(i => i.type === 'comment').length },
    { key: 'worklog', label: 'Worklog', count: items.filter(i => i.type === 'worklog').length },
    { key: 'system', label: 'System', count: items.filter(i => !['comment', 'worklog'].includes(i.type)).length },
  ];

  const scrollToLatest = () => {
    document.getElementById('feed-bottom')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-3">
      {/* Filter chips */}
      <div className="flex items-center gap-2 flex-wrap">
        {filterChips.map(chip => (
          <button
            key={chip.key}
            onClick={() => setFilter(chip.key)}
            className={`text-[11px] px-2.5 py-1 rounded-full border transition-colors ${
              filter === chip.key
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-muted/40 text-muted-foreground border-border hover:border-primary/30'
            }`}
          >
            {chip.label} ({chip.count})
          </button>
        ))}
        <button onClick={scrollToLatest} className="ml-auto text-[10px] text-primary hover:underline flex items-center gap-0.5">
          <ArrowDown className="w-3 h-3" /> Latest
        </button>
      </div>

      {/* Feed items */}
      <div className="space-y-0.5">
        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No activity yet</p>
        ) : filtered.map(item => {
          const config = typeConfig[item.type] || typeConfig.status_change;
          const Icon = config.icon;
          return (
            <div key={`${item.type}-${item.id}`} className="flex gap-3 py-2.5 border-b border-border/40 last:border-0">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${config.color}`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                  <span className="text-xs font-medium text-foreground">{item.actor}</span>
                  <Badge variant="outline" className="text-[8px] capitalize">{config.label}</Badge>
                  <span className="text-[10px] text-muted-foreground ml-auto shrink-0">{formatDateTime(item.timestamp)}</span>
                </div>

                {/* Content based on type */}
                {item.type === 'comment' && (
                  <p className="text-sm text-foreground mt-0.5">{item.content}</p>
                )}

                {item.type === 'worklog' && (
                  <div className="mt-0.5">
                    <p className="text-xs text-foreground">{item.content}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      {item.meta?.stop_reason && (
                        <Badge variant="outline" className="text-[8px]">
                          {stopReasonLabels[item.meta.stop_reason] || item.meta.stop_reason}
                        </Badge>
                      )}
                      {item.meta?.is_billable !== undefined && (
                        <Badge variant="outline" className={`text-[8px] ${item.meta.is_billable ? 'text-success' : 'text-muted-foreground'}`}>
                          {item.meta.is_billable ? 'Billable' : 'Non-billable'}
                        </Badge>
                      )}
                      {item.meta?.approval_status && (
                        <Badge variant="outline" className={`text-[8px] ${approvalColors[item.meta.approval_status] || ''}`}>
                          {item.meta.approval_status}
                        </Badge>
                      )}
                    </div>
                    {item.meta?.stop_comment && (
                      <p className="text-[10px] text-muted-foreground italic mt-1">{item.meta.stop_comment}</p>
                    )}
                  </div>
                )}

                {!['comment', 'worklog'].includes(item.type) && (
                  <p className="text-xs text-muted-foreground mt-0.5">{item.content}</p>
                )}
              </div>
            </div>
          );
        })}
        <div id="feed-bottom" />
      </div>
    </div>
  );
}
