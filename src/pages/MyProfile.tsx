import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useAuditLog } from '@/hooks/useAuditLog';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  User, Shield, Bell, Settings, BarChart3, Sparkles,
  Save, Loader2, Camera, Plus, X, Lock
} from 'lucide-react';

interface ProfileData {
  full_name: string;
  email: string | null;
  phone: string | null;
  emergency_contact: string | null;
  address: string | null;
  date_of_birth: string | null;
  gender: string | null;
  employee_id: string | null;
  department: string | null;
  joining_date: string | null;
  status: string | null;
  avatar_url: string | null;
  primary_reporting_manager: string | null;
  secondary_reporting_manager: string | null;
}

interface Preferences {
  notify_task_assignment: boolean;
  notify_task_deadline: boolean;
  notify_task_overdue: boolean;
  notify_chat: boolean;
  notify_milestone: boolean;
  notify_invoice: boolean;
  notify_daily_summary: boolean;
  default_landing_page: string;
  default_task_view: string;
  date_format: string;
  theme: string;
}

interface Skill {
  id: string;
  skill_name: string;
  experience_level: string;
}

export default function MyProfile() {
  const { user, roles } = useAuth();
  const { logAction } = useAuditLog();
  const [activeTab, setActiveTab] = useState('basic');
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState('intermediate');
  const [managerName, setManagerName] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current: '', new_password: '', confirm: '' });
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      fetchProfile();
      fetchPreferences();
      fetchSkills();
    }
  }, [user]);

  const fetchProfile = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user!.id)
      .maybeSingle();
    if (data) {
      setProfile(data as unknown as ProfileData);
      if (data.primary_reporting_manager) {
        const { data: mgr } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('user_id', data.primary_reporting_manager)
          .maybeSingle();
        if (mgr) setManagerName(mgr.full_name);
      }
    }
  };

  const fetchPreferences = async () => {
    const { data } = await supabase
      .from('user_preferences' as any)
      .select('*')
      .eq('user_id', user!.id)
      .maybeSingle();
    if (data) {
      setPreferences(data as any);
    } else {
      // Create default preferences
      const defaults: Preferences = {
        notify_task_assignment: true, notify_task_deadline: true,
        notify_task_overdue: true, notify_chat: true,
        notify_milestone: true, notify_invoice: true,
        notify_daily_summary: false, default_landing_page: 'dashboard',
        default_task_view: 'board', date_format: 'DD/MM/YYYY', theme: 'light',
      };
      setPreferences(defaults);
      await supabase.from('user_preferences' as any).insert({ user_id: user!.id, ...defaults } as any);
    }
  };

  const fetchSkills = async () => {
    const { data } = await supabase
      .from('user_skills' as any)
      .select('*')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: true });
    if (data) setSkills(data as any);
  };

  const saveProfile = async () => {
    if (!profile || !user) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: profile.full_name,
        phone: profile.phone as any,
        emergency_contact: profile.emergency_contact as any,
        address: profile.address as any,
        date_of_birth: profile.date_of_birth as any,
        gender: profile.gender as any,
      } as any)
      .eq('user_id', user.id);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Profile updated', description: 'Your changes have been saved.' });
      await logAction('profile_updated', 'profile', user.id);
    }
    setSaving(false);
  };

  const savePreferences = async () => {
    if (!preferences || !user) return;
    setSaving(true);
    const { error } = await supabase
      .from('user_preferences' as any)
      .update(preferences as any)
      .eq('user_id', user.id);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Preferences saved', description: 'Your notification and work preferences have been updated.' });
    }
    setSaving(false);
  };

  const changePassword = async () => {
    if (passwordForm.new_password !== passwordForm.confirm) {
      toast({ title: 'Error', description: 'Passwords do not match.', variant: 'destructive' });
      return;
    }
    if (passwordForm.new_password.length < 8) {
      toast({ title: 'Error', description: 'Password must be at least 8 characters.', variant: 'destructive' });
      return;
    }
    setChangingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: passwordForm.new_password });
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Password changed', description: 'Your password has been updated successfully.' });
      setPasswordForm({ current: '', new_password: '', confirm: '' });
      await logAction('password_changed', 'account', user!.id);
    }
    setChangingPassword(false);
  };

  const addSkill = async () => {
    if (!newSkill.trim() || !user) return;
    const { data, error } = await supabase
      .from('user_skills' as any)
      .insert({ user_id: user.id, skill_name: newSkill.trim(), experience_level: newSkillLevel } as any)
      .select()
      .single();
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      setSkills([...skills, data as any]);
      setNewSkill('');
    }
  };

  const removeSkill = async (skillId: string) => {
    await supabase.from('user_skills' as any).delete().eq('id', skillId);
    setSkills(skills.filter(s => s.id !== skillId));
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast({ title: 'Invalid file type', description: 'Please upload a JPG, PNG, or WebP image.', variant: 'destructive' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Avatar must be under 5MB.', variant: 'destructive' });
      return;
    }

    setUploadingAvatar(true);
    const ext = file.name.split('.').pop();
    const filePath = `${user.id}/avatar.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      toast({ title: 'Upload failed', description: uploadError.message, variant: 'destructive' });
      setUploadingAvatar(false);
      return;
    }

    const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
    const avatarUrl = `${urlData.publicUrl}?t=${Date.now()}`;

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: avatarUrl } as any)
      .eq('user_id', user.id);

    if (updateError) {
      toast({ title: 'Error', description: updateError.message, variant: 'destructive' });
    } else {
      setProfile({ ...profile!, avatar_url: avatarUrl });
      toast({ title: 'Avatar updated', description: 'Your profile picture has been changed.' });
      await logAction('avatar_updated', 'profile', user.id);
    }
    setUploadingAvatar(false);
  };

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '??';

  if (!profile) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-5">
        <div className="relative group">
          <Avatar className="w-20 h-20 border-2 border-border">
            <AvatarImage src={profile.avatar_url || undefined} />
            <AvatarFallback className="text-xl font-heading font-bold bg-primary/10 text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          <label className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
            {uploadingAvatar ? (
              <Loader2 className="w-5 h-5 text-white animate-spin" />
            ) : (
              <Camera className="w-5 h-5 text-white" />
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleAvatarUpload}
              disabled={uploadingAvatar}
            />
          </label>
        </div>
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">{profile.full_name}</h1>
          <p className="text-sm text-muted-foreground">{profile.email}</p>
          <div className="flex items-center gap-2 mt-1">
            {roles.map(r => (
              <Badge key={r} variant="secondary" className="text-[11px] capitalize">{r}</Badge>
            ))}
            <Badge variant={profile.status === 'active' ? 'default' : 'destructive'} className="text-[11px] capitalize">
              {profile.status || 'active'}
            </Badge>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full justify-start flex-wrap h-auto gap-1 bg-muted/50 p-1">
          <TabsTrigger value="basic" className="gap-1.5 text-[13px]"><User className="w-3.5 h-3.5" />Basic Info</TabsTrigger>
          <TabsTrigger value="account" className="gap-1.5 text-[13px]"><Shield className="w-3.5 h-3.5" />Account</TabsTrigger>
          <TabsTrigger value="notifications" className="gap-1.5 text-[13px]"><Bell className="w-3.5 h-3.5" />Notifications</TabsTrigger>
          <TabsTrigger value="work" className="gap-1.5 text-[13px]"><Settings className="w-3.5 h-3.5" />Work Prefs</TabsTrigger>
          <TabsTrigger value="capacity" className="gap-1.5 text-[13px]"><BarChart3 className="w-3.5 h-3.5" />Capacity</TabsTrigger>
          <TabsTrigger value="skills" className="gap-1.5 text-[13px]"><Sparkles className="w-3.5 h-3.5" />Skills</TabsTrigger>
        </TabsList>

        {/* Basic Information */}
        <TabsContent value="basic">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Basic Information</CardTitle>
              <CardDescription>Update your personal details. Some fields are managed by your admin.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Editable fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name">Full Name</Label>
                  <Input id="full_name" value={profile.full_name} onChange={e => setProfile({ ...profile, full_name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" value={profile.phone || ''} onChange={e => setProfile({ ...profile, phone: e.target.value })} placeholder="+91 XXXXX XXXXX" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergency_contact">Emergency Contact</Label>
                  <Input id="emergency_contact" value={profile.emergency_contact || ''} onChange={e => setProfile({ ...profile, emergency_contact: e.target.value })} placeholder="Name & phone" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Input id="address" value={profile.address || ''} onChange={e => setProfile({ ...profile, address: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dob">Date of Birth</Label>
                  <Input id="dob" type="date" value={profile.date_of_birth || ''} onChange={e => setProfile({ ...profile, date_of_birth: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select value={profile.gender || ''} onValueChange={v => setProfile({ ...profile, gender: v })}>
                    <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                      <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              {/* Read-only fields */}
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" /> Managed by Admin
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Employee ID</Label>
                    <Input value={profile.employee_id || 'Not assigned'} disabled className="bg-muted/50" />
                  </div>
                  <div className="space-y-2">
                    <Label>Department</Label>
                    <Input value={profile.department || 'Not assigned'} disabled className="bg-muted/50" />
                  </div>
                  <div className="space-y-2">
                    <Label>Reporting Manager</Label>
                    <Input value={managerName || 'Not assigned'} disabled className="bg-muted/50" />
                  </div>
                  <div className="space-y-2">
                    <Label>Joining Date</Label>
                    <Input value={profile.joining_date || 'Not set'} disabled className="bg-muted/50" />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button onClick={saveProfile} disabled={saving} className="gap-2">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Account Settings */}
        <TabsContent value="account">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Account Settings</CardTitle>
              <CardDescription>Manage your password and security settings.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Login Email</Label>
                <Input value={user?.email || ''} disabled className="bg-muted/50" />
                <p className="text-[12px] text-muted-foreground">Contact your admin to change your login email.</p>
              </div>

              <Separator />

              <div>
                <h3 className="text-sm font-semibold mb-4">Change Password</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-lg">
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="new_pw">New Password</Label>
                    <Input id="new_pw" type="password" value={passwordForm.new_password} onChange={e => setPasswordForm({ ...passwordForm, new_password: e.target.value })} placeholder="Min 8 characters" />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="confirm_pw">Confirm Password</Label>
                    <Input id="confirm_pw" type="password" value={passwordForm.confirm} onChange={e => setPasswordForm({ ...passwordForm, confirm: e.target.value })} />
                  </div>
                </div>
                <Button onClick={changePassword} disabled={changingPassword || !passwordForm.new_password} className="mt-4 gap-2">
                  {changingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                  Update Password
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notification Preferences */}
        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Notification Preferences</CardTitle>
              <CardDescription>Control which in-app notifications you receive.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {preferences && (
                <>
                  {[
                    { key: 'notify_task_assignment' as const, label: 'Task Assignment', desc: 'When a task is assigned to you' },
                    { key: 'notify_task_deadline' as const, label: 'Task Deadline Alerts', desc: 'When task deadlines are approaching' },
                    { key: 'notify_task_overdue' as const, label: 'Task Overdue Alerts', desc: 'When your tasks are past due' },
                    { key: 'notify_chat' as const, label: 'Chat Messages', desc: 'New messages in project chats' },
                    { key: 'notify_milestone' as const, label: 'Milestone Updates', desc: 'Milestone status changes and approvals' },
                    { key: 'notify_invoice' as const, label: 'Invoice Notifications', desc: 'Invoice generation and status changes' },
                    { key: 'notify_daily_summary' as const, label: 'Daily Summary', desc: 'End-of-day summary of your activity' },
                  ].map(item => (
                    <div key={item.key} className="flex items-center justify-between py-2">
                      <div>
                        <p className="text-sm font-medium text-foreground">{item.label}</p>
                        <p className="text-[12px] text-muted-foreground">{item.desc}</p>
                      </div>
                      <Switch
                        checked={preferences[item.key]}
                        onCheckedChange={v => setPreferences({ ...preferences, [item.key]: v })}
                      />
                    </div>
                  ))}
                  <Separator />
                  <div className="flex justify-end">
                    <Button onClick={savePreferences} disabled={saving} className="gap-2">
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      Save Preferences
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Work Preferences */}
        <TabsContent value="work">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Work Preferences</CardTitle>
              <CardDescription>Customize your default views and settings.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {preferences && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Default Landing Page</Label>
                      <Select value={preferences.default_landing_page} onValueChange={v => setPreferences({ ...preferences, default_landing_page: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="dashboard">Dashboard</SelectItem>
                          <SelectItem value="tasks">My Tasks</SelectItem>
                          <SelectItem value="projects">Projects</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Default Task View</Label>
                      <Select value={preferences.default_task_view} onValueChange={v => setPreferences({ ...preferences, default_task_view: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="board">Board</SelectItem>
                          <SelectItem value="list">List</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Date Format</Label>
                      <Select value={preferences.date_format} onValueChange={v => setPreferences({ ...preferences, date_format: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                          <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                          <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Theme</Label>
                      <Select value={preferences.theme} onValueChange={v => setPreferences({ ...preferences, theme: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="light">Light</SelectItem>
                          <SelectItem value="dark">Dark</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Separator />
                  <div className="flex justify-end">
                    <Button onClick={savePreferences} disabled={saving} className="gap-2">
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      Save Preferences
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Capacity & Availability */}
        <TabsContent value="capacity">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Capacity & Availability</CardTitle>
              <CardDescription>Overview of your workload and availability (read-only).</CardDescription>
            </CardHeader>
            <CardContent>
              <CapacityView userId={user!.id} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Skills */}
        <TabsContent value="skills">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Skills & Expertise</CardTitle>
              <CardDescription>Add your skills to help project managers assign tasks efficiently.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {skills.map(skill => (
                  <Badge key={skill.id} variant="secondary" className="gap-1.5 py-1.5 px-3 text-[13px]">
                    {skill.skill_name}
                    <span className="text-[10px] text-muted-foreground capitalize">({skill.experience_level})</span>
                    <button onClick={() => removeSkill(skill.id)} className="ml-1 hover:text-destructive">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
                {skills.length === 0 && <p className="text-sm text-muted-foreground">No skills added yet.</p>}
              </div>

              <Separator />

              <div className="flex items-end gap-3">
                <div className="space-y-2 flex-1">
                  <Label>Skill Name</Label>
                  <Input value={newSkill} onChange={e => setNewSkill(e.target.value)} placeholder="e.g. React, Magento, QA" onKeyDown={e => e.key === 'Enter' && addSkill()} />
                </div>
                <div className="space-y-2 w-40">
                  <Label>Level</Label>
                  <Select value={newSkillLevel} onValueChange={setNewSkillLevel}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                      <SelectItem value="expert">Expert</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={addSkill} disabled={!newSkill.trim()} className="gap-1.5">
                  <Plus className="w-4 h-4" /> Add
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Capacity sub-component
function CapacityView({ userId }: { userId: string }) {
  const [stats, setStats] = useState({ assigned_tasks: 0, logged_hours: 0, working_hours: 8 });

  useEffect(() => {
    const fetchCapacity = async () => {
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

      const [tasksRes, logsRes, orgRes] = await Promise.all([
        supabase.from('tasks').select('id', { count: 'exact', head: true })
          .eq('assigned_to', userId).neq('status', 'done'),
        supabase.from('time_logs').select('duration_minutes')
          .eq('user_id', userId).gte('start_time', monthStart),
        supabase.from('organization').select('default_working_hours').limit(1).maybeSingle(),
      ]);

      const totalMinutes = (logsRes.data || []).reduce((sum, l) => sum + (l.duration_minutes || 0), 0);
      setStats({
        assigned_tasks: tasksRes.count || 0,
        logged_hours: Math.round(totalMinutes / 60 * 10) / 10,
        working_hours: (orgRes.data as any)?.default_working_hours || 8,
      });
    };
    fetchCapacity();
  }, [userId]);

  const workingDaysInMonth = 22;
  const totalCapacity = stats.working_hours * workingDaysInMonth;
  const utilization = totalCapacity > 0 ? Math.round((stats.logged_hours / totalCapacity) * 100) : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard label="Standard Working Hours" value={`${stats.working_hours}h / day`} />
      <StatCard label="Active Tasks" value={String(stats.assigned_tasks)} />
      <StatCard label="Hours Logged (This Month)" value={`${stats.logged_hours}h`} />
      <StatCard label="Utilization" value={`${utilization}%`} highlight={utilization > 100} />
    </div>
  );
}

function StatCard({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-[12px] text-muted-foreground mb-1">{label}</p>
      <p className={`text-xl font-heading font-bold ${highlight ? 'text-destructive' : 'text-foreground'}`}>{value}</p>
    </div>
  );
}
