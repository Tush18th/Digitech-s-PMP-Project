import { useState } from 'react';
import DOMPurify from 'dompurify';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useSOWVersions, SOW_SECTIONS, type SOW } from '@/hooks/useSOW';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  ArrowLeft, Sparkles, Save, RotateCcw, History, Activity, GitCompare,
  Loader2, AlertTriangle, Download, FileDown, Wand2, ChevronDown, MessageSquare,
  Eye, Paperclip,
} from 'lucide-react';
import { toast } from 'sonner';
import RichTextEditor from './RichTextEditor';
import SOWVersionCompare from './SOWVersionCompare';
import SOWComments from './SOWComments';
import SOWDocumentView from './SOWDocumentView';
import SOWAttachments from './SOWAttachments';

interface Props {
  sow: SOW | null;
  projectId: string;
  projectName: string;
  onBack: () => void;
  canManage: boolean;
  onRefresh: () => void;
}

export default function SOWDetail({ sow, projectId, projectName, onBack, canManage, onRefresh }: Props) {
  const { user, hasRole } = useAuth();
  const canResolveComments = hasRole('admin') || hasRole('manager');
  const { versions, activities, loading, saveVersion, updateVersionContent, fetchVersions } = useSOWVersions(sow?.id);

  const [editContent, setEditContent] = useState<Record<string, string>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [regeneratingSection, setRegeneratingSection] = useState<string | null>(null);
  const [aiMode, setAiMode] = useState<string | null>(null);
  const [clientRequirements, setClientRequirements] = useState('');
  const [changeSummary, setChangeSummary] = useState('');
  const [saving, setSaving] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [commentSection, setCommentSection] = useState<string | null>(null);

  if (!sow) return <div className="text-center py-8 text-muted-foreground">SOW not found</div>;

  const latestVersion = versions[0];
  const currentContent = isEditing ? editContent : (latestVersion?.content || {});
  const isDraft = sow.status === 'draft';

  const startEditing = () => {
    if (!canManage) { toast.error('You do not have permission to edit this SOW'); return; }
    setEditContent({ ...(latestVersion?.content || {}) });
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setEditContent({});
    setChangeSummary('');
  };

  const handleSave = async () => {
    if (!changeSummary.trim()) { toast.error('Please add a change summary'); return; }
    setSaving(true);

    let impactSummary = null;
    if (latestVersion && Object.keys(latestVersion.content).length > 0) {
      try {
        const resp = await supabase.functions.invoke('analyze-sow-changes', {
          body: { old_content: latestVersion.content, new_content: editContent, project_id: projectId },
        });
        if (resp.data?.impact) impactSummary = resp.data.impact;
      } catch { /* non-critical */ }
    }

    await saveVersion(editContent, changeSummary.trim(), impactSummary);
    setIsEditing(false);
    setEditContent({});
    setChangeSummary('');
    setSaving(false);
  };

  const generateWithAI = async () => {
    setGenerating(true);
    try {
      const resp = await supabase.functions.invoke('generate-sow', {
        body: { project_id: projectId, client_requirements: clientRequirements },
      });
      if (resp.error) throw new Error(resp.error.message || 'Failed to generate');
      if (resp.data?.content) {
        const htmlContent: Record<string, string> = {};
        for (const [key, value] of Object.entries(resp.data.content)) {
          htmlContent[key] = `<p>${(value as string).replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>')}</p>`;
        }
        setEditContent(htmlContent);
        setIsEditing(true);
        toast.success('AI draft generated — review and edit before saving');
        await supabase.from('sow_activity').insert({
          sow_id: sow.id, action: 'ai_generated', detail: 'AI-generated SOW draft', user_id: user?.id || null,
        });
      }
    } catch (e: any) {
      toast.error(e.message || 'Failed to generate SOW');
    }
    setGenerating(false);
  };

  const regenerateSection = async (sectionKey: string, mode?: string) => {
    setRegeneratingSection(sectionKey);
    setAiMode(mode || null);
    try {
      const extraInstruction = mode === 'detailed' ? ' Make it more detailed and comprehensive.' :
                               mode === 'concise' ? ' Make it more concise and to-the-point.' :
                               mode === 'improve' ? ' Improve the quality, clarity, and professionalism of this section.' : '';
      const resp = await supabase.functions.invoke('generate-sow', {
        body: {
          project_id: projectId,
          client_requirements: clientRequirements + extraInstruction,
          mode: 'regenerate_section',
          section_key: sectionKey,
          current_content: editContent[sectionKey],
        },
      });
      if (resp.data?.content?.[sectionKey]) {
        const html = `<p>${(resp.data.content[sectionKey] as string).replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>')}</p>`;
        setEditContent(prev => ({ ...prev, [sectionKey]: html }));
        toast.success('Section regenerated');
      }
    } catch {
      toast.error('Failed to regenerate section');
    }
    setRegeneratingSection(null);
    setAiMode(null);
  };

  const updateSOWStatus = async (newStatus: string) => {
    setUpdatingStatus(true);
    const { error } = await supabase.from('sows').update({ status: newStatus }).eq('id', sow.id);
    if (error) { toast.error(error.message); setUpdatingStatus(false); return; }
    if (newStatus === 'approved' && latestVersion) {
      await supabase.from('sow_versions').update({ is_locked: true }).eq('id', latestVersion.id);
    }
    await supabase.from('sow_activity').insert({
      sow_id: sow.id, action: 'status_changed', detail: `Status changed to ${newStatus.replace('_', ' ')}`, user_id: user?.id || null,
      version_id: latestVersion?.id || null,
    });
    toast.success(`Status updated to ${newStatus.replace('_', ' ')}`);
    setUpdatingStatus(false);
    onRefresh();
  };

  const exportSOW = async (format: 'pdf' | 'html') => {
    setExporting(true);
    try {
      const title = sow.title;
      const version = latestVersion?.version_number || 'v1.0';
      const status = sow.status.replace('_', ' ').toUpperCase();
      const date = new Date().toLocaleDateString();

      let html = `
        <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px;">
          <div style="text-align: center; margin-bottom: 40px; border-bottom: 2px solid #333; padding-bottom: 20px;">
            <h1 style="margin: 0; font-size: 24px;">${title}</h1>
            <p style="color: #666; margin: 8px 0;">${projectName}</p>
            ${sow.client_name ? `<p style="color: #666; margin: 4px 0;">Client: ${sow.client_name}</p>` : ''}
            <p style="color: #888; font-size: 12px; margin-top: 12px;">
              Version: ${version} | Status: ${status} | Date: ${date}
            </p>
          </div>
      `;
      for (const section of SOW_SECTIONS) {
        const content = currentContent[section.key];
        if (!content) continue;
        html += `
          <div style="margin-bottom: 24px;">
            <h2 style="font-size: 18px; border-bottom: 1px solid #ddd; padding-bottom: 8px; margin-bottom: 12px;">${section.label}</h2>
            <div style="font-size: 14px; line-height: 1.6;">${content}</div>
          </div>
        `;
      }
      html += '</div>';

      if (format === 'html') {
        const blob = new Blob([`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title></head><body>${html}</body></html>`], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${title.replace(/\s+/g, '_')}_${version}.html`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('HTML exported');
      } else {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title>
            <style>
              body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; }
              @media print { body { padding: 20px; } }
              table { border-collapse: collapse; width: 100%; margin: 12px 0; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background: #f5f5f5; }
            </style>
          </head><body>${html}</body></html>`);
          printWindow.document.close();
          setTimeout(() => { printWindow.print(); }, 500);
          toast.success('PDF print dialog opened');
        }
      }
    } catch (e) {
      toast.error('Export failed');
    }
    setExporting(false);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <h2 className="text-lg font-heading font-bold text-foreground">{sow.title}</h2>
          <div className="flex items-center gap-2 mt-0.5">
            {sow.client_name && <span className="text-xs text-muted-foreground">{sow.client_name}</span>}
            <Badge variant="outline" className="text-[10px] capitalize">{sow.status.replace('_', ' ')}</Badge>
            {latestVersion && <span className="text-xs text-muted-foreground">{latestVersion.version_number}</span>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Export */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs" disabled={exporting || Object.keys(currentContent).length === 0}>
                <Download className="w-3.5 h-3.5" /> Export <ChevronDown className="w-3 h-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => exportSOW('pdf')} className="gap-2">
                <FileDown className="w-3.5 h-3.5" /> Export as PDF
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportSOW('html')} className="gap-2">
                <FileDown className="w-3.5 h-3.5" /> Export as HTML
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {canManage && (
            <Select value={sow.status} onValueChange={updateSOWStatus} disabled={updatingStatus}>
              <SelectTrigger className="h-8 w-[150px] text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="under_review">Under Review</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="superseded">Superseded</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      <Tabs defaultValue="document" className="space-y-4">
        <TabsList className="bg-muted/60 p-1 h-auto flex-wrap gap-0.5">
          <TabsTrigger value="document" className="gap-1.5 text-xs"><Eye className="w-3.5 h-3.5" /> Document</TabsTrigger>
          {canManage && (
            <TabsTrigger value="editor" className="gap-1.5 text-xs"><Save className="w-3.5 h-3.5" /> Editor</TabsTrigger>
          )}
          <TabsTrigger value="attachments" className="gap-1.5 text-xs"><Paperclip className="w-3.5 h-3.5" /> Documents</TabsTrigger>
          <TabsTrigger value="comments" className="gap-1.5 text-xs"><MessageSquare className="w-3.5 h-3.5" /> Comments</TabsTrigger>
          <TabsTrigger value="versions" className="gap-1.5 text-xs"><History className="w-3.5 h-3.5" /> Versions ({versions.length})</TabsTrigger>
          <TabsTrigger value="compare" className="gap-1.5 text-xs"><GitCompare className="w-3.5 h-3.5" /> Compare</TabsTrigger>
          <TabsTrigger value="activity" className="gap-1.5 text-xs"><Activity className="w-3.5 h-3.5" /> Activity</TabsTrigger>
        </TabsList>

        {/* Document View Tab - Clean, read-only, paginated */}
        <TabsContent value="document">
          <SOWDocumentView
            title={sow.title}
            clientName={sow.client_name}
            projectName={projectName}
            status={sow.status}
            version={latestVersion || null}
            effectiveDate={sow.effective_date}
          />
        </TabsContent>

        {/* Editor Tab - Only for managers/admins */}
        {canManage && (
          <TabsContent value="editor" className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              {!isEditing ? (
                <>
                  <Button size="sm" variant="outline" onClick={startEditing} disabled={!latestVersion}>
                    Edit Current Version
                  </Button>
                  <Button size="sm" className="gap-1.5" onClick={generateWithAI} disabled={generating}>
                    {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    {generating ? 'Generating...' : 'Create with AI'}
                  </Button>
                  <Input
                    placeholder="Optional: client requirements for AI..."
                    value={clientRequirements}
                    onChange={e => setClientRequirements(e.target.value)}
                    className="text-xs h-8 flex-1 min-w-[200px]"
                  />
                </>
              ) : (
                <>
                  <Input
                    placeholder="Change summary (required)..."
                    value={changeSummary}
                    onChange={e => setChangeSummary(e.target.value)}
                    className="text-xs h-8 flex-1 min-w-[200px]"
                  />
                  <Button size="sm" onClick={handleSave} disabled={saving || !changeSummary.trim()} className="gap-1.5">
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Save as New Version
                  </Button>
                  <Button size="sm" variant="ghost" onClick={cancelEditing}>Cancel</Button>
                </>
              )}
            </div>

            {loading ? (
              <div className="text-center py-8 text-muted-foreground text-sm">Loading...</div>
            ) : Object.keys(currentContent).length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Sparkles className="w-8 h-8 mx-auto mb-3 text-muted-foreground/40" />
                  <p className="text-sm text-muted-foreground">No content yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Use "Create with AI" to generate a draft</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {SOW_SECTIONS.map(section => {
                  const content = currentContent[section.key];
                  if (!content && !isEditing) return null;
                  return (
                    <Card key={section.key}>
                      <CardHeader className="py-3 px-4">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-sm font-semibold">{section.label}</CardTitle>
                          <div className="flex items-center gap-1">
                            {!isEditing && (
                              <Button
                                variant="ghost" size="sm"
                                className={`h-7 text-xs gap-1 ${commentSection === section.key ? 'bg-primary/10 text-primary' : ''}`}
                                onClick={() => setCommentSection(commentSection === section.key ? null : section.key)}
                              >
                                <MessageSquare className="w-3 h-3" /> Comment
                              </Button>
                            )}
                            {isEditing && canManage && (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" className="gap-1 text-xs h-7" disabled={regeneratingSection === section.key}>
                                    {regeneratingSection === section.key ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <Wand2 className="w-3 h-3" />
                                    )}
                                    AI <ChevronDown className="w-2.5 h-2.5" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent>
                                  <DropdownMenuItem onClick={() => regenerateSection(section.key)}>
                                    <RotateCcw className="w-3.5 h-3.5 mr-2" /> Regenerate
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => regenerateSection(section.key, 'improve')}>
                                    <Sparkles className="w-3.5 h-3.5 mr-2" /> Improve
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => regenerateSection(section.key, 'detailed')}>
                                    <Wand2 className="w-3.5 h-3.5 mr-2" /> More detailed
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => regenerateSection(section.key, 'concise')}>
                                    <Wand2 className="w-3.5 h-3.5 mr-2" /> More concise
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="px-4 pb-4 pt-0">
                        {isEditing ? (
                          <RichTextEditor
                            content={editContent[section.key] || ''}
                            onChange={(html) => setEditContent(prev => ({ ...prev, [section.key]: html }))}
                            editable={true}
                            placeholder={`Write ${section.label.toLowerCase()} content...`}
                          />
                        ) : (
                          <div className="prose prose-sm max-w-none dark:prose-invert text-sm text-foreground/90"
                            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(content) }}
                          />
                        )}

                        {commentSection === section.key && (
                          <div className="mt-4 pt-4 border-t border-border">
                            <h4 className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                              <MessageSquare className="w-3 h-3" /> Comments on {section.label}
                            </h4>
                            <SOWComments
                              sowId={sow.id}
                              sectionKey={section.key}
                              canResolve={canResolveComments}
                            />
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {latestVersion?.ai_impact_summary && !isEditing && (
              <Card className="border-warning/30 bg-warning/5">
                <CardHeader className="py-3 px-4">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-warning" /> AI Change Impact Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 pt-0 space-y-2">
                  {latestVersion.ai_impact_summary.summary && (
                    <p className="text-sm text-foreground/90">{latestVersion.ai_impact_summary.summary}</p>
                  )}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {latestVersion.ai_impact_summary.timeline_impact && (
                      <div><span className="font-medium">Timeline:</span> {latestVersion.ai_impact_summary.timeline_impact}</div>
                    )}
                    {latestVersion.ai_impact_summary.budget_impact && (
                      <div><span className="font-medium">Budget:</span> {latestVersion.ai_impact_summary.budget_impact}</div>
                    )}
                    {latestVersion.ai_impact_summary.resource_impact && (
                      <div><span className="font-medium">Resources:</span> {latestVersion.ai_impact_summary.resource_impact}</div>
                    )}
                    {latestVersion.ai_impact_summary.risk_changes && (
                      <div><span className="font-medium">Risks:</span> {latestVersion.ai_impact_summary.risk_changes}</div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        )}

        {/* Attachments Tab */}
        <TabsContent value="attachments">
          <Card>
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Paperclip className="w-4 h-4" /> Reference Documents
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Upload external documents (Word, Excel, PDF) as references for this SOW.
              </p>
            </CardHeader>
            <CardContent className="px-4 pb-4 pt-0">
              <SOWAttachments sowId={sow.id} canManage={canManage} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Comments Tab */}
        <TabsContent value="comments">
          <Card>
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <MessageSquare className="w-4 h-4" /> All Comments
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4 pt-0">
              <SOWComments
                sowId={sow.id}
                canResolve={canResolveComments}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Versions Tab */}
        <TabsContent value="versions">
          {versions.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No versions yet</p>
          ) : (
            <div className="space-y-2">
              {versions.map(v => (
                <Card key={v.id}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{v.version_number}</span>
                        {v.is_locked && <Badge variant="outline" className="text-[10px]">Locked</Badge>}
                        {v.id === latestVersion?.id && <Badge className="text-[10px] bg-primary/10 text-primary">Current</Badge>}
                      </div>
                      {v.change_summary && <p className="text-xs text-muted-foreground mt-0.5">{v.change_summary}</p>}
                      <p className="text-[10px] text-muted-foreground mt-1">{new Date(v.created_at).toLocaleString()}</p>
                    </div>
                    <Badge variant="outline" className="text-[10px]">{Object.keys(v.content).length} sections</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="compare">
          <SOWVersionCompare versions={versions} />
        </TabsContent>

        <TabsContent value="activity">
          {activities.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No activity yet</p>
          ) : (
            <div className="space-y-2">
              {activities.map(a => (
                <div key={a.id} className="flex items-start gap-3 p-3 rounded-lg border border-border">
                  <Activity className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-foreground">{a.detail || a.action}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{new Date(a.created_at).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
