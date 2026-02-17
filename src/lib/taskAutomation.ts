import { supabase } from '@/integrations/supabase/client';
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

  const { data } = await supabase
    .from('time_logs')
    .select('duration_minutes')
    .eq('task_id', taskId)
    .not('end_time', 'is', null);

  const totalMinutes = (data || []).reduce((sum, l) => sum + (l.duration_minutes || 0), 0);

  if (totalMinutes <= 0) {
    toast.error('Cannot move to ' + (newStatus === 'review' ? 'Review' : 'Done') + ' without logging time first.');
    return false;
  }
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
    await supabase.from('tasks').update({ status: 'in_progress' }).eq('id', taskId);
    await supabase.from('task_activity').insert({
      task_id: taskId,
      user_id: userId,
      action: 'status_change',
      detail: 'Status auto-changed to In Progress (timer started)',
    });
    toast.info('Task automatically moved to In Progress');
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
  // Get all milestones for this project
  const { data: milestones } = await supabase
    .from('milestones')
    .select('id, name, status, completion_percentage')
    .eq('project_id', projectId);

  if (!milestones || milestones.length === 0) return;

  // Get all tasks grouped by milestone
  const { data: tasks } = await supabase
    .from('tasks')
    .select('id, status, milestone_id')
    .eq('project_id', projectId)
    .not('milestone_id', 'is', null);

  if (!tasks) return;

  for (const ms of milestones) {
    const msTasks = tasks.filter(t => t.milestone_id === ms.id);
    if (msTasks.length === 0) continue;

    const newPct = calculateWeightedProgress(msTasks);
    
    if (newPct !== ms.completion_percentage) {
      const updates: Record<string, any> = { completion_percentage: newPct };
      
      // Rule B8: Auto-complete milestone if all tasks are done
      if (newPct === 100 && ms.status !== 'completed') {
        updates.status = 'completed';
      }
      
      await supabase.from('milestones').update(updates).eq('id', ms.id);
    }
  }
}

/**
 * Rule B6: Recalculate project-level progress using weighted task model.
 * Updates task progress_percentage on each task based on its status.
 */
export async function recalculateProjectProgress(projectId: string): Promise<number> {
  const { data: tasks } = await supabase
    .from('tasks')
    .select('id, status')
    .eq('project_id', projectId);

  if (!tasks || tasks.length === 0) return 0;

  return calculateWeightedProgress(tasks);
}

/**
 * Capacity overload check: returns overloaded users for a given date.
 * A user is overloaded if assigned task estimated hours > 8h for the day.
 */
export async function checkCapacityOverload(
  projectId: string,
  members: { user_id: string; profiles: { full_name: string } | null }[]
): Promise<{ userId: string; name: string; totalHours: number }[]> {
  const today = new Date().toISOString().split('T')[0];
  
  const { data: tasks } = await supabase
    .from('tasks')
    .select('assigned_to, estimated_hours, due_date, status')
    .eq('project_id', projectId)
    .not('status', 'in', '("done","completed")')
    .eq('due_date', today);

  if (!tasks) return [];

  const userHours: Record<string, number> = {};
  tasks.forEach(t => {
    if (t.assigned_to) {
      userHours[t.assigned_to] = (userHours[t.assigned_to] || 0) + (t.estimated_hours || 0);
    }
  });

  return Object.entries(userHours)
    .filter(([, hours]) => hours > 8)
    .map(([userId, totalHours]) => ({
      userId,
      name: members.find(m => m.user_id === userId)?.profiles?.full_name || 'Unknown',
      totalHours,
    }));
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
  await supabase.from('notifications').insert({
    user_id: assigneeId,
    title: 'New Task Assigned',
    message: `"${taskTitle}" in ${projectName} was assigned to you by ${assignerName}.`,
    type: 'info',
    entity_type: 'task',
    entity_id: taskId,
  });
}

/**
 * Review aging: notify reviewer if task has been in review > 24h.
 * Called on page load as a check.
 */
export async function checkReviewAging(projectId: string): Promise<void> {
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  
  const { data: reviewTasks } = await supabase
    .from('tasks')
    .select('id, title, assigned_to, updated_at')
    .eq('project_id', projectId)
    .eq('status', 'review')
    .lt('updated_at', twentyFourHoursAgo);

  if (!reviewTasks || reviewTasks.length === 0) return;

  // Get admins/managers to notify
  const { data: managers } = await supabase
    .from('user_roles')
    .select('user_id')
    .in('role', ['admin', 'manager']);

  if (!managers || managers.length === 0) return;

  for (const task of reviewTasks) {
    // Check if we already sent a notification in the last 24h for this task
    const { data: existing } = await supabase
      .from('notifications')
      .select('id')
      .eq('entity_type', 'review_aging')
      .eq('entity_id', task.id)
      .gte('created_at', twentyFourHoursAgo)
      .limit(1);

    if (existing && existing.length > 0) continue;

    const notifications = managers.map(m => ({
      user_id: m.user_id,
      title: 'Review Aging Alert',
      message: `Task "${task.title}" has been in Review for over 24 hours.`,
      type: 'warning',
      entity_type: 'review_aging',
      entity_id: task.id,
    }));

    await supabase.from('notifications').insert(notifications);
  }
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
