import { useState, useMemo, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Trash2, GitBranch, AlertTriangle } from 'lucide-react';

export interface TaskDep {
  id: string;
  task_id: string;
  depends_on_task_id: string;
  dependency_type: string;
  lag_days: number;
}

export interface TaskRef {
  id: string;
  title: string;
  status: string;
}

interface DependenciesCardProps {
  taskId: string;
  dependencies: TaskDep[];
  allTasks: TaskRef[];
  enforcePredecessors: boolean;
  onDependenciesChanged: () => void;
  canEdit: boolean;
}

const DEP_TYPES = [
  { value: 'finish_to_start', label: 'Finish-to-Start (FS)', short: 'FS' },
  { value: 'start_to_start', label: 'Start-to-Start (SS)', short: 'SS' },
  { value: 'finish_to_finish', label: 'Finish-to-Finish (FF)', short: 'FF' },
  { value: 'start_to_finish', label: 'Start-to-Finish (SF)', short: 'SF' },
];

const depTypeShort: Record<string, string> = {
  finish_to_start: 'FS', start_to_start: 'SS', finish_to_finish: 'FF', start_to_finish: 'SF',
};

// Loop detection: BFS from target back to source
function wouldCreateLoop(deps: TaskDep[], fromId: string, toId: string): boolean {
  // Check if adding fromId -> toId creates a cycle
  // This means: can we reach fromId starting from toId?
  const adjacency = new Map<string, string[]>();
  deps.forEach(d => {
    const existing = adjacency.get(d.task_id) || [];
    adjacency.set(d.task_id, [...existing, d.depends_on_task_id]);
  });
  // Add proposed edge
  const proposed = adjacency.get(fromId) || [];
  adjacency.set(fromId, [...proposed, toId]);

  // BFS from fromId, see if we can reach fromId again
  const visited = new Set<string>();
  const queue = [toId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === fromId) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    const next = adjacency.get(current) || [];
    queue.push(...next);
  }
  return false;
}

