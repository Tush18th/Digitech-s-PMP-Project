import { useState, useEffect } from 'react';
import { Loader2, Sparkles, Check, Edit2, FileText } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

interface RetroContent {
  overview?: { goal_vs_outcome?: string; completion_percentage?: number; velocity_comparison?: string };
  went_well?: string[];
  didnt_go_well?: string[];
  improvements?: string[];
  summary?: string;
}

interface Props {
  sprintId: string;
  projectId: string;
  sprintName: string;
  sprintStatus: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function SprintRetroModal({ sprintId, projectId, sprintName, sprintStatus, open, onOpenChange }: Props) {
  const { user, hasRole } = useAuth();
  const [retro, setRetro] = useState<{ id: string; content: RetroContent; status: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState('');

  const canEdit = hasRole('admin') || hasRole('manager');
  const isClient = hasRole('client');

  useEffect(() => {
    if (!open || !sprintId) return;
    const fetch = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('sprint_retrospectives')
        .select('id, content, status')
        .eq('sprint_id', sprintId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (data) setRetro(data as any);
      setLoading(false);
    };
    fetch();
  }, [open, sprintId]);

  const generateRetro = async () => {
    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-retrospective', {
        body: { sprint_id: sprintId, project_id: projectId },
      });
      if (error) throw error;
      if (data?.error) { toast.error(data.error); setGenerating(false); return; }
      setRetro({ id: data.retrospective.id, content: data.retrospective.content, status: 'draft' });
      toast.success('Retrospective generated');
    } catch (e: any) {
      toast.error(e.message || 'Failed to generate');
    }
    setGenerating(false);
  };

  const approveRetro = async () => {
    if (!retro || !user) return;
    await supabase.from('sprint_retrospectives').update({
      status: 'approved',
      approved_by: user.id,
      approved_at: new Date().toISOString(),
    }).eq('id', retro.id);
    setRetro(prev => prev ? { ...prev, status: 'approved' } : null);
    toast.success('Retrospective approved');
  };

  const saveEdit = async () => {
    if (!retro) return;
    try {
      const parsed = JSON.parse(editContent);
      await supabase.from('sprint_retrospectives').update({ content: parsed }).eq('id', retro.id);
      setRetro(prev => prev ? { ...prev, content: parsed } : null);
      setEditing(false);
      toast.success('Saved');
    } catch {
      toast.error('Invalid JSON format');
    }
  };

  const startEdit = () => {
    if (retro) {
      setEditContent(JSON.stringify(retro.content, null, 2));
      setEditing(true);
    }
  };

  const content = retro?.content;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Sprint Retrospective — {sprintName}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : !retro ? (
          <div className="text-center py-12">
            <Sparkles className="w-10 h-10 text-muted-foreground/40 mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">No retrospective generated yet</p>
            {canEdit && sprintStatus === 'completed' && (
              <Button onClick={generateRetro} disabled={generating} className="gap-1.5">
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {generating ? 'Generating...' : 'Generate AI Retrospective'}
              </Button>
            )}
            {sprintStatus !== 'completed' && (
              <p className="text-xs text-muted-foreground mt-2">Sprint must be completed to generate a retrospective</p>
            )}
          </div>
        ) : editing ? (
          <div className="space-y-4">
            <Textarea value={editContent} onChange={e => setEditContent(e.target.value)} rows={20} className="font-mono text-xs" />
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
              <Button onClick={saveEdit}>Save Changes</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Status */}
            <div className="flex items-center gap-2">
              <Badge variant={retro.status === 'approved' ? 'default' : 'secondary'}>
                {retro.status === 'approved' ? 'Approved' : 'Draft'}
              </Badge>
              {canEdit && (
                <div className="flex gap-1 ml-auto">
                  <Button variant="outline" size="sm" onClick={startEdit} className="gap-1 text-xs">
                    <Edit2 className="w-3 h-3" /> Edit
                  </Button>
                  {retro.status === 'draft' && (
                    <Button size="sm" onClick={approveRetro} className="gap-1 text-xs">
                      <Check className="w-3 h-3" /> Approve
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={generateRetro} disabled={generating} className="gap-1 text-xs">
                    <Sparkles className="w-3 h-3" /> Regenerate
                  </Button>
                </div>
              )}
            </div>

            {/* Summary */}
            {content?.summary && !isClient && (
              <Card>
                <CardContent className="pt-4">
                  <p className="text-sm text-foreground">{content.summary}</p>
                </CardContent>
              </Card>
            )}

            {/* For clients: summary only */}
            {isClient && content?.summary && (
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Sprint Summary</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{content.summary}</p>
                </CardContent>
              </Card>
            )}

            {/* Full content for non-clients */}
            {!isClient && (
              <>
                {content?.overview && (
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm">Sprint Overview</CardTitle></CardHeader>
                    <CardContent className="space-y-1 text-sm text-muted-foreground">
                      {content.overview.goal_vs_outcome && <p>{content.overview.goal_vs_outcome}</p>}
                      {content.overview.completion_percentage !== undefined && <p>Completion: {content.overview.completion_percentage}%</p>}
                      {content.overview.velocity_comparison && <p>{content.overview.velocity_comparison}</p>}
                    </CardContent>
                  </Card>
                )}

                {content?.went_well && content.went_well.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-success">✅ What Went Well</CardTitle></CardHeader>
                    <CardContent>
                      <ul className="space-y-1">
                        {content.went_well.map((item, i) => <li key={i} className="text-sm text-muted-foreground">• {item}</li>)}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {content?.didnt_go_well && content.didnt_go_well.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-destructive">❌ What Didn't Go Well</CardTitle></CardHeader>
                    <CardContent>
                      <ul className="space-y-1">
                        {content.didnt_go_well.map((item, i) => <li key={i} className="text-sm text-muted-foreground">• {item}</li>)}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {content?.improvements && content.improvements.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm text-primary">💡 Actionable Improvements</CardTitle></CardHeader>
                    <CardContent>
                      <ul className="space-y-1">
                        {content.improvements.map((item, i) => <li key={i} className="text-sm text-muted-foreground">• {item}</li>)}
                      </ul>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
