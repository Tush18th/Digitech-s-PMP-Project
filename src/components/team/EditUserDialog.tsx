import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAuditLog } from '@/hooks/useAuditLog';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Save, UserX, UserCheck, Shield, AlertTriangle } from 'lucide-react';

const SYSTEM_ROLES = [
  { value: 'admin', label: 'Super Admin' },
  { value: 'manager', label: 'Manager' },
  { value: 'developer', label: 'Developer' },
  { value: 'client', label: 'Client' },
];

const DEPARTMENTS = [
  'Engineering', 'Design', 'Product', 'Marketing', 'Sales',
  'Human Resources', 'Finance', 'Operations', 'Quality Assurance', 'Support',
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string | null;
  onSuccess: () => void;
  profiles: { user_id: string; full_name: string }[];
}

export default function EditUserDialog({ open, onOpenChange, userId, onSuccess, profiles }: Props) {
  const { user: currentUser } = useAuth();
  const { logAction } = useAuditLog();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [currentRole, setCurrentRole] = useState('developer');

  useEffect(() => {
    if (open && userId) fetchUser();
  }, [open, userId]);

  const fetchUser = async () => {
    setLoading(true);
    const [profileRes, roleRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('user_id', userId!).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', userId!),
    ]);
    if (profileRes.data) setProfile(profileRes.data);
    if (roleRes.data?.length) setCurrentRole((roleRes.data[0] as any).role);
    setLoading(false);
  };

  const handleSave = async () => {
    if (!profile || !userId) return;
    setSaving(true);

    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: profile.full_name,
        phone: profile.phone,
        department: profile.department,
        designation: profile.designation,
        employee_id: profile.employee_id,
        employment_type: profile.employment_type,
        work_location: profile.work_location,
        joining_date: profile.joining_date,
        primary_reporting_manager: profile.primary_reporting_manager || null,
        title: profile.title,
      } as any)
      .eq('user_id', userId);

    if (error) {
      toast.error(error.message);
      setSaving(false);
      return;
    }

    // Update role if changed
    await supabase.from('user_roles').delete().eq('user_id', userId);
    await supabase.from('user_roles').insert({ user_id: userId, role: currentRole as any });

    await logAction('user_profile_edited', 'user', userId, {
      edited_by: currentUser?.id,
      role: currentRole,
    });

    toast.success('User updated successfully');
    setSaving(false);
    onSuccess();
    onOpenChange(false);
  };

  const toggleActive = async () => {
    if (!profile || !userId) return;
    const newStatus = profile.is_active === false;
    
    await supabase.from('profiles').update({
      is_active: newStatus,
      deactivated_at: newStatus ? null : new Date().toISOString(),
      deactivated_by: newStatus ? null : currentUser?.id,
    } as any).eq('user_id', userId);

    await logAction(newStatus ? 'user_activated' : 'user_deactivated', 'user', userId);
    toast.success(newStatus ? 'User activated' : 'User deactivated');
    setProfile({ ...profile, is_active: newStatus });
    onSuccess();
  };

  if (loading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!profile) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[85vh] p-0 gap-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Edit User — {profile.full_name}
          </DialogTitle>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant={profile.is_active !== false ? 'default' : 'destructive'} className="text-[10px]">
              {profile.is_active !== false ? 'Active' : 'Deactivated'}
            </Badge>
            <Badge variant="outline" className="text-[10px] capitalize">{currentRole}</Badge>
          </div>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(85vh-200px)]">
          <div className="px-6 py-4 space-y-4">
            <Tabs defaultValue="details">
              <TabsList className="w-full">
                <TabsTrigger value="details" className="flex-1 text-xs">Profile Details</TabsTrigger>
                <TabsTrigger value="access" className="flex-1 text-xs">Access & Role</TabsTrigger>
                <TabsTrigger value="actions" className="flex-1 text-xs">Admin Actions</TabsTrigger>
              </TabsList>

              <TabsContent value="details" className="space-y-3 mt-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Full Name</Label>
                    <Input value={profile.full_name || ''} onChange={e => setProfile({ ...profile, full_name: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Employee ID</Label>
                    <Input value={profile.employee_id || ''} onChange={e => setProfile({ ...profile, employee_id: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Phone</Label>
                    <Input value={profile.phone || ''} onChange={e => setProfile({ ...profile, phone: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Department</Label>
                    <Select value={profile.department || ''} onValueChange={v => setProfile({ ...profile, department: v })}>
                      <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Designation</Label>
                    <Input value={profile.designation || ''} onChange={e => setProfile({ ...profile, designation: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Title</Label>
                    <Input value={profile.title || ''} onChange={e => setProfile({ ...profile, title: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Work Location</Label>
                    <Input value={profile.work_location || ''} onChange={e => setProfile({ ...profile, work_location: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Joining Date</Label>
                    <Input type="date" value={profile.joining_date || ''} onChange={e => setProfile({ ...profile, joining_date: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Reporting Manager</Label>
                    <Select value={profile.primary_reporting_manager || ''} onValueChange={v => setProfile({ ...profile, primary_reporting_manager: v })}>
                      <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {profiles.filter(p => p.user_id !== userId).map(p => (
                          <SelectItem key={p.user_id} value={p.user_id}>{p.full_name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Employment Type</Label>
                    <Select value={profile.employment_type || 'full_time'} onValueChange={v => setProfile({ ...profile, employment_type: v })}>
                      <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="full_time">Full-time</SelectItem>
                        <SelectItem value="part_time">Part-time</SelectItem>
                        <SelectItem value="contract">Contract</SelectItem>
                        <SelectItem value="intern">Intern</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="access" className="space-y-4 mt-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">System Role</Label>
                  <Select value={currentRole} onValueChange={setCurrentRole}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {SYSTEM_ROLES.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Changing the role immediately updates the user's permissions across all modules.
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="actions" className="space-y-4 mt-4">
                <div className="rounded-lg border border-border p-4 space-y-3">
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-warning" />
                    Account Actions
                  </h4>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">{profile.is_active !== false ? 'Deactivate User' : 'Activate User'}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {profile.is_active !== false
                          ? 'Prevents the user from logging in and accessing the system.'
                          : 'Re-enables the user\'s access to the system.'}
                      </p>
                    </div>
                    <Button
                      variant={profile.is_active !== false ? 'destructive' : 'default'}
                      size="sm"
                      onClick={toggleActive}
                      className="gap-1.5"
                    >
                      {profile.is_active !== false ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                      {profile.is_active !== false ? 'Deactivate' : 'Activate'}
                    </Button>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </ScrollArea>

        <div className="px-6 py-4 border-t border-border flex justify-end gap-2 bg-muted/30">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving} className="gap-1.5">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
