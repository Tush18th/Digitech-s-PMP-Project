import { useState } from 'react';
import { MoreHorizontal, Pencil, Trash2, Archive, Hash } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import type { ProjectStatus } from './types';

interface Props {
  status: ProjectStatus | null; // null = default status (not editable)
  statusKey: string;
  label: string;
  color: string;
  wipLimit: number;
  taskCount: number;
  canManage: boolean;
  onStatusUpdated: (updated: ProjectStatus) => void;
  onStatusDeleted: (id: string) => void;
}

const STATUS_COLORS = ['#3B82F6', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#F97316', '#14B8A6', '#6366F1'];

export default function BoardColumnHeader({
  status, statusKey, label, color, wipLimit, taskCount, canManage,
  onStatusUpdated, onStatusDeleted,
}: Props) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editLabel, setEditLabel] = useState(label);
  const [editColor, setEditColor] = useState(color);
  const [editWip, setEditWip] = useState(wipLimit.toString());
  const [saving, setSaving] = useState(false);

  const isOverWip = wipLimit > 0 && taskCount >= wipLimit;
  const isCustom = !!status;

  const handleSave = async () => {
    if (!status || !editLabel.trim()) return;
    setSaving(true);
    const { data, error } = await supabase.from('project_statuses')
      .update({ label: editLabel.trim(), color: editColor, wip_limit: parseInt(editWip) || 0 })
      .eq('id', status.id)
      .select()
      .single();
    if (error) { toast.error(error.message); }
    else {
      onStatusUpdated(data as unknown as ProjectStatus);
      toast.success('Status updated');
    }
    setSaving(false);
    setEditOpen(false);
  };

  const handleDelete = async () => {
    if (!status) return;
    if (taskCount > 0) {
      toast.error('Cannot delete status with active tasks. Move tasks first.');
      setDeleteOpen(false);
      return;
    }
    const { error } = await supabase.from('project_statuses').delete().eq('id', status.id);
    if (error) { toast.error(error.message); return; }
    onStatusDeleted(status.id);
    toast.success('Status deleted');
    setDeleteOpen(false);
  };

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</h3>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[11px] text-muted-foreground bg-background rounded-full px-1.5 py-0.5 border border-border">
            {taskCount}
          </span>
          {wipLimit > 0 && (
            <span className={`text-[10px] px-1 py-0.5 rounded ${isOverWip ? 'bg-destructive/10 text-destructive' : 'text-muted-foreground'}`}>
              / {wipLimit}
            </span>
          )}
          {canManage && isCustom && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <MoreHorizontal className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem onClick={() => { setEditLabel(label); setEditColor(color); setEditWip(wipLimit.toString()); setEditOpen(true); }}>
                  <Pencil className="w-3.5 h-3.5 mr-2" /> Edit Status
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setEditOpen(true)}>
                  <Hash className="w-3.5 h-3.5 mr-2" /> Set WIP Limit
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setDeleteOpen(true)} className="text-destructive">
                  <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete Status
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader><DialogTitle>Edit Status</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Label</Label>
              <Input value={editLabel} onChange={e => setEditLabel(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Color</Label>
              <div className="flex gap-1.5 flex-wrap">
                {STATUS_COLORS.map(c => (
                  <button key={c} onClick={() => setEditColor(c)}
                    className={`w-7 h-7 rounded border-2 transition-all ${editColor === c ? 'border-foreground scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }} />
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>WIP Limit (0 = unlimited)</Label>
              <Input type="number" min={0} value={editWip} onChange={e => setEditWip(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{label}" status?</AlertDialogTitle>
            <AlertDialogDescription>
              {taskCount > 0
                ? `This status has ${taskCount} active tasks. Please move them to another status before deleting.`
                : 'This action cannot be undone. The status column will be removed from the board.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={taskCount > 0} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
