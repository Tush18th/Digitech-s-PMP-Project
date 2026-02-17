import { useState, useEffect } from 'react';
import { Shield, Plus, Pencil, Trash2, Loader2, Check, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAuditLog } from '@/hooks/useAuditLog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

interface Permission {
  id: string;
  key: string;
  label: string;
  category: string;
}

interface CustomRole {
  id: string;
  name: string;
  description: string;
  is_system: boolean;
  created_at: string;
}

interface RolePermission {
  role_id: string;
  permission_id: string;
}

interface Profile {
  user_id: string;
  full_name: string;
  email: string;
}

interface UserCustomRole {
  id: string;
  user_id: string;
  role_id: string;
  project_id: string | null;
}

export default function RoleManagement() {
  const { hasRole } = useAuth();
  const { logAction } = useAuditLog();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [roles, setRoles] = useState<CustomRole[]>([]);
  const [rolePerms, setRolePerms] = useState<RolePermission[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [userRoles, setUserRoles] = useState<UserCustomRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<CustomRole | null>(null);
  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);

  // Assign role dialog
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignUserId, setAssignUserId] = useState('');
  const [assignRoleId, setAssignRoleId] = useState('');

  const isAdmin = hasRole('admin');

  useEffect(() => {
    const fetchAll = async () => {
      const [permRes, rolesRes, rpRes, profilesRes, urRes] = await Promise.all([
        supabase.from('permissions').select('*').order('category'),
        supabase.from('custom_roles').select('*').order('is_system', { ascending: false }),
        supabase.from('role_permissions').select('role_id, permission_id'),
        supabase.from('profiles').select('user_id, full_name, email'),
        supabase.from('user_custom_roles').select('*'),
      ]);
      setPermissions((permRes.data as unknown as Permission[]) || []);
      setRoles((rolesRes.data as unknown as CustomRole[]) || []);
      setRolePerms((rpRes.data as unknown as RolePermission[]) || []);
      setProfiles((profilesRes.data as unknown as Profile[]) || []);
      setUserRoles((urRes.data as unknown as UserCustomRole[]) || []);
      setLoading(false);
    };
    fetchAll();
  }, []);

  const categories = [...new Set(permissions.map(p => p.category))];

  const openCreate = () => {
    setEditingRole(null);
    setRoleName('');
    setRoleDesc('');
    setSelectedPerms(new Set());
    setDialogOpen(true);
  };

  const openEdit = (role: CustomRole) => {
    setEditingRole(role);
    setRoleName(role.name);
    setRoleDesc(role.description);
    const perms = rolePerms.filter(rp => rp.role_id === role.id).map(rp => rp.permission_id);
    setSelectedPerms(new Set(perms));
    setDialogOpen(true);
  };

  const togglePerm = (permId: string) => {
    setSelectedPerms(prev => {
      const next = new Set(prev);
      if (next.has(permId)) next.delete(permId);
      else next.add(permId);
      return next;
    });
  };

  const handleSaveRole = async () => {
    if (!roleName.trim()) { toast.error('Role name is required'); return; }
    setSubmitting(true);

    if (editingRole) {
      const { error } = await supabase.from('custom_roles').update({
        name: roleName.trim(),
        description: roleDesc.trim(),
      }).eq('id', editingRole.id);

      if (error) { toast.error(error.message); setSubmitting(false); return; }

      // Update permissions
      await supabase.from('role_permissions').delete().eq('role_id', editingRole.id);
      if (selectedPerms.size > 0) {
        await supabase.from('role_permissions').insert(
          [...selectedPerms].map(pid => ({ role_id: editingRole.id, permission_id: pid }))
        );
      }

      await logAction('role_updated', 'custom_role', editingRole.id, { name: roleName });
      toast.success('Role updated');
    } else {
      const { data, error } = await supabase.from('custom_roles').insert({
        name: roleName.trim(),
        description: roleDesc.trim(),
      }).select().single();

      if (error) { toast.error(error.message); setSubmitting(false); return; }

      if (data && selectedPerms.size > 0) {
        await supabase.from('role_permissions').insert(
          [...selectedPerms].map(pid => ({ role_id: (data as any).id, permission_id: pid }))
        );
      }

      await logAction('role_created', 'custom_role', (data as any)?.id, { name: roleName });
      toast.success('Role created');
    }

    setDialogOpen(false);
    setSubmitting(false);
    // Refresh
    const [rolesRes, rpRes] = await Promise.all([
      supabase.from('custom_roles').select('*').order('is_system', { ascending: false }),
      supabase.from('role_permissions').select('role_id, permission_id'),
    ]);
    setRoles((rolesRes.data as unknown as CustomRole[]) || []);
    setRolePerms((rpRes.data as unknown as RolePermission[]) || []);
  };

  const handleDeleteRole = async (role: CustomRole) => {
    if (role.is_system) { toast.error('Cannot delete system roles'); return; }
    const { error } = await supabase.from('custom_roles').delete().eq('id', role.id);
    if (error) { toast.error(error.message); return; }
    await logAction('role_deleted', 'custom_role', role.id, { name: role.name });
    setRoles(prev => prev.filter(r => r.id !== role.id));
    toast.success('Role deleted');
  };

  const handleAssignRole = async () => {
    if (!assignUserId || !assignRoleId) { toast.error('Select a user and role'); return; }
    const { error } = await supabase.from('user_custom_roles').insert({
      user_id: assignUserId,
      role_id: assignRoleId,
      project_id: null,
    });
    if (error) {
      if (error.message.includes('duplicate')) toast.error('User already has this role');
      else toast.error(error.message);
      return;
    }
    await logAction('role_assigned', 'user_custom_role', assignUserId, {
      role_id: assignRoleId,
      role_name: roles.find(r => r.id === assignRoleId)?.name,
    });
    toast.success('Role assigned');
    setAssignOpen(false);
    const { data } = await supabase.from('user_custom_roles').select('*');
    setUserRoles((data as unknown as UserCustomRole[]) || []);
  };

  const handleRemoveUserRole = async (id: string) => {
    await supabase.from('user_custom_roles').delete().eq('id', id);
    setUserRoles(prev => prev.filter(ur => ur.id !== id));
    toast.success('Role removed');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="p-6 text-center">
        <Shield className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
        <h3 className="text-lg font-heading font-semibold text-foreground mb-1">Access Denied</h3>
        <p className="text-sm text-muted-foreground">Only administrators can manage roles</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Role Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Configure custom roles and permissions</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Shield className="w-3.5 h-3.5" /> Assign Role
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Assign Role to User</DialogTitle></DialogHeader>
              <div className="space-y-4 mt-2">
                <div className="space-y-1.5">
                  <Label>User</Label>
                  <Select value={assignUserId} onValueChange={setAssignUserId}>
                    <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                    <SelectContent>
                      {profiles.map(p => (
                        <SelectItem key={p.user_id} value={p.user_id}>
                          {p.full_name || p.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Role</Label>
                  <Select value={assignRoleId} onValueChange={setAssignRoleId}>
                    <SelectTrigger><SelectValue placeholder="Select role" /></SelectTrigger>
                    <SelectContent>
                      {roles.map(r => (
                        <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleAssignRole} className="w-full">Assign</Button>
              </div>
            </DialogContent>
          </Dialog>
          <Button onClick={openCreate} size="sm" className="gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Create Role
          </Button>
        </div>
      </div>

      <Tabs defaultValue="roles" className="space-y-4">
        <TabsList>
          <TabsTrigger value="roles">Roles ({roles.length})</TabsTrigger>
          <TabsTrigger value="assignments">Assignments ({userRoles.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="roles">
          <div className="grid gap-4">
            {roles.map(role => {
              const perms = rolePerms.filter(rp => rp.role_id === role.id);
              return (
                <div key={role.id} className="rounded-lg border border-border bg-card p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-heading font-semibold text-foreground">{role.name}</h3>
                        {role.is_system && <Badge variant="secondary" className="text-[10px]">System</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">{role.description}</p>
                      <p className="text-xs text-muted-foreground mt-2">{perms.length} permissions</p>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(role)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      {!role.is_system && (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteRole(role)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {perms.slice(0, 8).map(rp => {
                      const perm = permissions.find(p => p.id === rp.permission_id);
                      return perm ? (
                        <Badge key={rp.permission_id} variant="outline" className="text-[10px]">
                          {perm.label}
                        </Badge>
                      ) : null;
                    })}
                    {perms.length > 8 && (
                      <Badge variant="secondary" className="text-[10px]">+{perms.length - 8} more</Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="assignments">
          <div className="rounded-lg border border-border bg-card divide-y divide-border">
            {userRoles.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">No role assignments yet</div>
            ) : (
              userRoles.map(ur => {
                const profile = profiles.find(p => p.user_id === ur.user_id);
                const role = roles.find(r => r.id === ur.role_id);
                return (
                  <div key={ur.id} className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary">
                        {profile?.full_name?.[0]?.toUpperCase() || '?'}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{profile?.full_name || 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">{profile?.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{role?.name || 'Unknown'}</Badge>
                      {ur.project_id && <Badge variant="secondary" className="text-[10px]">Per-project</Badge>}
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveUserRole(ur.id)}>
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Create/Edit Role Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingRole ? 'Edit Role' : 'Create Role'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Role Name *</Label>
              <Input value={roleName} onChange={e => setRoleName(e.target.value)} placeholder="e.g. QA Lead" />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={roleDesc} onChange={e => setRoleDesc(e.target.value)} placeholder="Role description..." rows={2} />
            </div>
            <div className="space-y-3">
              <Label>Permissions</Label>
              {categories.map(cat => (
                <div key={cat} className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{cat}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {permissions.filter(p => p.category === cat).map(perm => (
                      <label key={perm.id} className="flex items-center gap-2 text-sm cursor-pointer">
                        <Checkbox
                          checked={selectedPerms.has(perm.id)}
                          onCheckedChange={() => togglePerm(perm.id)}
                        />
                        {perm.label}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveRole} disabled={submitting}>
                {submitting ? 'Saving...' : editingRole ? 'Update' : 'Create'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
