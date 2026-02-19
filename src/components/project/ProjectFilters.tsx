import { useState } from 'react';
import { Filter, X, Star, AlertTriangle, Clock, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { Member, ProjectStatus } from './types';
import { DEFAULT_STATUSES } from './types';

export interface ProjectFilterState {
  status: string;
  assignee: string;
  priority: string;
  quickFilter: string;
}

export const DEFAULT_FILTERS: ProjectFilterState = {
  status: 'all',
  assignee: 'all',
  priority: 'all',
  quickFilter: 'none',
};

interface Props {
  filters: ProjectFilterState;
  onFiltersChange: (filters: ProjectFilterState) => void;
  members: Member[];
  statuses: ProjectStatus[];
  taskCount: number;
  userId?: string;
}

export default function ProjectFilters({ filters, onFiltersChange, members, statuses, taskCount, userId }: Props) {
  const statusOptions = statuses.length > 0 ? statuses : DEFAULT_STATUSES.map((s, i) => ({ ...s, id: s.key, project_id: '', sort_order: i, wip_limit: 0 }));

  const activeCount = [filters.status, filters.assignee, filters.priority].filter(v => v !== 'all').length + (filters.quickFilter !== 'none' ? 1 : 0);

  const setFilter = (key: keyof ProjectFilterState, value: string) => {
    const next = { ...filters, [key]: value };
    // Quick filters override other filters
    if (key === 'quickFilter') {
      if (value === 'my_tasks' && userId) {
        next.assignee = userId;
        next.status = 'all';
        next.priority = 'all';
      } else if (value === 'high_priority') {
        next.priority = 'high';
        next.assignee = 'all';
        next.status = 'all';
      } else if (value === 'none') {
        next.assignee = 'all';
        next.status = 'all';
        next.priority = 'all';
      }
    }
    onFiltersChange(next);
  };

  const clearAll = () => onFiltersChange(DEFAULT_FILTERS);

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs text-muted-foreground">{taskCount} tasks</span>

      {/* Quick filters */}
      <div className="flex gap-1">
        {[
          { key: 'my_tasks', label: 'My Tasks', icon: User },
          { key: 'high_priority', label: 'High Priority', icon: Star },
        ].map(qf => (
          <Button
            key={qf.key}
            variant={filters.quickFilter === qf.key ? 'default' : 'outline'}
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={() => setFilter('quickFilter', filters.quickFilter === qf.key ? 'none' : qf.key)}
          >
            <qf.icon className="w-3 h-3" />
            {qf.label}
          </Button>
        ))}
      </div>

      {/* Advanced filters */}
      <Select value={filters.status} onValueChange={v => setFilter('status', v)}>
        <SelectTrigger className="h-7 w-[130px] text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Statuses</SelectItem>
          {statusOptions.map(s => (
            <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={filters.priority} onValueChange={v => setFilter('priority', v)}>
        <SelectTrigger className="h-7 w-[120px] text-xs"><SelectValue placeholder="Priority" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Priorities</SelectItem>
          <SelectItem value="critical">Critical</SelectItem>
          <SelectItem value="high">High</SelectItem>
          <SelectItem value="medium">Medium</SelectItem>
          <SelectItem value="low">Low</SelectItem>
        </SelectContent>
      </Select>

      <Select value={filters.assignee} onValueChange={v => setFilter('assignee', v)}>
        <SelectTrigger className="h-7 w-[140px] text-xs"><SelectValue placeholder="Assignee" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Assignees</SelectItem>
          {members.map(m => (
            <SelectItem key={m.user_id} value={m.user_id}>
              {m.profiles?.full_name || 'Unknown'}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {activeCount > 0 && (
        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-muted-foreground" onClick={clearAll}>
          <X className="w-3 h-3" /> Clear ({activeCount})
        </Button>
      )}
    </div>
  );
}

export function applyFilters(tasks: any[], filters: ProjectFilterState) {
  return tasks.filter(t => {
    if (filters.status !== 'all' && t.status !== filters.status) return false;
    if (filters.assignee !== 'all' && t.assigned_to !== filters.assignee) return false;
    if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
    return true;
  });
}
