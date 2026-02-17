import { useState } from 'react';
import { Sparkles, Check, X, Edit2, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface AICommentEnhancerProps {
  shortComment: string;
  taskId: string;
  onAccept: (enhancedComment: string) => void;
  onDiscard: () => void;
}

type EnhanceState = 'idle' | 'loading' | 'preview' | 'editing' | 'error';

export default function AICommentEnhancer({ shortComment, taskId, onAccept, onDiscard }: AICommentEnhancerProps) {
  const [state, setState] = useState<EnhanceState>('idle');
  const [enhanced, setEnhanced] = useState('');
  const [editDraft, setEditDraft] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleEnhance = async () => {
    if (!shortComment.trim()) return;
    setState('loading');
    setErrorMsg('');

    try {
      const { data, error } = await supabase.functions.invoke('enhance-comment', {
        body: { shortComment: shortComment.trim(), taskId },
      });

      if (error) {
        throw new Error(error.message || 'Failed to enhance comment');
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      if (!data?.enhancedComment) {
        throw new Error('No enhanced comment returned');
      }

      setEnhanced(data.enhancedComment);
      setState('preview');
    } catch (err: any) {
      console.error('AI enhance error:', err);
      setErrorMsg(err.message || 'AI enhancement failed');
      setState('error');
      toast.error(err.message || 'AI enhancement failed. You can still post manually.');
    }
  };

  const handleAccept = () => {
    onAccept(enhanced);
    setState('idle');
    setEnhanced('');
  };

  const handleEdit = () => {
    setEditDraft(enhanced);
    setState('editing');
  };

  const handleSaveEdit = () => {
    setEnhanced(editDraft);
    setState('preview');
  };

  const handleDiscard = () => {
    setState('idle');
    setEnhanced('');
    setEditDraft('');
    setErrorMsg('');
    onDiscard();
  };

  // Idle: just the button
  if (state === 'idle') {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-7 text-[11px] gap-1.5 text-primary border-primary/20 hover:bg-primary/5"
        onClick={handleEnhance}
        disabled={!shortComment.trim()}
      >
        <Sparkles className="w-3 h-3" /> Enhance with AI
      </Button>
    );
  }

  // Loading
  if (state === 'loading') {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
        <span>Enhancing your comment with AI…</span>
      </div>
    );
  }

  // Error
  if (state === 'error') {
    return (
      <div className="rounded-md border border-destructive/20 bg-destructive/5 p-3 space-y-2">
        <div className="flex items-center gap-2 text-xs text-destructive">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>{errorMsg}</span>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" className="h-6 text-[10px]" onClick={handleEnhance}>
            Retry
          </Button>
          <Button type="button" variant="ghost" size="sm" className="h-6 text-[10px]" onClick={handleDiscard}>
            Dismiss
          </Button>
        </div>
      </div>
    );
  }

  // Editing
  if (state === 'editing') {
    return (
      <div className="rounded-md border border-primary/20 bg-primary/5 p-3 space-y-2">
        <p className="text-[10px] font-semibold text-primary uppercase tracking-wide flex items-center gap-1">
          <Sparkles className="w-3 h-3" /> Edit AI Comment
        </p>
        <Textarea
          value={editDraft}
          onChange={(e) => setEditDraft(e.target.value)}
          rows={4}
          className="text-sm bg-background"
        />
        <div className="flex gap-2">
          <Button type="button" size="sm" className="h-7 text-[11px] gap-1" onClick={handleSaveEdit}>
            <Check className="w-3 h-3" /> Save Edit
          </Button>
          <Button type="button" variant="outline" size="sm" className="h-7 text-[11px] gap-1" onClick={() => setState('preview')}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  // Preview
  return (
    <div className="rounded-md border border-primary/20 bg-primary/5 p-3 space-y-2">
      <p className="text-[10px] font-semibold text-primary uppercase tracking-wide flex items-center gap-1">
        <Sparkles className="w-3 h-3" /> AI Enhanced Comment
      </p>
      <p className="text-sm text-foreground whitespace-pre-wrap">{enhanced}</p>
      <div className="flex gap-2 pt-1">
        <Button type="button" size="sm" className="h-7 text-[11px] gap-1" onClick={handleAccept}>
          <Check className="w-3 h-3" /> Use This
        </Button>
        <Button type="button" variant="outline" size="sm" className="h-7 text-[11px] gap-1" onClick={handleEdit}>
          <Edit2 className="w-3 h-3" /> Edit
        </Button>
        <Button type="button" variant="ghost" size="sm" className="h-7 text-[11px] gap-1 text-destructive hover:text-destructive" onClick={handleDiscard}>
          <X className="w-3 h-3" /> Discard
        </Button>
      </div>
    </div>
  );
}
