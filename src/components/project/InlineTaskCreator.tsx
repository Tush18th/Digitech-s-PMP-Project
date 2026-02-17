import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import type { Task, Member } from './types';

interface Props {
  projectId: string;
  members: Member[];
  defaultStatus?: string;
  defaultDate?: string;
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  compact?: boolean;
}

export default function InlineTaskCreator({ projectId, members, defaultStatus, defaultDate, tasks, setTasks, compact }: Props) {
  const { user } = useAuth();
  const [active, setActive] = useState(false);
  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async () => {
    if (!title.trim() || !user) return;
    setSubmitting(true);
    const maxSort = tasks.reduce((max, t) => Math.max(max, t.sort_order || 0), 0);
    const { data, error } = await supabase.from('tasks').insert({
      project_id: projectId,
      title: title.trim(),
      status: defaultStatus || 'todo',
      assigned_to: assignee || null,
      start_date: defaultDate || null,
      due_date: defaultDate || null,
      created_by: user.id,
      sort_order: maxSort + 1,
    }).select().single();

    if (error) {
      toast.error('Failed to create task');
    } else if (data) {
      setTasks(prev => [...prev, data as unknown as Task]);
      toast.success('Task created');
      setTitle('');
      setAssignee('');
      if (compact) setActive(false);
    }
    setSubmitting(false);
  };

  if (!active) {
    return (
      <button
        onClick={() => setActive(true)}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors w-full p-2 rounded-md hover:bg-muted/50"
      >
        <Plus className="w-3.5 h-3.5" /> Add task
      </button>
    );
  }

  return (
    <div className="p-2 rounded-md border border-primary/20 bg-card space-y-2">
      <Input
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="Task title..."
        className="h-7 text-xs"
        autoFocus
        onKeyDown={e => {
          if (e.key === 'Enter' && title.trim()) handleCreate();
          if (e.key === 'Escape') { setActive(false); setTitle(''); }
        }}
      />
      <div className="flex items-center gap-2">
        <Select value={assignee} onValueChange={setAssignee}>
          <SelectTrigger className="h-6 text-[10px] flex-1"><SelectValue placeholder="Assign..." /></SelectTrigger>
          <SelectContent>
            {members.map(m => (
              <SelectItem key={m.user_id} value={m.user_id}>
                {m.profiles?.full_name || 'Unknown'}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="sm" className="h-6 text-[10px] px-2" onClick={handleCreate} disabled={!title.trim() || submitting}>
          {submitting ? '...' : 'Add'}
        </Button>
        <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => { setActive(false); setTitle(''); }}>
          <X className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}
