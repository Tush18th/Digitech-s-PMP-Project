import { useState, useEffect } from 'react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAuditLog } from '@/hooks/useAuditLog';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  User, Briefcase, MapPin, Shield, FileText, GraduationCap,
  Building, Mail, Loader2, CheckCircle
} from 'lucide-react';

const SYSTEM_ROLES = [
  { value: 'admin', label: 'Super Admin' },
  { value: 'manager', label: 'Manager / Team Lead' },
  { value: 'developer', label: 'Developer' },
  { value: 'client', label: 'Client' },
];

const EMPLOYMENT_TYPES = [
  { value: 'full_time', label: 'Full-time' },
  { value: 'part_time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'intern', label: 'Intern' },
  { value: 'freelancer', label: 'Freelancer' },
];

const DEPARTMENTS = [
  'Engineering', 'Design', 'Product', 'Marketing', 'Sales',
  'Human Resources', 'Finance', 'Operations', 'Quality Assurance', 'Support',
];

const DESIGNATIONS = [
  'Junior Developer', 'Developer', 'Senior Developer', 'Lead Developer',
  'Associate Designer', 'Designer', 'Senior Designer',
  'Project Manager', 'Senior Project Manager',
  'Team Lead', 'Engineering Manager', 'Director', 'VP',
  'QA Engineer', 'Senior QA Engineer', 'Business Analyst',
  'DevOps Engineer', 'Data Analyst', 'Intern',
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  profiles: { user_id: string; full_name: string }[];
}

export default function AddTeamMemberDialog({ open, onOpenChange, onSuccess, profiles }: Props) {
  const { user } = useAuth();
  const { logAction } = useAuditLog();
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1);

  // Basic Information
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [personalEmail, setPersonalEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [address, setAddress] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [sameAddress, setSameAddress] = useState(false);

  // Employment Details
  const [employeeId, setEmployeeId] = useState('');
  const [department, setDepartment] = useState('');
  const [designation, setDesignation] = useState('');
  const [reportingManager, setReportingManager] = useState('');
  const [systemRole, setSystemRole] = useState('developer');
  const [employmentType, setEmploymentType] = useState('full_time');
  const [joiningDate, setJoiningDate] = useState('');
  const [workLocation, setWorkLocation] = useState('');
  const [shiftTiming, setShiftTiming] = useState('');
  const [probationEndDate, setProbationEndDate] = useState('');
  const [title, setTitle] = useState('');

  // Professional Details
  const [highestQualification, setHighestQualification] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [skillSet, setSkillSet] = useState('');
  const [sourceOfHire, setSourceOfHire] = useState('');
  const [currentSalary, setCurrentSalary] = useState('');

  // Compliance
  const [uanNumber, setUanNumber] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');

  const resetForm = () => {
    setStep(1);
    setFirstName(''); setLastName(''); setEmail(''); setPersonalEmail('');
    setPhone(''); setDateOfBirth(''); setGender(''); setBloodGroup('');
    setAddress(''); setPermanentAddress(''); setSameAddress(false);
    setEmployeeId(''); setDepartment(''); setDesignation('');
    setReportingManager(''); setSystemRole('developer'); setEmploymentType('full_time');
    setJoiningDate(''); setWorkLocation(''); setShiftTiming('');
    setProbationEndDate(''); setTitle('');
    setHighestQualification(''); setExperienceYears(''); setSkillSet('');
    setSourceOfHire(''); setCurrentSalary('');
    setUanNumber(''); setAadhaarNumber(''); setPanNumber('');
    setBankName(''); setBankAccountNumber(''); setBankIfsc('');
  };

  const handleSubmit = async () => {
    if (!email.trim()) { toast.error('Official email is required'); return; }
    if (!firstName.trim()) { toast.error('First name is required'); return; }
    setSubmitting(true);

    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();

    // Check for existing user
    /*
    const { data: existing } = await supabase
      .from('profiles')
      .select('user_id')
      .eq('email', email.trim().toLowerCase())
      .maybeSingle();

    if (existing) {
      toast.error('A user with this email already exists');
      setSubmitting(false);
      return;
    }

    // Check for duplicate pending invitation
    const { data: existingInv } = await supabase
      .from('invitations')
      .select('id')
      .eq('email', email.trim().toLowerCase())
      .eq('status', 'pending')
      .maybeSingle();

    if (existingInv) {
      toast.error('A pending invitation already exists for this email');
      setSubmitting(false);
      return;
    }
    */

    // Simulate API delay
    await new Promise(r => setTimeout(r, 600));

    // Create invitation with all metadata (MOCK)
    /*
    const { error } = await supabase.from('invitations').insert({
      email: email.trim().toLowerCase(),
      name: fullName,
      invited_by: user!.id,
      intended_system_role: systemRole,
    });

    if (error) {
      toast.error('Failed to create invitation: ' + error.message);
      setSubmitting(false);
      return;
    }
    */

    // Store the onboarding details in a pending_onboarding metadata
    // We'll store it so that when the user registers, the trigger can populate profile
    // For now we'll create a pre-populated profile stub if the user is being invited
    // The actual profile gets created on signup via trigger, but we log the metadata

    if (user) {
      await logAction('team_member_onboarded', 'system', null, {
        email: email.trim(),
        full_name: fullName,
        employee_id: employeeId,
        department,
        designation,
        employment_type: employmentType,
        reporting_manager: reportingManager,
        work_location: workLocation,
        joining_date: joiningDate,
        intended_role: systemRole,
      });
    }

    toast.success(`Invitation created for ${fullName}. They'll appear as active once they sign up.`);

    resetForm();
    onOpenChange(false);
    onSuccess();
    setSubmitting(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) resetForm(); onOpenChange(v); }}>
      <DialogContent className="sm:max-w-[700px] max-h-[85vh] p-0 gap-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <User className="w-5 h-5 text-primary" />
            Add New Team Member
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            Complete the onboarding details below. Required fields are marked with *.
          </p>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(85vh-180px)]">
          <div className="px-6 py-4">
            <Accordion type="multiple" defaultValue={['basic', 'employment']} className="space-y-2">
              {/* Basic Information */}
              <AccordionItem value="basic" className="border rounded-lg px-4">
                <AccordionTrigger className="hover:no-underline py-3">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <User className="w-4 h-4 text-primary" />
                    Basic Information
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">First Name *</Label>
                      <Input value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="Tushar" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Last Name *</Label>
                      <Input value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Shukla" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Official Email *</Label>
                      <Input value={email} onChange={e => setEmail(e.target.value)} placeholder="user@company.com" type="email" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Personal Email</Label>
                      <Input value={personalEmail} onChange={e => setPersonalEmail(e.target.value)} placeholder="user@gmail.com" type="email" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Phone *</Label>
                      <Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 XXXXX XXXXX" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Date of Birth</Label>
                      <Input value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} type="date" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Gender</Label>
                      <Select value={gender} onValueChange={setGender}>
                        <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Blood Group</Label>
                      <Select value={bloodGroup} onValueChange={setBloodGroup}>
                        <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => (
                            <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5 col-span-2">
                      <Label className="text-xs">Present Address</Label>
                      <Textarea value={address} onChange={e => setAddress(e.target.value)} placeholder="Address line 1, City, State, PIN" rows={2} />
                    </div>
                    <div className="col-span-2">
                      <label className="flex items-center gap-2 text-xs cursor-pointer mb-1.5">
                        <input type="checkbox" checked={sameAddress} onChange={e => { setSameAddress(e.target.checked); if (e.target.checked) setPermanentAddress(address); }} className="rounded" />
                        Permanent address same as present
                      </label>
                      {!sameAddress && (
                        <div className="space-y-1.5">
                          <Label className="text-xs">Permanent Address</Label>
                          <Textarea value={permanentAddress} onChange={e => setPermanentAddress(e.target.value)} rows={2} />
                        </div>
                      )}
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Employment Details */}
              <AccordionItem value="employment" className="border rounded-lg px-4">
                <AccordionTrigger className="hover:no-underline py-3">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Briefcase className="w-4 h-4 text-primary" />
                    Employment Details
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Employee ID</Label>
                      <Input value={employeeId} onChange={e => setEmployeeId(e.target.value)} placeholder="EMP-001" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Department *</Label>
                      <Select value={department} onValueChange={setDepartment}>
                        <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          {DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Designation</Label>
                      <Select value={designation} onValueChange={setDesignation}>
                        <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          {DESIGNATIONS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Title</Label>
                      <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Sr. Software Engineer" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Reporting Manager</Label>
                      <Select value={reportingManager} onValueChange={setReportingManager}>
                        <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          {profiles.map(p => (
                            <SelectItem key={p.user_id} value={p.user_id}>{p.full_name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">System Role *</Label>
                      <Select value={systemRole} onValueChange={setSystemRole}>
                        <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {SYSTEM_ROLES.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Employment Type *</Label>
                      <Select value={employmentType} onValueChange={setEmploymentType}>
                        <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {EMPLOYMENT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Date of Joining</Label>
                      <Input value={joiningDate} onChange={e => setJoiningDate(e.target.value)} type="date" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Work Location</Label>
                      <Input value={workLocation} onChange={e => setWorkLocation(e.target.value)} placeholder="e.g. Remote / Mumbai Office" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Shift Timing</Label>
                      <Input value={shiftTiming} onChange={e => setShiftTiming(e.target.value)} placeholder="e.g. 09:00 - 18:00" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Probation End Date</Label>
                      <Input value={probationEndDate} onChange={e => setProbationEndDate(e.target.value)} type="date" />
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Professional Details */}
              <AccordionItem value="professional" className="border rounded-lg px-4">
                <AccordionTrigger className="hover:no-underline py-3">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <GraduationCap className="w-4 h-4 text-primary" />
                    Professional Details
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Highest Qualification</Label>
                      <Input value={highestQualification} onChange={e => setHighestQualification(e.target.value)} placeholder="e.g. B.Tech in CS" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Years of Experience</Label>
                      <Input value={experienceYears} onChange={e => setExperienceYears(e.target.value)} type="number" placeholder="e.g. 5" />
                    </div>
                    <div className="space-y-1.5 col-span-2">
                      <Label className="text-xs">Skill Set</Label>
                      <Input value={skillSet} onChange={e => setSkillSet(e.target.value)} placeholder="React, Node.js, Python (comma-separated)" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Source of Hire</Label>
                      <Select value={sourceOfHire} onValueChange={setSourceOfHire}>
                        <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          {['LinkedIn', 'Naukri', 'Referral', 'Job Portal', 'Campus', 'Direct', 'Other'].map(s => (
                            <SelectItem key={s} value={s}>{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Current Salary (Annual)</Label>
                      <Input value={currentSalary} onChange={e => setCurrentSalary(e.target.value)} type="number" placeholder="e.g. 800000" />
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Compliance / Documentation */}
              <AccordionItem value="compliance" className="border rounded-lg px-4">
                <AccordionTrigger className="hover:no-underline py-3">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <FileText className="w-4 h-4 text-primary" />
                    Compliance & Banking
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">UAN Number</Label>
                      <Input value={uanNumber} onChange={e => setUanNumber(e.target.value)} placeholder="Universal Account Number" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Aadhaar Number</Label>
                      <Input value={aadhaarNumber} onChange={e => setAadhaarNumber(e.target.value)} placeholder="XXXX XXXX XXXX" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">PAN Number</Label>
                      <Input value={panNumber} onChange={e => setPanNumber(e.target.value)} placeholder="ABCDE1234F" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Bank Name</Label>
                      <Input value={bankName} onChange={e => setBankName(e.target.value)} placeholder="e.g. HDFC Bank" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Account Number</Label>
                      <Input value={bankAccountNumber} onChange={e => setBankAccountNumber(e.target.value)} placeholder="Account number" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">IFSC Code</Label>
                      <Input value={bankIfsc} onChange={e => setBankIfsc(e.target.value)} placeholder="e.g. HDFC0001234" />
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-3">
                    Documents (Offer Letter, ID Proof, etc.) can be uploaded after the member's account is created.
                  </p>
                </AccordionContent>
              </AccordionItem>

              {/* System Access */}
              <AccordionItem value="access" className="border rounded-lg px-4">
                <AccordionTrigger className="hover:no-underline py-3">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Shield className="w-4 h-4 text-primary" />
                    System & Access Details
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Role-based Access</p>
                        <Badge variant="outline" className="capitalize">{SYSTEM_ROLES.find(r => r.value === systemRole)?.label}</Badge>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Employment Type</p>
                        <Badge variant="secondary">{EMPLOYMENT_TYPES.find(t => t.value === employmentType)?.label}</Badge>
                      </div>
                    </div>
                    <Separator />
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {[
                        { label: 'Attendance tracking', enabled: true },
                        { label: 'Leave policy mapping', enabled: true },
                        { label: 'Timesheet submission', enabled: true },
                        { label: 'Project assignment', enabled: true },
                        { label: 'Dashboard visibility', enabled: true },
                        { label: 'Report access', enabled: systemRole === 'admin' || systemRole === 'manager' },
                      ].map(item => (
                        <div key={item.label} className="flex items-center gap-1.5">
                          <CheckCircle className={`w-3.5 h-3.5 ${item.enabled ? 'text-green-500' : 'text-muted-foreground/30'}`} />
                          <span className={item.enabled ? 'text-foreground' : 'text-muted-foreground'}>{item.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </ScrollArea>

        <div className="px-6 py-4 border-t border-border flex items-center justify-between bg-muted/30">
          <p className="text-xs text-muted-foreground">
            An invitation will be sent. Profile details are stored upon signup.
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { resetForm(); onOpenChange(false); }}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting || !email.trim() || !firstName.trim()} className="gap-1.5">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
              {submitting ? 'Processing...' : 'Send Invitation'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
