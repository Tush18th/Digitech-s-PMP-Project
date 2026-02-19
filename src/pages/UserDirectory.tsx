import { useState, useEffect, useMemo } from 'react';
import { Users, Loader2, Search, Filter } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface UserEntry {
  user_id: string;
  full_name: string;
  email: string | null;
  avatar_url: string | null;
  roles: string[];
  projects: { id: string; name: string; role: string }[];
  todayCheckedIn: boolean;
}

export default function UserDirectory() {
  const { hasRole } = useAuth();
  const [users, setUsers] = useState<UserEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [allProjects, setAllProjects] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    const fetchAll = async () => {
      // Mock data
      await new Promise(resolve => setTimeout(resolve, 800));

      const mockProfiles = [
        { user_id: 'u1', full_name: 'John Doe', email: 'john@example.com', avatar_url: null },
        { user_id: 'u2', full_name: 'Jane Smith', email: 'jane@example.com', avatar_url: null },
        { user_id: 'u3', full_name: 'Mike Johnson', email: 'mike@example.com', avatar_url: null },
      ];

      const mockRoles = [
        { user_id: 'u1', role: 'admin' },
        { user_id: 'u2', role: 'manager' },
        { user_id: 'u3', role: 'developer' },
      ];

      const mockProjectMembers = [
        { user_id: 'u1', project_id: 'p1', project_role: 'manager', projects: { id: 'p1', name: 'Website Redesign' } },
        { user_id: 'u2', project_id: 'p2', project_role: 'developer', projects: { id: 'p2', name: 'Mobile App Launch' } },
        { user_id: 'u3', project_id: 'p1', project_role: 'developer', projects: { id: 'p1', name: 'Website Redesign' } },
      ];

      const mockProjects = [
        { id: 'p1', name: 'Website Redesign' },
        { id: 'p2', name: 'Mobile App Launch' },
      ];

      const mockAttendance = [
        { user_id: 'u1' },
      ];

      setAllProjects(mockProjects);

      const roleMap: Record<string, string[]> = {};
      mockRoles.forEach((r: any) => {
        if (!roleMap[r.user_id]) roleMap[r.user_id] = [];
        roleMap[r.user_id].push(r.role);
      });

      const projectMap: Record<string, { id: string; name: string; role: string }[]> = {};
      mockProjectMembers.forEach((m: any) => {
        if (!projectMap[m.user_id]) projectMap[m.user_id] = [];
        const p = m.projects as any;
        if (p) projectMap[m.user_id].push({ id: p.id, name: p.name, role: m.project_role });
      });

      const checkedInSet = new Set(mockAttendance.map((a: any) => a.user_id));

      const entries: UserEntry[] = mockProfiles.map((p: any) => ({
        user_id: p.user_id,
        full_name: p.full_name,
        email: p.email,
        avatar_url: p.avatar_url,
        roles: roleMap[p.user_id] || [],
        projects: projectMap[p.user_id] || [],
        todayCheckedIn: checkedInSet.has(p.user_id),
      }));

      setUsers(entries);
      setLoading(false);
    };
    fetchAll();
  }, []);

  const filtered = useMemo(() => {
    return users.filter(u => {
      const matchesSearch = !search ||
        u.full_name.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase());
      const matchesRole = roleFilter === 'all' || u.roles.includes(roleFilter);
      const matchesProject = projectFilter === 'all' || u.projects.some(p => p.id === projectFilter);
      return matchesSearch && matchesRole && matchesProject;
    });
  }, [users, search, roleFilter, projectFilter]);

  if (loading) return (
    <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
  );

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-heading font-bold text-foreground">User Directory</h1>
        <p className="text-muted-foreground text-sm mt-1">{users.length} total users across all projects</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search users..." className="pl-9" />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Role" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
            <SelectItem value="manager">Manager</SelectItem>
            <SelectItem value="developer">Developer</SelectItem>
            <SelectItem value="client">Client</SelectItem>
          </SelectContent>
        </Select>
        <Select value={projectFilter} onValueChange={setProjectFilter}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="Project" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Projects</SelectItem>
            {allProjects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="grid grid-cols-[1fr_1fr_1fr_100px] gap-4 px-4 py-2.5 bg-muted/30 border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          <span>User</span>
          <span>Roles</span>
          <span>Active Projects</span>
          <span>Status</span>
        </div>
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">No users match your filters</div>
        ) : (
          <div className="divide-y divide-border">
            {filtered.map(u => (
              <div key={u.user_id} className="grid grid-cols-[1fr_1fr_1fr_100px] gap-4 px-4 py-3 items-center">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary shrink-0">
                    {u.full_name?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{u.full_name || 'Unnamed'}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{u.email}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {u.roles.map(r => (
                    <Badge key={r} variant="outline" className="capitalize text-[10px]">{r}</Badge>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {u.projects.slice(0, 3).map(p => (
                    <Badge key={p.id} variant="secondary" className="text-[10px]">{p.name}</Badge>
                  ))}
                  {u.projects.length > 3 && (
                    <Badge variant="secondary" className="text-[10px]">+{u.projects.length - 3}</Badge>
                  )}
                </div>
                <div>
                  <Badge variant="outline" className={`text-[10px] ${u.todayCheckedIn ? 'bg-success/10 text-success border-success/20' : 'bg-muted text-muted-foreground'}`}>
                    {u.todayCheckedIn ? 'Online' : 'Offline'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
