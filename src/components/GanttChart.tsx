import { useMemo } from 'react';
import { differenceInDays, addDays, format, startOfWeek, isToday, isBefore } from 'date-fns';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface GanttTask {
  id: string;
  title: string;
  start_date: string | null;
  due_date: string | null;
  status: string;
  priority: string;
  progress_percentage: number;
  is_milestone: boolean;
  assigned_to: string | null;
}

interface GanttDependency {
  id: string;
  task_id: string;
  depends_on_task_id: string;
  dependency_type: string;
}

interface Props {
  tasks: GanttTask[];
  dependencies: GanttDependency[];
  projectName?: string;
}

const statusColors: Record<string, string> = {
  todo: 'hsl(215, 98%, 52%)',
  in_progress: 'hsl(38, 92%, 50%)',
  review: 'hsl(280, 60%, 55%)',
  done: 'hsl(152, 69%, 41%)',
};

const ROW_HEIGHT = 36;
const HEADER_HEIGHT = 56;
const LEFT_PANEL_WIDTH = 240;
const DAY_WIDTH = 32;

export default function GanttChart({ tasks, dependencies, projectName }: Props) {
  const { timelineDays, startDate, endDate, tasksWithDates } = useMemo(() => {
    const validTasks = tasks.filter(t => t.start_date);
    if (validTasks.length === 0) {
      const today = new Date();
      return {
        timelineDays: 30,
        startDate: startOfWeek(today),
        endDate: addDays(today, 30),
        tasksWithDates: [],
      };
    }

    const dates = validTasks.flatMap(t => [
      new Date(t.start_date!),
      t.due_date ? new Date(t.due_date) : addDays(new Date(t.start_date!), 7),
    ]);

    const minDate = startOfWeek(new Date(Math.min(...dates.map(d => d.getTime()))));
    const maxDate = addDays(new Date(Math.max(...dates.map(d => d.getTime()))), 7);
    const days = differenceInDays(maxDate, minDate) + 1;

    return {
      timelineDays: Math.max(days, 14),
      startDate: minDate,
      endDate: maxDate,
      tasksWithDates: validTasks,
    };
  }, [tasks]);

  const todayOffset = useMemo(() => {
    const today = new Date();
    const diff = differenceInDays(today, startDate);
    return diff >= 0 && diff <= timelineDays ? diff * DAY_WIDTH : -1;
  }, [startDate, timelineDays]);

  // Identify critical path (simplified: tasks on the longest chain)
  const criticalTasks = useMemo(() => {
    const depMap = new Map<string, string[]>();
    dependencies.forEach(d => {
      const existing = depMap.get(d.task_id) || [];
      depMap.set(d.task_id, [...existing, d.depends_on_task_id]);
    });

    // Find tasks that are on the longest path
    const critical = new Set<string>();
    const visited = new Set<string>();

    const getChainLength = (taskId: string): number => {
      if (visited.has(taskId)) return 0;
      visited.add(taskId);
      const deps = depMap.get(taskId) || [];
      if (deps.length === 0) return 1;
      return 1 + Math.max(...deps.map(getChainLength));
    };

    // Tasks with dependencies that form the longest chain
    tasks.forEach(t => {
      visited.clear();
      if (getChainLength(t.id) > 2) critical.add(t.id);
    });

    return critical;
  }, [tasks, dependencies]);

  // Weeks for header
  const weeks = useMemo(() => {
    const result: { label: string; days: { date: Date; label: string }[] }[] = [];
    let current = new Date(startDate);
    let currentWeek: { date: Date; label: string }[] = [];
    let weekLabel = '';

    for (let i = 0; i < timelineDays; i++) {
      const day = addDays(startDate, i);
      if (day.getDay() === 0 && currentWeek.length > 0) {
        result.push({ label: weekLabel, days: currentWeek });
        currentWeek = [];
      }
      if (currentWeek.length === 0) {
        weekLabel = format(day, 'MMM d');
      }
      currentWeek.push({ date: day, label: format(day, 'EEE')[0] });
    }
    if (currentWeek.length > 0) result.push({ label: weekLabel, days: currentWeek });
    return result;
  }, [startDate, timelineDays]);

  const totalWidth = LEFT_PANEL_WIDTH + timelineDays * DAY_WIDTH;
  const totalHeight = HEADER_HEIGHT + tasksWithDates.length * ROW_HEIGHT + 40;

  if (tasksWithDates.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-sm">Add start dates to tasks to view them on the Gantt chart</p>
      </div>
    );
  }

  return (
    <div className="overflow-auto rounded-lg border border-border bg-card" style={{ maxHeight: '500px' }}>
      <svg width={totalWidth} height={totalHeight} className="font-body">
        {/* Background grid */}
        <defs>
          <pattern id="dayGrid" width={DAY_WIDTH} height={ROW_HEIGHT} patternUnits="userSpaceOnUse">
            <line x1={DAY_WIDTH} y1="0" x2={DAY_WIDTH} y2={ROW_HEIGHT} stroke="hsl(210, 15%, 91%)" strokeWidth="0.5" />
          </pattern>
        </defs>

        {/* Header - Week labels */}
        <g>
          <rect x={LEFT_PANEL_WIDTH} y="0" width={timelineDays * DAY_WIDTH} height={HEADER_HEIGHT} fill="hsl(210, 20%, 98%)" />
          {weeks.map((week, wi) => {
            const offsetX = LEFT_PANEL_WIDTH + weeks.slice(0, wi).reduce((sum, w) => sum + w.days.length * DAY_WIDTH, 0);
            return (
              <g key={wi}>
                <text x={offsetX + 4} y="18" fill="hsl(215, 25%, 30%)" fontSize="11" fontWeight="600">
                  {week.label}
                </text>
                {week.days.map((day, di) => {
                  const dayX = offsetX + di * DAY_WIDTH;
                  const dayIsToday = isToday(day.date);
                  return (
                    <g key={di}>
                      <text
                        x={dayX + DAY_WIDTH / 2}
                        y="40"
                        textAnchor="middle"
                        fill={dayIsToday ? 'hsl(215, 98%, 52%)' : 'hsl(215, 15%, 50%)'}
                        fontSize="10"
                        fontWeight={dayIsToday ? '700' : '400'}
                      >
                        {day.label}
                      </text>
                      <line x1={dayX} y1={HEADER_HEIGHT} x2={dayX} y2={totalHeight} stroke="hsl(210, 15%, 94%)" strokeWidth="0.5" />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>

        {/* Left panel - task names */}
        <g>
          <rect x="0" y="0" width={LEFT_PANEL_WIDTH} height={totalHeight} fill="hsl(0, 0%, 100%)" />
          <line x1={LEFT_PANEL_WIDTH} y1="0" x2={LEFT_PANEL_WIDTH} y2={totalHeight} stroke="hsl(210, 15%, 91%)" strokeWidth="1" />
          <text x="12" y="34" fill="hsl(215, 25%, 15%)" fontSize="12" fontWeight="700">
            {projectName || 'Tasks'}
          </text>
          {tasksWithDates.map((task, i) => {
            const y = HEADER_HEIGHT + i * ROW_HEIGHT;
            return (
              <g key={task.id}>
                <rect x="0" y={y} width={LEFT_PANEL_WIDTH} height={ROW_HEIGHT} fill={i % 2 === 0 ? 'transparent' : 'hsl(210, 15%, 98%)'} />
                {task.is_milestone ? (
                  <text x="12" y={y + ROW_HEIGHT / 2 + 4} fill="hsl(280, 60%, 55%)" fontSize="11">◆</text>
                ) : null}
                <text
                  x={task.is_milestone ? 26 : 12}
                  y={y + ROW_HEIGHT / 2 + 4}
                  fill="hsl(215, 25%, 15%)"
                  fontSize="11"
                  className="truncate"
                >
                  {task.title.length > 28 ? task.title.slice(0, 28) + '…' : task.title}
                </text>
              </g>
            );
          })}
        </g>

        {/* Today indicator */}
        {todayOffset >= 0 && (
          <line
            x1={LEFT_PANEL_WIDTH + todayOffset}
            y1={HEADER_HEIGHT}
            x2={LEFT_PANEL_WIDTH + todayOffset}
            y2={totalHeight}
            stroke="hsl(0, 72%, 51%)"
            strokeWidth="2"
            strokeDasharray="4,2"
          />
        )}

        {/* Task bars */}
        {tasksWithDates.map((task, i) => {
          const taskStart = new Date(task.start_date!);
          const taskEnd = task.due_date ? new Date(task.due_date) : addDays(taskStart, 3);
          const startOffset = differenceInDays(taskStart, startDate);
          const duration = Math.max(differenceInDays(taskEnd, taskStart), 1);
          const x = LEFT_PANEL_WIDTH + startOffset * DAY_WIDTH;
          const y = HEADER_HEIGHT + i * ROW_HEIGHT + 6;
          const width = duration * DAY_WIDTH;
          const barHeight = ROW_HEIGHT - 12;
          const color = statusColors[task.status] || statusColors.todo;
          const isCritical = criticalTasks.has(task.id);
          const isDelayed = task.due_date && isBefore(new Date(task.due_date), new Date()) && task.status !== 'done';

          if (task.is_milestone) {
            // Diamond milestone
            const cx = x + DAY_WIDTH / 2;
            const cy = y + barHeight / 2;
            return (
              <g key={task.id}>
                <polygon
                  points={`${cx},${cy - 8} ${cx + 8},${cy} ${cx},${cy + 8} ${cx - 8},${cy}`}
                  fill="hsl(280, 60%, 55%)"
                  stroke="hsl(280, 60%, 45%)"
                  strokeWidth="1"
                />
              </g>
            );
          }

          return (
            <g key={task.id}>
              {/* Background bar */}
              <rect
                x={x}
                y={y}
                width={width}
                height={barHeight}
                rx="4"
                fill={color}
                opacity={0.2}
                stroke={isCritical ? 'hsl(0, 72%, 51%)' : isDelayed ? 'hsl(0, 72%, 51%)' : 'transparent'}
                strokeWidth={isCritical || isDelayed ? 2 : 0}
                strokeDasharray={isDelayed ? '3,2' : 'none'}
              />
              {/* Progress fill */}
              <rect
                x={x}
                y={y}
                width={width * (task.progress_percentage / 100)}
                height={barHeight}
                rx="4"
                fill={color}
                opacity={0.8}
              />
              {/* Progress text */}
              {task.progress_percentage > 0 && width > 40 && (
                <text
                  x={x + 6}
                  y={y + barHeight / 2 + 4}
                  fill="white"
                  fontSize="9"
                  fontWeight="600"
                >
                  {task.progress_percentage}%
                </text>
              )}
            </g>
          );
        })}

        {/* Dependency arrows */}
        {dependencies.map(dep => {
          const fromIdx = tasksWithDates.findIndex(t => t.id === dep.depends_on_task_id);
          const toIdx = tasksWithDates.findIndex(t => t.id === dep.task_id);
          if (fromIdx === -1 || toIdx === -1) return null;

          const fromTask = tasksWithDates[fromIdx];
          const toTask = tasksWithDates[toIdx];
          const fromEnd = fromTask.due_date || fromTask.start_date;
          const toStart = toTask.start_date;
          if (!fromEnd || !toStart) return null;

          const fromX = LEFT_PANEL_WIDTH + differenceInDays(new Date(fromEnd), startDate) * DAY_WIDTH;
          const fromY = HEADER_HEIGHT + fromIdx * ROW_HEIGHT + ROW_HEIGHT / 2;
          const toX = LEFT_PANEL_WIDTH + differenceInDays(new Date(toStart), startDate) * DAY_WIDTH;
          const toY = HEADER_HEIGHT + toIdx * ROW_HEIGHT + ROW_HEIGHT / 2;

          const midX = fromX + (toX - fromX) / 2;

          return (
            <g key={dep.id}>
              <path
                d={`M ${fromX} ${fromY} C ${midX} ${fromY}, ${midX} ${toY}, ${toX} ${toY}`}
                fill="none"
                stroke="hsl(215, 15%, 60%)"
                strokeWidth="1.5"
                markerEnd="url(#arrowhead)"
              />
            </g>
          );
        })}

        {/* Arrow marker */}
        <defs>
          <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="hsl(215, 15%, 60%)" />
          </marker>
        </defs>
      </svg>
    </div>
  );
}
