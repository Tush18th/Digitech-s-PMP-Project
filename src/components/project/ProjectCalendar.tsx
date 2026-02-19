import { useState, useMemo } from 'react';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, isToday } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import type { Task, Project, Member, ProjectStatus } from './types';
import { priorityStyles } from './types';
import ProjectFilters, { type ProjectFilterState, applyFilters } from './ProjectFilters';
import InlineTaskCreator from './InlineTaskCreator';

interface Props {
  project: Project;
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  members: Member[];
  statuses: ProjectStatus[];
  filters: ProjectFilterState;
  onFiltersChange: (f: ProjectFilterState) => void;
}

export default function ProjectCalendar({ project, tasks, setTasks, members, statuses, filters, onFiltersChange }: Props) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [inlineDate, setInlineDate] = useState<string | null>(null);
  const navigate = useNavigate();

  const filteredTasks = applyFilters(tasks, filters);

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calStart = startOfWeek(monthStart);
    const calEnd = endOfWeek(monthEnd);
    const days: Date[] = [];
    let day = calStart;
    while (day <= calEnd) {
      days.push(day);
      day = addDays(day, 1);
    }
    return days;
  }, [currentMonth]);

  const getTasksForDay = (day: Date) => {
    return filteredTasks.filter(t => {
      if (t.due_date && isSameDay(new Date(t.due_date), day)) return true;
      if (t.start_date && isSameDay(new Date(t.start_date), day)) return true;
      return false;
    });
  };

  return (
    <div>
      {/* Filters + Header */}
      <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
        <ProjectFilters
          filters={filters}
          onFiltersChange={onFiltersChange}
          members={members}
          statuses={statuses}
          taskCount={filteredTasks.length}
        />
        <div className="flex gap-1">
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1))}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setCurrentMonth(new Date())}>Today</Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1))}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <h3 className="text-lg font-heading font-semibold text-foreground mb-3">
        {format(currentMonth, 'MMMM yyyy')}
      </h3>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-px bg-border rounded-t-lg overflow-hidden">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
          <div key={d} className="bg-muted/60 p-2 text-center text-xs font-medium text-muted-foreground">{d}</div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-px bg-border rounded-b-lg overflow-hidden">
        {calendarDays.map((day, i) => {
          const dayTasks = getTasksForDay(day);
          const inMonth = isSameMonth(day, currentMonth);
          const todayFlag = isToday(day);
          const dateStr = format(day, 'yyyy-MM-dd');
          return (
            <div
              key={i}
              className={`min-h-[100px] p-1.5 bg-card ${!inMonth ? 'opacity-40' : ''} ${todayFlag ? 'ring-1 ring-inset ring-primary/30' : ''} group/day`}
              onDoubleClick={() => setInlineDate(dateStr)}
            >
              <div className={`text-xs font-medium mb-1 ${todayFlag ? 'text-primary font-bold' : 'text-muted-foreground'}`}>
                {format(day, 'd')}
              </div>
              <div className="space-y-0.5">
                {dayTasks.slice(0, 3).map(t => (
                  <div
                    key={t.id}
                    onClick={() => navigate(`/projects/${project.id}/tasks/${t.id}`)}
                    className="text-[10px] px-1 py-0.5 rounded bg-primary/10 text-primary truncate cursor-pointer hover:bg-primary/20 transition-colors"
                    title={t.title}
                  >
                    {t.is_milestone ? '◆ ' : ''}{t.title}
                  </div>
                ))}
                {dayTasks.length > 3 && (
                  <div className="text-[10px] text-muted-foreground px-1">+{dayTasks.length - 3} more</div>
                )}
                {inlineDate === dateStr && (
                  <InlineTaskCreator
                    projectId={project.id}
                    members={members}
                    defaultDate={dateStr}
                    tasks={tasks}
                    setTasks={setTasks}
                    compact
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-[10px] text-muted-foreground mt-2">Double-click a day to quickly add a task</p>
    </div>
  );
}
