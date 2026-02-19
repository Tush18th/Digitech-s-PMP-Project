import { useState } from 'react';
import { UserPlus, Mail } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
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

    // Mock: simulate checking if user exists
    await new Promise(r => setTimeout(r, 400));
    const alreadyMember = existingMembers.some(m => (m as any).email === email.trim().toLowerCase());
    if (alreadyMember) {
      toast.error('This user is already a project member');
      setAdding(false);
      return;
    }

    // Mock: simulate adding member
    const mockMember: Member = {
      id: `mock-${Date.now()}`,
      user_id: `mock-user-${Date.now()}`,
      project_role: selectedRole,
      hourly_rate: null,
      profiles: { full_name: email.split('@')[0], email: email.trim().toLowerCase() },
    } as unknown as Member;
    onMemberAdded(mockMember);
    toast.success(`${email} invited to project (mock)`);
    resetAndClose();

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
