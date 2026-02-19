import { useState, useEffect, useCallback } from 'react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { MessageSquare, Send, CheckCircle, CornerDownRight, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface SOWComment {
  id: string;
  sow_id: string;
  section_key: string | null;
  content: string;
  user_id: string;
  parent_id: string | null;
  is_resolved: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

interface Props {
  sowId: string;
  sectionKey?: string;
  canResolve: boolean;
}

export default function SOWComments({ sowId, sectionKey, canResolve }: Props) {
  const { user } = useAuth();
  const [comments, setComments] = useState<SOWComment[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchComments = useCallback(async () => {
    // Mock: return empty comments list
    setComments([]);
    setProfiles({});
    setLoading(false);
  }, [sowId, sectionKey]);

  useEffect(() => { fetchComments(); }, [fetchComments]);

  const addComment = async (parentId?: string) => {
    if (!user) return;
    const content = parentId ? replyContent.trim() : newComment.trim();
    if (!content) return;
    setSubmitting(true);
    // Mock: add comment to local state
    const mockComment: SOWComment = {
      id: `comment-${Date.now()}`,
      sow_id: sowId,
      section_key: sectionKey || null,
      content,
      user_id: user.id,
      parent_id: parentId || null,
      is_resolved: false,
      resolved_by: null,
      resolved_at: null,
      created_at: new Date().toISOString(),
    };
    setComments(prev => [...prev, mockComment]);
    if (parentId) { setReplyContent(''); setReplyingTo(null); }
    else { setNewComment(''); }
    setSubmitting(false);
  };

  const resolveComment = async (commentId: string) => {
    if (!user) return;
    // Mock: update local state only
    setComments(prev => prev.map(c => c.id === commentId
      ? { ...c, is_resolved: true, resolved_by: user.id, resolved_at: new Date().toISOString() }
      : c
    ));
    toast.success('Comment resolved');
  };

  const topLevel = comments.filter(c => !c.parent_id);
  const replies = (parentId: string) => comments.filter(c => c.parent_id === parentId);

  if (loading) return <div className="text-xs text-muted-foreground py-4 text-center">Loading comments...</div>;

  return (
    <div className="space-y-3">
      {/* New comment */}
      <div className="flex gap-2">
        <Textarea
          value={newComment}
          onChange={e => setNewComment(e.target.value)}
          placeholder="Add a comment..."
          className="text-xs min-h-[60px] resize-none"
        />
        <Button size="icon" className="h-[60px] w-10 shrink-0" onClick={() => addComment()} disabled={submitting || !newComment.trim()}>
          {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
        </Button>
      </div>

      {topLevel.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-3">No comments yet</p>
      ) : (
        <div className="space-y-2">
          {topLevel.map(comment => (
            <div key={comment.id} className={`rounded-lg border p-3 ${comment.is_resolved ? 'border-border/50 opacity-60' : 'border-border'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-foreground">
                      {profiles[comment.user_id] || 'Unknown'}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(comment.created_at).toLocaleString()}
                    </span>
                    {comment.is_resolved && (
                      <Badge variant="outline" className="text-[10px] gap-1 text-success border-success/20">
                        <CheckCircle className="w-2.5 h-2.5" /> Resolved
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-foreground/90">{comment.content}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {!comment.is_resolved && canResolve && (
                    <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1" onClick={() => resolveComment(comment.id)}>
                      <CheckCircle className="w-3 h-3" /> Resolve
                    </Button>
                  )}
                  {!comment.is_resolved && (
                    <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1" onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}>
                      <CornerDownRight className="w-3 h-3" /> Reply
                    </Button>
                  )}
                </div>
              </div>

              {/* Replies */}
              {replies(comment.id).length > 0 && (
                <div className="ml-4 mt-2 space-y-2 border-l-2 border-border pl-3">
                  {replies(comment.id).map(reply => (
                    <div key={reply.id}>
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-medium text-foreground">{profiles[reply.user_id] || 'Unknown'}</span>
                        <span className="text-[10px] text-muted-foreground">{new Date(reply.created_at).toLocaleString()}</span>
                      </div>
                      <p className="text-xs text-foreground/90">{reply.content}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Reply input */}
              {replyingTo === comment.id && (
                <div className="ml-4 mt-2 flex gap-2">
                  <Textarea
                    value={replyContent}
                    onChange={e => setReplyContent(e.target.value)}
                    placeholder="Write a reply..."
                    className="text-xs min-h-[40px] resize-none"
                    autoFocus
                  />
                  <Button size="sm" className="h-[40px] text-xs" onClick={() => addComment(comment.id)} disabled={submitting || !replyContent.trim()}>
                    Reply
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
