import { useState, useEffect } from 'react';
import { Building2, Plus, Loader2, Edit2, Trash2, Phone, Mail, MapPin } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAuditLog } from '@/hooks/useAuditLog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

interface Client {
  id: string;
  name: string;
  company_name: string | null;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  billing_details: any;
  portal_access: boolean | null;
  status: string;
  created_at: string;
}

export default function Clients() {
  const { hasRole } = useAuth();
  const { logAction } = useAuditLog();
  const canManage = hasRole('admin') || hasRole('manager');

  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Form
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [portalAccess, setPortalAccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      // Mock Data
      await new Promise(resolve => setTimeout(resolve, 500));
      const mockClients: Client[] = [
        {
          id: '1',
          name: 'Acme Corp',
          company_name: 'Acme International',
          contact_person: 'John Doe',
          email: 'john@acme.com',
          phone: '+1 555-0100',
          address: '123 Acme Way',
          billing_details: {},
          portal_access: true,
          status: 'active',
          created_at: new Date().toISOString()
        },
        {
          id: '2',
          name: 'Globex',
          company_name: 'Globex Corporation',
          contact_person: 'Hank Scorpio',
          email: 'hank@globex.com',
          phone: '+1 555-0200',
          address: '456 Globex St',
          billing_details: {},
          portal_access: false,
          status: 'active',
          created_at: new Date().toISOString()
        }
      ];
      setClients(mockClients);
      setLoading(false);
    };
    fetch();
  }, []);

  const resetForm = () => {
    setName(''); setCompanyName(''); setContactPerson('');
    setEmail(''); setPhone(''); setAddress(''); setPortalAccess(false);
    setEditingId(null);
  };

  const openEdit = (c: Client) => {
    setEditingId(c.id);
    setName(c.name);
    setCompanyName(c.company_name || '');
    setContactPerson(c.contact_person || '');
    setEmail(c.email || '');
    setPhone(c.phone || '');
    setAddress(c.address || '');
    setPortalAccess(c.portal_access || false);
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!name.trim()) { toast.error('Client name is required'); return; }
    setSubmitting(true);

    // Simulate API
    await new Promise(resolve => setTimeout(resolve, 800));

    const payload = {
      name: name.trim(),
      company_name: companyName.trim() || null,
      contact_person: contactPerson.trim() || null,
      email: email.trim() || null,
      phone: phone.trim() || null,
      address: address.trim() || null,
      portal_access: portalAccess,
      status: 'active',
      created_at: new Date().toISOString(),
      billing_details: {}
    };

    if (editingId) {
      // Mock Update
      setClients(prev => prev.map(c => c.id === editingId ? { ...c, ...payload } : c));
      await logAction('client_updated', 'client', editingId, { name: payload.name });
      toast.success('Client updated (Mock)');
    } else {
      // Mock Insert
      const newClient = { ...payload, id: Math.random().toString(36).substr(2, 9) };
      setClients(prev => [newClient, ...prev]);
      await logAction('client_created', 'client', newClient.id, { name: payload.name });
      toast.success('Client created (Mock)');
    }

    setDialogOpen(false);
    resetForm();
    setSubmitting(false);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    // Mock Delete
    setClients(prev => prev.filter(c => c.id !== deleteId));
    await logAction('client_deleted', 'client', deleteId);
    setDeleteId(null);
    toast.success('Client deleted (Mock)');
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Clients</h1>
          <p className="text-muted-foreground text-sm mt-1">{clients.length} clients</p>
        </div>
        {canManage && (
          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="gap-1.5"><Plus className="w-4 h-4" /> Add Client</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>{editingId ? 'Edit Client' : 'Add Client'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Client Name *</Label>
                    <Input value={name} onChange={e => setName(e.target.value)} placeholder="Acme Corp" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Company Name</Label>
                    <Input value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="Acme Inc." />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Contact Person</Label>
                    <Input value={contactPerson} onChange={e => setContactPerson(e.target.value)} placeholder="John Doe" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Email</Label>
                    <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="client@example.com" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Phone</Label>
                    <Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+1 234 567 890" />
                  </div>
                  <div className="flex items-center gap-3 pt-6">
                    <Switch checked={portalAccess} onCheckedChange={setPortalAccess} />
                    <Label className="text-sm">Portal Access</Label>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Address</Label>
                  <Textarea value={address} onChange={e => setAddress(e.target.value)} rows={2} placeholder="123 Main St, City" />
                </div>
                <Button onClick={handleSubmit} disabled={submitting} className="w-full">
                  {submitting ? 'Saving...' : editingId ? 'Update Client' : 'Add Client'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {clients.length === 0 ? (
        <div className="text-center py-16">
          <Building2 className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <h3 className="text-lg font-heading font-semibold text-foreground mb-1">No clients yet</h3>
          <p className="text-sm text-muted-foreground">Add your first client to manage company details and billing</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {clients.map(c => (
            <Card key={c.id} className="border border-border">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground">{c.name}</p>
                        {c.company_name && <span className="text-xs text-muted-foreground">({c.company_name})</span>}
                        <Badge variant={c.status === 'active' ? 'default' : 'secondary'} className="text-[10px] capitalize">{c.status}</Badge>
                        {c.portal_access && <Badge variant="outline" className="text-[10px]">Portal</Badge>}
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                        {c.contact_person && <span>{c.contact_person}</span>}
                        {c.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{c.email}</span>}
                        {c.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{c.phone}</span>}
                      </div>
                      {c.address && (
                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />{c.address}
                        </p>
                      )}
                    </div>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(c)}>
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDeleteId(c.id)}>
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete client?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently delete this client. Projects linked to this client will be unlinked.</AlertDialogDescription>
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
