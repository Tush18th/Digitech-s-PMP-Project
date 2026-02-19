import { useState } from 'react';
import { UserPlus, Search } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import type { Member } from './types';

interface Props {
  projectId: string;
  existingMembers: Member[];
  onMemberAdded: (member: Member) => void;
}

const PROJECT_ROLES = [
  { value: 'admin', label: 'Project Admin' },
  { value: 'manager', label: 'Project Manager' },
  { value: 'lead', label: 'Team Lead' },
  { value: 'developer', label: 'Developer' },
  { value: 'client', label: 'Client (View-only)' },
];

export default function AddMemberDialog({ projectId, existingMembers, onMemberAdded }: Props) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [searchEmail, setSearchEmail] = useState('');
  const [selectedRole, setSelectedRole] = useState('developer');
  const [foundUser, setFoundUser] = useState<{ user_id: string; full_name: string; email: string } | null>(null);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const searchUser = async () => {
    if (!searchEmail.trim()) return;
    setSearching(true);
    setNotFound(false);
    setFoundUser(null);
    // Mock: no users found in DB
    setNotFound(true);
    setSearching(false);
  };

  const addMember = async () => {
    if (!foundUser) return;
    setAdding(true);
    // Mock: simulate adding member locally
    const mockMember = {
      id: `member-${Date.now()}`,
      user_id: foundUser.user_id,
      project_role: selectedRole,
      hourly_rate: null,
      profiles: { full_name: foundUser.full_name, email: foundUser.email },
    } as unknown as Member;
    onMemberAdded(mockMember);
    toast.success(`${foundUser.full_name || foundUser.email} added to project`);
    setOpen(false);
    setSearchEmail('');
    setFoundUser(null);
    setSelectedRole('developer');
    setAdding(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <UserPlus className="w-3.5 h-3.5" /> Add Member
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Add Team Member</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label>Search by email</Label>
            <div className="flex gap-2">
              <Input
                value={searchEmail}
                onChange={e => { setSearchEmail(e.target.value); setNotFound(false); setFoundUser(null); }}
                placeholder="user@example.com"
                onKeyDown={e => e.key === 'Enter' && searchUser()}
              />
              <Button variant="outline" size="icon" onClick={searchUser} disabled={searching}>
                <Search className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {notFound && (
            <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
              No user found with that email. They need to sign up first before being added to a project.
            </p>
          )}

          {foundUser && (
            <div className="p-3 rounded-lg border border-primary/20 bg-primary/5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                  {foundUser.full_name?.[0]?.toUpperCase() || '?'}
                </div>
                <div>
                  <p className="text-sm font-medium">{foundUser.full_name || 'Unknown'}</p>
                  <p className="text-xs text-muted-foreground">{foundUser.email}</p>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Project Role</Label>
                <Select value={selectedRole} onValueChange={setSelectedRole}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PROJECT_ROLES.map(r => (
                      <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={addMember} disabled={!foundUser || adding}>
              {adding ? 'Adding...' : 'Add to Project'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
