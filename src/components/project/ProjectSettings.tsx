import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Plus, Trash2, GripVertical, Settings2, Users, Palette, UserMinus } from 'lucide-react';
import { toast } from 'sonner';
import type { Project, Member, ProjectStatus } from './types';
import { DEFAULT_STATUSES } from './types';
import AddMemberDialog from './AddMemberDialog';
import InviteUserDialog from './InviteUserDialog';

interface Props {
  project: Project;
  setProject: React.Dispatch<React.SetStateAction<Project | null>>;
  members: Member[];
  setMembers: React.Dispatch<React.SetStateAction<Member[]>>;
  statuses: ProjectStatus[];
  setStatuses: React.Dispatch<React.SetStateAction<ProjectStatus[]>>;
  onRefetch: () => void;
}

const PROJECT_ICONS = ['📁', '🚀', '⚡', '🎯', '💡', '🔧', '📊', '🌟', '🏗️', '🎨', '📱', '🖥️', '🔒', '🌐', '📦'];
const PROJECT_COLORS = ['#3B82F6', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#F97316', '#14B8A6', '#6366F1'];
const PROJECT_ROLES = [
  { value: 'admin', label: 'Project Admin' },
  { value: 'manager', label: 'Project Manager' },
  { value: 'lead', label: 'Team Lead' },
  { value: 'developer', label: 'Developer' },
  { value: 'client', label: 'Client' },
];

export default function ProjectSettings({ project, setProject, members, setMembers, statuses, setStatuses, onRefetch }: Props) {
  const { hasRole } = useAuth();
  const canManage = hasRole('admin') || hasRole('manager');

  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description || '');
  const [code, setCode] = useState(project.project_code || '');
  const [icon, setIcon] = useState(project.icon || '📁');
  const [color, setColor] = useState(project.color || '#3B82F6');
  const [status, setStatus] = useState(project.status);
  const [startDate, setStartDate] = useState(project.start_date || '');
  const [endDate, setEndDate] = useState(project.end_date || '');
  const [projectType, setProjectType] = useState((project as any).project_type || 'hybrid');
  const [saving, setSaving] = useState(false);

  // Status management
  const [newStatusKey, setNewStatusKey] = useState('');
  const [newStatusLabel, setNewStatusLabel] = useState('');
  const [newStatusColor, setNewStatusColor] = useState('#6B7280');
  const [addStatusOpen, setAddStatusOpen] = useState(false);

  // Remove member
  const [removeMemberId, setRemoveMemberId] = useState<string | null>(null);

  const saveProject = async () => {
    setSaving(true);
    const { error } = await supabase.from('projects').update({
      name, description, project_code: code || null,
      icon, color, status,
      start_date: startDate || null, end_date: endDate || null,
      project_type: projectType,
    } as any).eq('id', project.id);
    if (error) toast.error('Failed to save');
    else {
      setProject(prev => prev ? { ...prev, name, description, project_code: code, icon, color, status, start_date: startDate || null, end_date: endDate || null, project_type: projectType } as any : prev);
      toast.success('Project saved');
    }
    setSaving(false);
  };

  const addStatus = async () => {
    if (!newStatusKey.trim() || !newStatusLabel.trim()) return;
    const maxOrder = statuses.reduce((m, s) => Math.max(m, s.sort_order), 0);
    const { data, error } = await supabase.from('project_statuses').insert({
      project_id: project.id,
      key: newStatusKey.trim().toLowerCase().replace(/\s+/g, '_'),
      label: newStatusLabel.trim(),
      color: newStatusColor,
      sort_order: maxOrder + 1,
    }).select().single();
    if (error) { toast.error(error.message); return; }
    setStatuses(prev => [...prev, data as unknown as ProjectStatus]);
    setAddStatusOpen(false);
    setNewStatusKey(''); setNewStatusLabel(''); setNewStatusColor('#6B7280');
    toast.success('Status added');
  };

  const deleteStatus = async (id: string) => {
    const { error } = await supabase.from('project_statuses').delete().eq('id', id);
    if (error) { toast.error(error.message); return; }
    setStatuses(prev => prev.filter(s => s.id !== id));
    toast.success('Status removed');
  };

  const initializeDefaultStatuses = async () => {
    const inserts = DEFAULT_STATUSES.map((s, i) => ({
      project_id: project.id, key: s.key, label: s.label, color: s.color, sort_order: i,
    }));
    const { data, error } = await supabase.from('project_statuses').insert(inserts).select();
    if (error) { toast.error(error.message); return; }
    setStatuses(data as unknown as ProjectStatus[]);
    toast.success('Default statuses initialized');
  };

  const updateMemberRole = async (memberId: string, newRole: string) => {
    const { error } = await supabase.from('project_members').update({ project_role: newRole }).eq('id', memberId);
    if (error) { toast.error('Failed to update role'); return; }
    setMembers(prev => prev.map(m => m.id === memberId ? { ...m, project_role: newRole } : m));
    toast.success('Role updated');
  };

  const removeMember = async () => {
    if (!removeMemberId) return;
    const { error } = await supabase.from('project_members').delete().eq('id', removeMemberId);
    if (error) { toast.error('Failed to remove member'); return; }
    setMembers(prev => prev.filter(m => m.id !== removeMemberId));
    setRemoveMemberId(null);
    toast.success('Member removed');
  };

  const handleMemberAdded = (member: Member) => {
    setMembers(prev => [...prev, member]);
  };

  if (!canManage) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Settings2 className="w-8 h-8 mx-auto mb-2 opacity-40" />
        <p className="text-sm">Only admins and managers can access project settings</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Identity & Branding */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Palette className="w-4 h-4" /> Identity & Branding</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Project Name</Label>
              <Input value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Project Code</Label>
              <Input value={code} onChange={e => setCode(e.target.value)} placeholder="e.g. ATL" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Icon</Label>
              <div className="flex gap-1 flex-wrap">
                {PROJECT_ICONS.map(ic => (
                  <button key={ic} onClick={() => setIcon(ic)}
                    className={`w-8 h-8 rounded border text-lg flex items-center justify-center transition-colors ${icon === ic ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/30'}`}>
                    {ic}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Color</Label>
              <div className="flex gap-1 flex-wrap">
                {PROJECT_COLORS.map(c => (
                  <button key={c} onClick={() => setColor(c)}
                    className={`w-8 h-8 rounded border-2 transition-all ${color === c ? 'border-foreground scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }} />
                ))}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="on_hold">On Hold</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Project Type</Label>
              <Select value={projectType} onValueChange={setProjectType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="milestone_based">Milestone-Based</SelectItem>
                  <SelectItem value="maintenance">Maintenance / Continuous</SelectItem>
                  <SelectItem value="hybrid">Hybrid</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground">
                {projectType === 'milestone_based' ? 'Tasks mapped to milestones for structured delivery' :
                 projectType === 'maintenance' ? 'Tasks created independently, no milestone mapping' :
                 'Milestones optional — unmapped tasks are general tasks'}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Start Date</Label>
              <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>End Date</Label>
              <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={saveProject} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
          </div>
        </CardContent>
      </Card>

      {/* Board Statuses */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2"><Settings2 className="w-4 h-4" /> Board Statuses</CardTitle>
            <div className="flex gap-2">
              {statuses.length === 0 && (
                <Button variant="outline" size="sm" onClick={initializeDefaultStatuses}>Initialize Defaults</Button>
              )}
              <Dialog open={addStatusOpen} onOpenChange={setAddStatusOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1"><Plus className="w-3.5 h-3.5" /> Add Status</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Add Board Status</DialogTitle></DialogHeader>
                  <div className="space-y-4 mt-2">
                    <div className="space-y-1.5">
                      <Label>Key (lowercase, no spaces)</Label>
                      <Input value={newStatusKey} onChange={e => setNewStatusKey(e.target.value)} placeholder="e.g. testing" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Label</Label>
                      <Input value={newStatusLabel} onChange={e => setNewStatusLabel(e.target.value)} placeholder="e.g. Testing" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Color</Label>
                      <div className="flex gap-1">
                        {PROJECT_COLORS.map(c => (
                          <button key={c} onClick={() => setNewStatusColor(c)}
                            className={`w-6 h-6 rounded border-2 ${newStatusColor === c ? 'border-foreground' : 'border-transparent'}`}
                            style={{ backgroundColor: c }} />
                        ))}
                      </div>
                    </div>
                    <Button onClick={addStatus} className="w-full">Add Status</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {statuses.length === 0 ? (
            <p className="text-sm text-muted-foreground">No custom statuses. Using defaults (To Do, In Progress, Review, Done).</p>
          ) : (
            <div className="space-y-2">
              {statuses.sort((a, b) => a.sort_order - b.sort_order).map(s => (
                <div key={s.id} className="flex items-center justify-between p-2 rounded border border-border">
                  <div className="flex items-center gap-3">
                    <GripVertical className="w-4 h-4 text-muted-foreground/40" />
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
                    <span className="text-sm font-medium">{s.label}</span>
                    <span className="text-xs text-muted-foreground">({s.key})</span>
                    {s.wip_limit > 0 && <Badge variant="outline" className="text-[10px]">WIP: {s.wip_limit}</Badge>}
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteStatus(s.id)}>
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Team Members */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2"><Users className="w-4 h-4" /> Team Members ({members.length})</CardTitle>
            <div className="flex gap-2">
              <AddMemberDialog projectId={project.id} existingMembers={members} onMemberAdded={handleMemberAdded} />
              <InviteUserDialog projectId={project.id} existingMembers={members} onMemberAdded={handleMemberAdded} />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {members.length === 0 ? (
            <p className="text-sm text-muted-foreground">No members assigned</p>
          ) : (
            <div className="space-y-2">
              {members.map(m => (
                <div key={m.id} className="flex items-center justify-between p-2 rounded border border-border">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary">
                      {m.profiles?.full_name?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{m.profiles?.full_name || 'Unknown'}</p>
                      <p className="text-xs text-muted-foreground">{m.profiles?.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select value={m.project_role} onValueChange={(v) => updateMemberRole(m.id, v)}>
                      <SelectTrigger className="h-7 w-[140px] text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {PROJECT_ROLES.map(r => (
                          <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setRemoveMemberId(m.id)}>
                      <UserMinus className="w-3.5 h-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Remove member confirmation */}
      <AlertDialog open={!!removeMemberId} onOpenChange={(open) => !open && setRemoveMemberId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove team member?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the member from this project. They will lose access to project tasks and data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={removeMember} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
