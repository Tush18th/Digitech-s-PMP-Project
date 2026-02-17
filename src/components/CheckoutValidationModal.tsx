import { useState, useEffect } from 'react';
import { AlertTriangle, Clock, MessageSquare, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

interface PendingTask {
  id: string;
  title: string;
  status: string;
  project_name: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCheckoutConfirmed: (comment: string, pendingTasks: PendingTask[]) => void;
}

export default function CheckoutValidationModal({ open, onOpenChange, onCheckoutConfirmed }: Props) {
  const { user } = useAuth();
  const [pendingTasks, setPendingTasks] = useState<PendingTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    setLoading(true);
    setComment('');
    const fetchPending = async () => {
      // Get tasks assigned to user that are not done
      const { data } = await supabase
        .from('tasks')
        .select('id, title, status, projects!inner(name)')
        .eq('assigned_to', user.id)
        .not('status', 'in', '("done","completed","cancelled")')
        .order('priority');

      const tasks: PendingTask[] = ((data as any[]) || []).map(t => ({
        id: t.id,
        title: t.title,
        status: t.status,
        project_name: t.projects?.name || '',
      }));
      setPendingTasks(tasks);
      setLoading(false);

      // If no pending tasks, auto-checkout
      if (tasks.length === 0) {
        onCheckoutConfirmed('', []);
        onOpenChange(false);
      }
    };
    fetchPending();
  }, [open, user]);

  const handleConfirm = async () => {
    if (!comment.trim()) {
      toast.error('A comment is required when you have incomplete tasks');
      return;
    }
    setSubmitting(true);
    onCheckoutConfirmed(comment.trim(), pendingTasks);
    setSubmitting(false);
    onOpenChange(false);
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-warning">
            <AlertTriangle className="w-5 h-5" /> Checkout Validation
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-4 mt-2">
            <p className="text-sm text-muted-foreground">
              You have <span className="font-semibold text-foreground">{pendingTasks.length}</span> incomplete task{pendingTasks.length !== 1 ? 's' : ''} assigned to you. These will be <span className="font-semibold text-foreground">carried forward to tomorrow</span> on a priority basis. Please provide a comment before checking out.
            </p>

            {/* Task list */}
            <div className="max-h-[200px] overflow-y-auto space-y-1.5 rounded-lg border border-border p-3 bg-muted/30">
              {pendingTasks.map(t => (
                <div key={t.id} className="flex items-center justify-between py-1.5">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground truncate">{t.title}</p>
                    <p className="text-[10px] text-muted-foreground">{t.project_name}</p>
                  </div>
                  <Badge variant="outline" className="text-[10px] capitalize shrink-0 ml-2">
                    {t.status.replace('_', ' ')}
                  </Badge>
                </div>
              ))}
            </div>

            {/* Mandatory comment */}
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" /> Comment *
              </Label>
              <Textarea
                value={comment}
                onChange={e => setComment(e.target.value)}
                rows={3}
                placeholder="Explain why tasks are incomplete (e.g., blocked, waiting for review, will continue tomorrow)..."
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button onClick={handleConfirm} disabled={submitting || !comment.trim()} className="gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {submitting ? 'Processing...' : 'Checkout'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
