import { useState, useEffect } from 'react';
import { Users, Loader2, UserPlus, Mail, Shield, Clock, CheckCircle, XCircle, Pencil, Search } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import AddTeamMemberDialog from '@/components/team/AddTeamMemberDialog';
import EditUserDialog from '@/components/team/EditUserDialog';

interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  department: string | null;
  designation: string | null;
  is_active: boolean;
}

interface UserRole {
  user_id: string;
  role: string;
}

interface Invitation {
  id: string;
  email: string;
  name: string;
  invited_by: string;
  intended_system_role: string;
  status: string;
  created_at: string;
}

export default function Team() {
  const { hasRole, user } = useAuth();
  const isAdmin = hasRole('admin');
  const isManager = hasRole('admin') || hasRole('manager');

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [roles, setRoles] = useState<Record<string, string[]>>({});
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [editUserId, setEditUserId] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const fetchTeam = async () => {
    // Mock data
    await new Promise(resolve => setTimeout(resolve, 800));

    const mockProfiles: Profile[] = [
      { id: '1', user_id: 'u1', full_name: 'John Doe', email: 'john@example.com', avatar_url: null, department: 'Engineering', designation: 'Senior Developer', is_active: true },
      { id: '2', user_id: 'u2', full_name: 'Jane Smith', email: 'jane@example.com', avatar_url: null, department: 'Design', designation: 'UI/UX Designer', is_active: true },
      { id: '3', user_id: 'u3', full_name: 'Mike Johnson', email: 'mike@example.com', avatar_url: null, department: 'Marketing', designation: 'Marketing Manager', is_active: true },
    ];

    const mockRoles: UserRole[] = [
      { user_id: 'u1', role: 'admin' },
      { user_id: 'u2', role: 'employee' },
      { user_id: 'u3', role: 'manager' },
    ];

    const mockInvitations: Invitation[] = [
      { id: 'inv1', email: 'pending@example.com', name: 'Pending User', invited_by: 'u1', intended_system_role: 'employee', status: 'pending', created_at: new Date().toISOString() }
    ];

    setProfiles(mockProfiles);

    const roleMap: Record<string, string[]> = {};
    mockRoles.forEach((r: UserRole) => {
      if (!roleMap[r.user_id]) roleMap[r.user_id] = [];
      roleMap[r.user_id].push(r.role);
    });
    setRoles(roleMap);
    setInvitations(mockInvitations);
    setLoading(false);
  };

  useEffect(() => { fetchTeam(); }, []);

  const cancelInvitation = async (invId: string) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    setInvitations(prev => prev.filter(i => i.id !== invId));
    toast.success('Invitation cancelled');
  };

  const pendingInvitations = invitations.filter(i => i.status === 'pending');
  const profileList = profiles.map(p => ({ user_id: p.user_id, full_name: p.full_name }));

  const filteredProfiles = profiles.filter(p => {
    if (!search) return true;
    const s = search.toLowerCase();
    return p.full_name?.toLowerCase().includes(s) || p.email?.toLowerCase().includes(s) || p.department?.toLowerCase().includes(s);
  });

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Team</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {profiles.length} members{pendingInvitations.length > 0 && ` · ${pendingInvitations.length} pending`}
          </p>
        </div>
        {isManager && (
          <Button className="gap-1.5" onClick={() => setAddOpen(true)}>
            <UserPlus className="w-4 h-4" /> Add Team Member
          </Button>
        )}
      </div>

      {/* Search */}
      <div className="relative max-w-sm mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, email, department..." className="pl-9" />
      </div>

      <Tabs defaultValue="active" className="space-y-4">
        <TabsList>
          <TabsTrigger value="active" className="gap-1.5 text-xs">
            <Users className="w-3.5 h-3.5" /> Active ({profiles.filter(p => p.is_active !== false).length})
          </TabsTrigger>
          <TabsTrigger value="pending" className="gap-1.5 text-xs">
            <Clock className="w-3.5 h-3.5" /> Pending ({pendingInvitations.length})
          </TabsTrigger>
          <TabsTrigger value="inactive" className="gap-1.5 text-xs">
            <XCircle className="w-3.5 h-3.5" /> Inactive ({profiles.filter(p => p.is_active === false).length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active">
          <TeamList
            profiles={filteredProfiles.filter(p => p.is_active !== false)}
            roles={roles}
            isAdmin={isAdmin}
            onEdit={(userId) => { setEditUserId(userId); setEditOpen(true); }}
          />
        </TabsContent>

        <TabsContent value="pending">
          {pendingInvitations.length === 0 ? (
            <EmptyState icon={<Mail className="w-12 h-12 text-muted-foreground/40" />} title="No pending invitations" subtitle="Invite team members using the button above" />
          ) : (
            <div className="rounded-lg border border-border bg-card divide-y divide-border">
              {pendingInvitations.map(inv => (
                <div key={inv.id} className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-warning/10 flex items-center justify-center">
                      <Clock className="w-4 h-4 text-warning" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{inv.name || inv.email}</p>
                      <p className="text-xs text-muted-foreground">{inv.email}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">Invited {new Date(inv.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize text-xs">{inv.intended_system_role}</Badge>
                    <Badge variant="secondary" className="text-xs">Pending</Badge>
                    {isManager && (
                      <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive" onClick={() => cancelInvitation(inv.id)}>
                        <XCircle className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="inactive">
          <TeamList
            profiles={filteredProfiles.filter(p => p.is_active === false)}
            roles={roles}
            isAdmin={isAdmin}
            onEdit={(userId) => { setEditUserId(userId); setEditOpen(true); }}
          />
        </TabsContent>
      </Tabs>

      <AddTeamMemberDialog open={addOpen} onOpenChange={setAddOpen} onSuccess={fetchTeam} profiles={profileList} />
      <EditUserDialog open={editOpen} onOpenChange={setEditOpen} userId={editUserId} onSuccess={fetchTeam} profiles={profileList} />
    </div>
  );
}

function TeamList({ profiles, roles, isAdmin, onEdit }: {
  profiles: Profile[];
  roles: Record<string, string[]>;
  isAdmin: boolean;
  onEdit: (userId: string) => void;
}) {
  if (profiles.length === 0) {
    return <EmptyState icon={<Users className="w-12 h-12 text-muted-foreground/40" />} title="No members found" subtitle="Team members will appear here" />;
  }

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="grid grid-cols-[1fr_120px_120px_80px] gap-4 px-4 py-2.5 bg-muted/30 border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        <span>Member</span>
        <span>Department</span>
        <span>Role</span>
        <span></span>
      </div>
      <div className="divide-y divide-border">
        {profiles.map(profile => (
          <div key={profile.id} className="grid grid-cols-[1fr_120px_120px_80px] gap-4 px-4 py-3 items-center hover:bg-muted/20 transition-colors">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary shrink-0">
                {profile.full_name?.[0]?.toUpperCase() || '?'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{profile.full_name || 'Unnamed'}</p>
                <p className="text-[11px] text-muted-foreground truncate">{profile.email}</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground truncate">{profile.department || '—'}</p>
            <div className="flex gap-1 flex-wrap">
              {(roles[profile.user_id] || []).map(role => (
                <Badge key={role} variant="outline" className="capitalize text-[10px]">{role}</Badge>
              ))}
            </div>
            <div>
              {isAdmin && (
                <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => onEdit(profile.user_id)}>
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyState({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="text-center py-16">
      <div className="mx-auto mb-4">{icon}</div>
      <h3 className="text-lg font-heading font-semibold text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
    </div>
  );
}
