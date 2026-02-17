import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, X, Search, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}

interface MemberToAdd {
  user_id: string;
  full_name: string;
  email: string;
  project_role: string;
  hourly_rate: number | null;
  is_billable: boolean;
}

export default function CreateProjectDialog({ open, onOpenChange, onCreated }: Props) {
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  // Basics
  const [name, setName] = useState('');
  const [projectCode, setProjectCode] = useState('');
  const [description, setDescription] = useState('');
  const [methodology, setMethodology] = useState('kanban');
  const [status, setStatus] = useState('active');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [projectType, setProjectType] = useState<string>('hybrid');

  // Financial
  const [billingModel, setBillingModel] = useState('time_material');
  const [budget, setBudget] = useState<number>(0);
  const [hourlyRate, setHourlyRate] = useState<number>(0);
  const [currency, setCurrency] = useState('USD');

  // Team
  const [teamMembers, setTeamMembers] = useState<MemberToAdd[]>([]);
  const [searchEmail, setSearchEmail] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  // Governance
  const [requireTaskApproval, setRequireTaskApproval] = useState(false);
  const [requireTimelogApproval, setRequireTimelogApproval] = useState(true);
  const [requireWorklogCorrection, setRequireWorklogCorrection] = useState(true);
  const [enforcePredecessors, setEnforcePredecessors] = useState(false);
  const [lockOnCompletion, setLockOnCompletion] = useState(false);

  // Fetch org defaults on open
  useEffect(() => {
    if (!open) return;
    const fetchDefaults = async () => {
      const { data } = await supabase.from('organization_public').select('default_currency').limit(1).single();
      if (data) {
        setCurrency((data as any).default_currency || 'USD');
      }
    };
    fetchDefaults();
  }, [open]);

  const searchUsers = async () => {
    if (searchEmail.length < 2) return;
    setSearching(true);
    const { data } = await supabase.from('profiles')
      .select('user_id, full_name, email')
      .or(`email.ilike.%${searchEmail}%,full_name.ilike.%${searchEmail}%`)
      .limit(5);
    setSearchResults((data || []).filter(u => !teamMembers.some(m => m.user_id === u.user_id) && u.user_id !== user?.id));
    setSearching(false);
  };

  useEffect(() => {
    const t = setTimeout(searchUsers, 300);
    return () => clearTimeout(t);
  }, [searchEmail]);

  const addMember = (profile: any) => {
    setTeamMembers(prev => [...prev, {
      user_id: profile.user_id,
      full_name: profile.full_name,
      email: profile.email,
      project_role: 'developer',
      hourly_rate: null,
      is_billable: true,
    }]);
    setSearchEmail('');
    setSearchResults([]);
  };

  const removeMember = (userId: string) => {
    setTeamMembers(prev => prev.filter(m => m.user_id !== userId));
  };

  const updateMember = (userId: string, field: string, value: any) => {
    setTeamMembers(prev => prev.map(m => m.user_id === userId ? { ...m, [field]: value } : m));
  };

  const resetForm = () => {
    setName(''); setProjectCode(''); setDescription(''); setMethodology('kanban'); setStatus('active');
    setStartDate(''); setEndDate(''); setBillingModel('time_material'); setBudget(0); setHourlyRate(0);
    setCurrency('USD'); setTeamMembers([]); setRequireTaskApproval(false); setRequireTimelogApproval(true);
    setRequireWorklogCorrection(true); setEnforcePredecessors(false); setLockOnCompletion(false);
    setProjectType('hybrid');
  };

  const handleCreate = async () => {
    if (!name.trim()) { toast.error('Project name is required'); return; }
    setSubmitting(true);

    const { data, error } = await supabase.from('projects').insert({
      name: name.trim(),
      project_code: projectCode.trim() || null,
      description: description.trim(),
      methodology,
      status,
      start_date: startDate || null,
      end_date: endDate || null,
      billing_model: billingModel,
      budget,
      hourly_rate: hourlyRate,
      currency,
      require_task_approval: requireTaskApproval,
      require_timelog_approval: requireTimelogApproval,
      require_worklog_correction_approval: requireWorklogCorrection,
      enforce_predecessors: enforcePredecessors,
      lock_on_completion: lockOnCompletion,
      project_type: projectType,
      created_by: user?.id,
    } as any).select().single();

    if (error) {
      toast.error('Failed to create project: ' + error.message);
      setSubmitting(false);
      return;
    }

    // Add creator as manager
    if (data && user) {
      const members = [
        { project_id: data.id, user_id: user.id, project_role: 'manager', is_billable: true, hourly_rate: null as number | null },
        ...teamMembers.map(m => ({
          project_id: data.id,
          user_id: m.user_id,
          project_role: m.project_role,
          is_billable: m.is_billable,
          hourly_rate: m.hourly_rate,
        })),
      ];
      await supabase.from('project_members').insert(members);
    }

    toast.success('Project created!');
    onOpenChange(false);
    resetForm();
    setSubmitting(false);
    onCreated();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Project</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="basics" className="mt-2">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="basics">Basics</TabsTrigger>
            <TabsTrigger value="financial">Financial</TabsTrigger>
            <TabsTrigger value="team">Team</TabsTrigger>
            <TabsTrigger value="governance">Governance</TabsTrigger>
          </TabsList>

          <TabsContent value="basics" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Project Name *</Label>
                <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Atlas Platform" />
              </div>
              <div className="space-y-1.5">
                <Label>Project Code</Label>
                <Input value={projectCode} onChange={e => setProjectCode(e.target.value)} placeholder="e.g. ATL" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} placeholder="Brief project description..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Methodology</Label>
                <Select value={methodology} onValueChange={setMethodology}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="agile">Agile</SelectItem>
                    <SelectItem value="kanban">Kanban</SelectItem>
                    <SelectItem value="waterfall">Waterfall</SelectItem>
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
                  {projectType === 'milestone_based' ? 'Tasks are mapped to milestones for structured delivery' :
                   projectType === 'maintenance' ? 'Tasks created independently, no milestone mapping' :
                   'Milestones optional — unmapped tasks treated as general tasks'}
                </p>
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
                  </SelectContent>
                </Select>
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
          </TabsContent>

          <TabsContent value="financial" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Billing Model</Label>
                <Select value={billingModel} onValueChange={setBillingModel}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="time_material">Time & Material</SelectItem>
                    <SelectItem value="fixed_cost">Fixed Cost</SelectItem>
                    <SelectItem value="retainer">Retainer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Currency</Label>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'JPY', 'AED', 'SGD', 'CHF'].map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Project Budget ({currency})</Label>
                <Input type="number" value={budget} onChange={e => setBudget(Number(e.target.value))} min={0} step={100} />
              </div>
              <div className="space-y-1.5">
                <Label>Default Hourly Rate ({currency})</Label>
                <Input type="number" value={hourlyRate} onChange={e => setHourlyRate(Number(e.target.value))} min={0} step={0.5} />
                <p className="text-[10px] text-muted-foreground">Fallback rate for members without a custom rate</p>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="team" className="space-y-4 mt-4">
            <div className="space-y-1.5">
              <Label>Add Team Members</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input value={searchEmail} onChange={e => setSearchEmail(e.target.value)} placeholder="Search by name or email..." className="pl-9" />
              </div>
              {searchResults.length > 0 && (
                <div className="rounded-md border border-border bg-popover shadow-sm">
                  {searchResults.map(r => (
                    <button key={r.user_id} onClick={() => addMember(r)} className="w-full text-left px-3 py-2 hover:bg-accent text-sm flex justify-between items-center">
                      <div>
                        <span className="font-medium text-foreground">{r.full_name}</span>
                        <span className="text-muted-foreground ml-2 text-xs">{r.email}</span>
                      </div>
                      <Plus className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {teamMembers.length > 0 && (
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Members to add ({teamMembers.length})</Label>
                {teamMembers.map(m => (
                  <div key={m.user_id} className="flex items-center gap-2 p-2.5 rounded-md border border-border bg-muted/20">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{m.full_name}</p>
                      <p className="text-[10px] text-muted-foreground">{m.email}</p>
                    </div>
                    <Select value={m.project_role} onValueChange={v => updateMember(m.user_id, 'project_role', v)}>
                      <SelectTrigger className="w-[110px] h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="manager">Manager</SelectItem>
                        <SelectItem value="developer">Developer</SelectItem>
                        <SelectItem value="viewer">Viewer</SelectItem>
                        <SelectItem value="client">Client</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      placeholder="Rate"
                      value={m.hourly_rate ?? ''}
                      onChange={e => updateMember(m.user_id, 'hourly_rate', e.target.value ? Number(e.target.value) : null)}
                      className="w-[80px] h-8 text-xs"
                      min={0}
                    />
                    <div className="flex items-center gap-1">
                      <Switch checked={m.is_billable} onCheckedChange={v => updateMember(m.user_id, 'is_billable', v)} />
                      <span className="text-[10px] text-muted-foreground">Bill</span>
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => removeMember(m.user_id)}>
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {teamMembers.length === 0 && (
              <p className="text-xs text-muted-foreground py-4 text-center">You will be added as project manager automatically. Search above to add more members.</p>
            )}
          </TabsContent>

          <TabsContent value="governance" className="space-y-4 mt-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-md border border-border">
                <div>
                  <p className="text-sm font-medium text-foreground">Require Task Completion Approval</p>
                  <p className="text-[11px] text-muted-foreground">Tasks must be approved before marking as done</p>
                </div>
                <Switch checked={requireTaskApproval} onCheckedChange={setRequireTaskApproval} />
              </div>
              <div className="flex items-center justify-between p-3 rounded-md border border-border">
                <div>
                  <p className="text-sm font-medium text-foreground">Require Time Log Approval</p>
                  <p className="text-[11px] text-muted-foreground">Time logs need manager approval before billing</p>
                </div>
                <Switch checked={requireTimelogApproval} onCheckedChange={setRequireTimelogApproval} />
              </div>
              <div className="flex items-center justify-between p-3 rounded-md border border-border">
                <div>
                  <p className="text-sm font-medium text-foreground">Require Worklog Correction Approval</p>
                  <p className="text-[11px] text-muted-foreground">Manual time corrections require approval</p>
                </div>
                <Switch checked={requireWorklogCorrection} onCheckedChange={setRequireWorklogCorrection} />
              </div>
              <Separator />
              <div className="flex items-center justify-between p-3 rounded-md border border-border">
                <div>
                  <p className="text-sm font-medium text-foreground">Enforce Task Dependencies</p>
                  <p className="text-[11px] text-muted-foreground">Block task start until predecessors complete</p>
                </div>
                <Switch checked={enforcePredecessors} onCheckedChange={setEnforcePredecessors} />
              </div>
              <div className="flex items-center justify-between p-3 rounded-md border border-border">
                <div>
                  <p className="text-sm font-medium text-foreground">Lock Project on Completion</p>
                  <p className="text-[11px] text-muted-foreground">Make project read-only when marked completed</p>
                </div>
                <Switch checked={lockOnCompletion} onCheckedChange={setLockOnCompletion} />
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end gap-2 pt-4 border-t border-border mt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleCreate} disabled={submitting}>
            {submitting ? 'Creating...' : 'Create Project'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