export default function DependenciesCard({
  taskId, dependencies, allTasks, enforcePredecessors, onDependenciesChanged, canEdit,
}: DependenciesCardProps) {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState('');
  const [depType, setDepType] = useState('finish_to_start');
  const [lagDays, setLagDays] = useState('0');
  const [submitting, setSubmitting] = useState(false);

  const predecessors = dependencies.filter(d => d.task_id === taskId);
  const successors = dependencies.filter(d => d.depends_on_task_id === taskId);

  const getTaskTitle = (id: string) => allTasks.find(t => t.id === id)?.title || 'Unknown';
  const getTaskStatus = (id: string) => allTasks.find(t => t.id === id)?.status || 'todo';

  // Check if this task is blocked by enforced predecessors
  const blockedByPredecessor = useMemo(() => {
    if (!enforcePredecessors) return false;
    return predecessors.some(dep => {
      const predTask = allTasks.find(t => t.id === dep.depends_on_task_id);
      if (!predTask) return false;
      if (dep.dependency_type === 'finish_to_start' || dep.dependency_type === 'finish_to_finish') {
        return predTask.status !== 'done';
      }
      if (dep.dependency_type === 'start_to_start' || dep.dependency_type === 'start_to_finish') {
        return predTask.status === 'todo';
      }
      return false;
    });
  }, [predecessors, allTasks, enforcePredecessors]);

  const availableTasks = allTasks.filter(t =>
    t.id !== taskId &&
    !predecessors.some(d => d.depends_on_task_id === t.id) &&
    !successors.some(d => d.task_id === t.id)
  );

  const handleAdd = async () => {
    if (!selectedTask) return;
    // Loop detection
    if (wouldCreateLoop(dependencies, taskId, selectedTask)) {
      toast.error('Cannot add dependency: would create a circular loop');
      return;
    }
    setSubmitting(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate network delay
    // Mock dependencies - Note: `setDependencies` is not a state in this component.
    // The `onDependenciesChanged()` callback is used to trigger a parent update.
    // The provided snippet was syntactically incorrect, so it's adjusted to simulate success.
    toast.success('Dependency added (mock)');
    onDependenciesChanged();
    setSubmitting(false);
    setAddDialogOpen(false);
    setSelectedTask('');
    setDepType('finish_to_start');
    setLagDays('0');
  };

  const handleRemove = async (depId: string) => {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate network delay
    // Mock delete - Note: `setDependencies` is not a state in this component.
    // The `onDependenciesChanged()` callback is used to trigger a parent update.
    toast.success('Dependency removed (mock)');
    onDependenciesChanged();
  };

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between p-3 border-b border-border">
        <div className="flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-heading font-semibold text-foreground">Dependencies</h3>
        </div>
        {canEdit && (
          <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1" onClick={() => setAddDialogOpen(true)}>
            <Plus className="w-3 h-3" /> Add
          </Button>
        )}
      </div>

      {/* Blocked banner */}
      {blockedByPredecessor && (
        <div className="px-3 py-2 bg-warning/5 border-b border-warning/20 flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-warning" />
          <p className="text-[11px] text-warning font-medium">Blocked by predecessor dependency</p>
        </div>
      )}

      <div className="p-3 space-y-3">
        {/* Predecessors */}
        <div>
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
            Predecessors ({predecessors.length})
          </p>
          {predecessors.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">No predecessors</p>
          ) : predecessors.map(dep => (
            <div key={dep.id} className="flex items-center justify-between py-1.5 group">
              <div className="flex items-center gap-2 min-w-0">
                <p className="text-xs font-medium text-foreground truncate">{getTaskTitle(dep.depends_on_task_id)}</p>
                <Badge variant="outline" className="text-[8px] shrink-0">{depTypeShort[dep.dependency_type] || dep.dependency_type}</Badge>
                {dep.lag_days !== 0 && (
                  <span className="text-[9px] text-muted-foreground shrink-0">
                    {dep.lag_days > 0 ? `+${dep.lag_days}d` : `${dep.lag_days}d`}
                  </span>
                )}
                {enforcePredecessors && getTaskStatus(dep.depends_on_task_id) !== 'done' && (
                  <AlertTriangle className="w-3 h-3 text-warning shrink-0" />
                )}
              </div>
              {canEdit && (
                <Button
                  variant="ghost" size="sm"
                  className="h-5 w-5 p-0 opacity-0 group-hover:opacity-100 text-destructive"
                  onClick={() => handleRemove(dep.id)}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              )}
            </div>
          ))}
        </div>

        {/* Successors */}
        <div>
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
            Successors ({successors.length})
          </p>
          {successors.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">No successors</p>
          ) : successors.map(dep => (
            <div key={dep.id} className="flex items-center justify-between py-1.5 group">
              <div className="flex items-center gap-2 min-w-0">
                <p className="text-xs font-medium text-foreground truncate">{getTaskTitle(dep.task_id)}</p>
                <Badge variant="outline" className="text-[8px] shrink-0">{depTypeShort[dep.dependency_type] || dep.dependency_type}</Badge>
                {dep.lag_days !== 0 && (
                  <span className="text-[9px] text-muted-foreground shrink-0">
                    {dep.lag_days > 0 ? `+${dep.lag_days}d` : `${dep.lag_days}d`}
                  </span>
                )}
              </div>
              {canEdit && (
                <Button
                  variant="ghost" size="sm"
                  className="h-5 w-5 p-0 opacity-0 group-hover:opacity-100 text-destructive"
                  onClick={() => handleRemove(dep.id)}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Add dependency dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle className="text-base">Add Predecessor</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Task *</Label>
              <Select value={selectedTask} onValueChange={setSelectedTask}>
                <SelectTrigger><SelectValue placeholder="Search and select task..." /></SelectTrigger>
                <SelectContent>
                  {availableTasks.map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Dependency Type</Label>
              <Select value={depType} onValueChange={setDepType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DEP_TYPES.map(dt => (
                    <SelectItem key={dt.value} value={dt.value}>{dt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Lag (days)</Label>
              <Input type="number" step="0.5" value={lagDays} onChange={e => setLagDays(e.target.value)} placeholder="0" />
              <p className="text-[10px] text-muted-foreground">Positive = delay, Negative = overlap</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={!selectedTask || submitting}>
              {submitting ? 'Adding...' : 'Add Dependency'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
