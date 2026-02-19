import { useState, useEffect } from 'react';
import { Users, Plus, Loader2, Edit2, Trash2, UserPlus, UserMinus, Crown } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAuditLog } from '@/hooks/useAuditLog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

interface Team {
  id: string;
  name: string;
  description: string | null;
  lead_id: string | null;
  status: string;
  created_at: string;
}

interface TeamMemberRow {
  id: string;
  team_id: string;
  user_id: string;
  role: string | null;
}

interface Profile {
  user_id: string;
  full_name: string;
  email: string | null;
}

export default function Teams() {
  const { user, hasRole } = useAuth();
  const { logAction } = useAuditLog();
  const canManage = hasRole('admin') || hasRole('manager');

  const [teams, setTeams] = useState<Team[]>([]);
  const [teamMembers, setTeamMembers] = useState<Record<string, TeamMemberRow[]>>({});
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [leadId, setLeadId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Add member dialog
  const [addMemberTeamId, setAddMemberTeamId] = useState<string | null>(null);
  const [addMemberUserId, setAddMemberUserId] = useState('');
  const [addMemberRole, setAddMemberRole] = useState('member');

  useEffect(() => {
    const fetch = async () => {
      // Mock data
      await new Promise(resolve => setTimeout(resolve, 800));

      const mockTeams: Team[] = [
        { id: '1', name: 'Engineering', description: 'Core development team', lead_id: 'u1', status: 'active', created_at: new Date().toISOString() },
        { id: '2', name: 'Design', description: 'UI/UX Design', lead_id: 'u2', status: 'active', created_at: new Date().toISOString() },
      ];

      const mockMembers: TeamMemberRow[] = [
        { id: 'tm1', team_id: '1', user_id: 'u1', role: 'lead' },
        { id: 'tm2', team_id: '1', user_id: 'u3', role: 'developer' },
        { id: 'tm3', team_id: '2', user_id: 'u2', role: 'lead' },
      ];

      const mockProfiles: Profile[] = [
        { user_id: 'u1', full_name: 'Alice Admin', email: 'alice@example.com' },
        { user_id: 'u2', full_name: 'Bob Builder', email: 'bob@example.com' },
        { user_id: 'u3', full_name: 'Charlie Coder', email: 'charlie@example.com' },
      ];

      setTeams(mockTeams);

      const map: Record<string, TeamMemberRow[]> = {};
      mockMembers.forEach(m => {
        if (!map[m.team_id]) map[m.team_id] = [];
        map[m.team_id].push(m);
      });
      setTeamMembers(map);

      setProfiles(mockProfiles);
      setLoading(false);
    };
    fetch();
  }, []);

  const getProfileName = (userId: string) => profiles.find(p => p.user_id === userId)?.full_name || 'Unknown';

  const resetForm = () => {
    setName(''); setDescription(''); setLeadId(''); setEditingId(null);
  };

  const openEdit = (t: Team) => {
    setEditingId(t.id);
    setName(t.name);
    setDescription(t.description || '');
    setLeadId(t.lead_id || '');
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!name.trim()) { toast.error('Team name is required'); return; }
    setSubmitting(true);

    await new Promise(resolve => setTimeout(resolve, 800));

    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      lead_id: leadId || null,
    };

    if (editingId) {
      setTeams(prev => prev.map(t => t.id === editingId ? { ...t, ...payload } : t));
      await logAction('team_updated', 'team', editingId, { name: payload.name });
      toast.success('Team updated');
    } else {
      const newTeam: Team = {
        id: 'team-' + Date.now(),
        ...payload,
        status: 'active',
        created_at: new Date().toISOString()
      };

      setTeams(prev => [...prev, newTeam]);
      await logAction('team_created', 'team', newTeam.id, { name: payload.name });
      toast.success('Team created');
    }

    setDialogOpen(false);
    resetForm();
    setSubmitting(false);
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    await new Promise(resolve => setTimeout(resolve, 500));

    setTeams(prev => prev.filter(t => t.id !== deleteId));
    const newMap = { ...teamMembers };
    delete newMap[deleteId];
    setTeamMembers(newMap);
    await logAction('team_deleted', 'team', deleteId);
    setDeleteId(null);
    toast.success('Team deleted');
  };

  const addMember = async () => {
    if (!addMemberTeamId || !addMemberUserId) return;
    const existing = (teamMembers[addMemberTeamId] || []).find(m => m.user_id === addMemberUserId);
    if (existing) { toast.error('User is already a member'); return; }

    await new Promise(resolve => setTimeout(resolve, 600));

    const newMember: TeamMemberRow = {
      id: 'tm-' + Date.now(),
      team_id: addMemberTeamId,
      user_id: addMemberUserId,
      role: addMemberRole || null,
    };

    setTeamMembers(prev => ({
      ...prev,
      [addMemberTeamId]: [...(prev[addMemberTeamId] || []), newMember],
    }));
    setAddMemberTeamId(null);
    setAddMemberUserId('');
    setAddMemberRole('member');
    toast.success('Member added');
  };

  const removeMember = async (teamId: string, memberId: string) => {
    await new Promise(resolve => setTimeout(resolve, 400));

    setTeamMembers(prev => ({
      ...prev,
      [teamId]: (prev[teamId] || []).filter(m => m.id !== memberId),
    }));
    toast.success('Member removed');
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Teams</h1>
          <p className="text-muted-foreground text-sm mt-1">{teams.length} teams</p>
        </div>
        {canManage && (
          <Dialog open={dialogOpen} onOpenChange={open => { setDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="gap-1.5"><Plus className="w-4 h-4" /> Create Team</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[450px]">
              <DialogHeader>
                <DialogTitle>{editingId ? 'Edit Team' : 'Create Team'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-2">
                <div className="space-y-1.5">
                  <Label>Team Name *</Label>
                  <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Engineering" />
                </div>
                <div className="space-y-1.5">
                  <Label>Description</Label>
                  <Textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} />
                </div>
                <div className="space-y-1.5">
                  <Label>Team Lead</Label>
                  <Select value={leadId} onValueChange={setLeadId}>
                    <SelectTrigger><SelectValue placeholder="Select lead" /></SelectTrigger>
                    <SelectContent>
                      {profiles.map(p => (
                        <SelectItem key={p.user_id} value={p.user_id}>{p.full_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleSubmit} disabled={submitting} className="w-full">
                  {submitting ? 'Saving...' : editingId ? 'Update Team' : 'Create Team'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {teams.length === 0 ? (
        <div className="text-center py-16">
          <Users className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <h3 className="text-lg font-heading font-semibold text-foreground mb-1">No teams yet</h3>
          <p className="text-sm text-muted-foreground">Create teams to organize your workforce</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {teams.map(team => {
            const members = teamMembers[team.id] || [];
            return (
              <Card key={team.id} className="border border-border">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Users className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-sm font-medium">{team.name}</CardTitle>
                        {team.description && <p className="text-xs text-muted-foreground mt-0.5">{team.description}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-[10px]">{members.length} members</Badge>
                      {team.lead_id && (
                        <Badge variant="outline" className="text-[10px] gap-1">
                          <Crown className="w-3 h-3" /> {getProfileName(team.lead_id)}
                        </Badge>
                      )}
                      {canManage && (
                        <>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setAddMemberTeamId(team.id)}>
                            <UserPlus className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(team)}>
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDeleteId(team.id)}>
                            <Trash2 className="w-3.5 h-3.5 text-destructive" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </CardHeader>
                {members.length > 0 && (
                  <CardContent className="pt-0">
                    <div className="flex flex-wrap gap-2">
                      {members.map(m => (
                        <div key={m.id} className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted text-xs">
                          <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-semibold text-primary">
                            {getProfileName(m.user_id)[0]?.toUpperCase()}
                          </div>
                          <span className="text-foreground">{getProfileName(m.user_id)}</span>
                          {m.role && <span className="text-muted-foreground">({m.role})</span>}
                          {canManage && (
                            <button onClick={() => removeMember(team.id, m.id)} className="ml-1 text-muted-foreground hover:text-destructive">
                              <UserMinus className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Add member dialog */}
      <Dialog open={!!addMemberTeamId} onOpenChange={open => { if (!open) setAddMemberTeamId(null); }}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader><DialogTitle>Add Team Member</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>User</Label>
              <Select value={addMemberUserId} onValueChange={setAddMemberUserId}>
                <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                <SelectContent>
                  {profiles.filter(p => !(teamMembers[addMemberTeamId || ''] || []).some(m => m.user_id === p.user_id)).map(p => (
                    <SelectItem key={p.user_id} value={p.user_id}>{p.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Input value={addMemberRole} onChange={e => setAddMemberRole(e.target.value)} placeholder="e.g. member, lead" />
            </div>
            <Button onClick={addMember} disabled={!addMemberUserId} className="w-full">Add Member</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete team?</AlertDialogTitle>
            <AlertDialogDescription>This will delete the team and remove all member assignments.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
