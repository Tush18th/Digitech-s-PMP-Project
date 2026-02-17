import { useState } from 'react';
import { UserPlus, Mail } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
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

export default function InviteUserDialog({ projectId, existingMembers, onMemberAdded }: Props) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [selectedRole, setSelectedRole] = useState('developer');
  const [isBillable, setIsBillable] = useState(true);
  const [adding, setAdding] = useState(false);

  const handleInvite = async () => {
    if (!email.trim()) { toast.error('Email is required'); return; }
    setAdding(true);

    // Check if user already exists in system
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('user_id, full_name, email')
      .eq('email', email.trim().toLowerCase())
      .maybeSingle();

    if (existingProfile) {
      // Check if already a member
      const alreadyMember = existingMembers.some(m => m.user_id === existingProfile.user_id);
      if (alreadyMember) {
        toast.error('This user is already a project member');
        setAdding(false);
        return;
      }

      // Add existing user to project
      const { data, error } = await supabase.from('project_members').insert({
        project_id: projectId,
        user_id: existingProfile.user_id,
        project_role: selectedRole,
        is_billable: isBillable,
      }).select('id, user_id, project_role, hourly_rate, profiles!project_members_user_id_profiles_fkey(full_name, email)').single();

      if (error) {
        toast.error('Failed to add member: ' + error.message);
      } else if (data) {
        onMemberAdded(data as unknown as Member);
        toast.success(`${existingProfile.full_name || existingProfile.email} added to project`);
        if (user) {
          await supabase.rpc('insert_audit_log', {
            _user_id: user.id,
            _action: 'member_added',
            _entity_type: 'project',
            _entity_id: projectId,
            _detail: { role: selectedRole, member_email: existingProfile.email, member_user_id: existingProfile.user_id },
          });
        }
        resetAndClose();
      }
    } else {
      // User doesn't exist - show message (skip email for now)
      toast.info(`No account found for ${email}. The user needs to sign up first, then they can be added to the project.`);
    }

    setAdding(false);
  };

  const resetAndClose = () => {
    setOpen(false);
    setName('');
    setEmail('');
    setSelectedRole('developer');
    setIsBillable(true);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Mail className="w-3.5 h-3.5" /> Invite User
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Invite User to Project</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label>Full Name (optional)</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="John Doe" />
          </div>
          <div className="space-y-1.5">
            <Label>Email Address</Label>
            <Input value={email} onChange={e => setEmail(e.target.value)} placeholder="user@example.com" type="email" />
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
          <div className="flex items-center justify-between">
            <Label>Billable</Label>
            <Switch checked={isBillable} onCheckedChange={setIsBillable} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={resetAndClose}>Cancel</Button>
            <Button onClick={handleInvite} disabled={adding || !email.trim()}>
              {adding ? 'Adding...' : 'Add to Project'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
