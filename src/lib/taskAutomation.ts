import { toast } from 'sonner';

/**
 * Weighted progress model for task statuses.
 * Open/Todo = 0%, In Progress = 50%, Review = 80%, Done/Completed = 100%
 */
const STATUS_WEIGHT: Record<string, number> = {
  todo: 0,
  open: 0,
  in_progress: 50,
  review: 80,
  done: 100,
  completed: 100,
};

export function getStatusWeight(status: string): number {
  return STATUS_WEIGHT[status] ?? 0;
}

/**
 * Rule A1: Validate that minimum time has been logged before moving to review/done.
 * Returns true if allowed, false if blocked.
 */
export async function validateTimeLogBeforeStatusChange(
  taskId: string,
  newStatus: string
): Promise<boolean> {
  if (!['review', 'done', 'completed'].includes(newStatus)) return true;

  // Mock check - always allow
  console.log('Mock validateTimeLogBeforeStatusChange', taskId, newStatus);
  return true;
}

/**
 * Rule A4: Auto-start task when user logs time on a todo task.
 * Called after starting a timer.
 */
export async function autoStartTaskOnTimerStart(
  taskId: string,
  currentStatus: string,
  userId: string
): Promise<string> {
  if (currentStatus === 'todo' || currentStatus === 'open') {
    // Mock update
    console.log('Mock autoStartTaskOnTimerStart', taskId, userId);
    toast.info('Task automatically moved to In Progress (Mock)');
    return 'in_progress';
  }
  return currentStatus;
}

/**
 * Rule A5: Check if a task is overdue (due_date < today AND status != done/completed).
 */
export function isTaskOverdue(dueDate: string | null, status: string): boolean {
  if (!dueDate) return false;
  if (['done', 'completed'].includes(status)) return false;
  const today = new Date().toISOString().split('T')[0];
  return dueDate < today;
}

/**
 * Rule B6: Calculate weighted progress for a set of tasks.
 * Uses the weighted status model (0/50/80/100).
 */
export function calculateWeightedProgress(tasks: { status: string }[]): number {
  if (tasks.length === 0) return 0;
  const totalWeight = tasks.reduce((sum, t) => sum + getStatusWeight(t.status), 0);
  return Math.round(totalWeight / tasks.length);
}

/**
 * Rule B7: Determine auto project status from progress %.
 */
export function getAutoProjectStatus(progressPct: number): string {
  if (progressPct === 0) return 'not_started';
  if (progressPct >= 100) return 'completed';
  return 'active';
}

/**
 * Flexible progress calculation based on project type.
 * - milestone_based: Average of milestone completion %
 * - maintenance: Direct task progress
 * - hybrid: Weighted combination of milestone tasks + unmapped tasks
 */
export function calculateFlexibleProgress(
  tasks: { status: string; milestone_id?: string | null }[],
  milestones: { id: string; completion_percentage: number }[],
  projectType: string
): number {
  if (tasks.length === 0) return 0;

  if (projectType === 'milestone_based' && milestones.length > 0) {
    // Average of milestone completion percentages
    const total = milestones.reduce((sum, m) => sum + m.completion_percentage, 0);
    return Math.round(total / milestones.length);
  }

  if (projectType === 'maintenance' || milestones.length === 0) {
    // Direct task progress
    return calculateWeightedProgress(tasks);
  }

  // Hybrid: combine milestone progress + unmapped task progress
  const mappedTasks = tasks.filter(t => t.milestone_id);
  const unmappedTasks = tasks.filter(t => !t.milestone_id);

  if (mappedTasks.length === 0) return calculateWeightedProgress(unmappedTasks);
  if (unmappedTasks.length === 0) {
    const total = milestones.reduce((sum, m) => sum + m.completion_percentage, 0);
    return Math.round(total / milestones.length);
  }

  // Weighted by task count
  const milestoneProgress = milestones.reduce((sum, m) => sum + m.completion_percentage, 0) / milestones.length;
  const unmappedProgress = calculateWeightedProgress(unmappedTasks);
  const milestoneWeight = mappedTasks.length / tasks.length;
  const unmappedWeight = unmappedTasks.length / tasks.length;

  return Math.round(milestoneProgress * milestoneWeight + unmappedProgress * unmappedWeight);
}

/**
 * Rule B8 + B9: Update milestone completion % and check auto-complete + invoice readiness.
 * Called after any task status change within a project.
 */
export async function recalculateMilestoneProgress(projectId: string): Promise<void> {
  // Mock implementation
  console.log('Mock recalculateMilestoneProgress', projectId);
}

/**
 * Rule B6: Recalculate project-level progress using weighted task model.
 * Updates task progress_percentage on each task based on its status.
 */
export async function recalculateProjectProgress(projectId: string): Promise<number> {
  // Mock implementation
  console.log('Mock recalculateProjectProgress', projectId);
  return 0;
}

/**
 * Capacity overload check: returns overloaded users for a given date.
 * A user is overloaded if assigned task estimated hours > 8h for the day.
 */
export async function checkCapacityOverload(
  projectId: string,
  members: { user_id: string; profiles: { full_name: string } | null }[]
): Promise<{ userId: string; name: string; totalHours: number }[]> {
  // Mock implementation
  console.log('Mock checkCapacityOverload', projectId, members);
  return [];
}

/**
 * Send assignment notification when a task is assigned to a user.
 */
export async function sendAssignmentNotification(
  taskId: string,
  taskTitle: string,
  assigneeId: string,
  assignerName: string,
  projectName: string
): Promise<void> {
  // Mock implementation
  console.log('Mock sendAssignmentNotification', taskId, taskTitle, assigneeId, assignerName, projectName);
}

/**
 * Review aging: notify reviewer if task has been in review > 24h.
 * Called on page load as a check.
 */
export async function checkReviewAging(projectId: string): Promise<void> {
  // Mock implementation
  console.log('Mock checkReviewAging', projectId);
}

/**
 * My Tasks sorting: Overdue → P0 → Due Today → P1 → Others
 */
export function sortMyTasks(tasks: { id: string; status: string; priority: string; due_date: string | null }[], activeTimerTaskId: string | null): typeof tasks {
  const today = new Date().toISOString().split('T')[0];
  const priorityWeight: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };

  return [...tasks].sort((a, b) => {
    // Active timer first
    if (a.id === activeTimerTaskId) return -1;
    if (b.id === activeTimerTaskId) return 1;

    // Overdue first
    const aOverdue = isTaskOverdue(a.due_date, a.status);
    const bOverdue = isTaskOverdue(b.due_date, b.status);
    if (aOverdue && !bOverdue) return -1;
    if (!aOverdue && bOverdue) return 1;

    // P0/Critical next
    if (a.priority === 'critical' && b.priority !== 'critical') return -1;
    if (b.priority === 'critical' && a.priority !== 'critical') return 1;

    // Due today
    const aToday = a.due_date === today;
    const bToday = b.due_date === today;
    if (aToday && !bToday) return -1;
    if (!aToday && bToday) return 1;

    // P1/High next
    if (a.priority === 'high' && b.priority !== 'high') return -1;
    if (b.priority === 'high' && a.priority !== 'high') return 1;

    // In-progress tasks next
    const aActive = a.status === 'in_progress';
    const bActive = b.status === 'in_progress';
    if (aActive && !bActive) return -1;
    if (!aActive && bActive) return 1;

    // Remaining priority
    const pw = (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
    if (pw !== 0) return pw;

    // Due date ascending
    if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date);
    if (a.due_date) return -1;
    if (b.due_date) return 1;
    return 0;
  });
}
