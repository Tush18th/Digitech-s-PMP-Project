import { useState, useEffect } from 'react';
import { Building2, Save, Loader2, Brain, FileText } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';

interface OrgData {
  id: string;
  name: string;
  logo_url: string | null;
  primary_domain: string | null;
  timezone: string;
  default_currency: string;
  fiscal_year_start: number;
  default_working_hours: number;
  default_hourly_rate: number;
  attendance_rules: Record<string, any>;
  holidays: any[];
  ai_settings: { retrospectives_enabled: boolean; budget_predictions_enabled: boolean; model: string; alert_thresholds: number[] };
  invoice_settings: { number_format: string; default_tax_rate: number; due_date_days: number; auto_send_email: boolean; next_sequence: number };
}

const TIMEZONES = [
  'UTC', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'Europe/London', 'Europe/Berlin', 'Europe/Paris', 'Asia/Tokyo', 'Asia/Shanghai',
  'Asia/Kolkata', 'Asia/Dubai', 'Australia/Sydney', 'Pacific/Auckland',
];

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'JPY', 'AED', 'SGD', 'CHF'];

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function OrganizationSettings() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole('admin');
  const [org, setOrg] = useState<OrgData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [timezone, setTimezone] = useState('UTC');
  const [currency, setCurrency] = useState('USD');
  const [fiscalStart, setFiscalStart] = useState(1);
  const [workingHours, setWorkingHours] = useState(8);
  const [defaultRate, setDefaultRate] = useState(0);
  const [lateHour, setLateHour] = useState(9);
  const [earlyHour, setEarlyHour] = useState(17);
  const [retroEnabled, setRetroEnabled] = useState(true);
  const [predictionEnabled, setPredictionEnabled] = useState(true);
  const [aiModel, setAiModel] = useState('google/gemini-3-flash-preview');
  const [invNumberFormat, setInvNumberFormat] = useState('INV-YYYY-{SEQ}');
  const [invTaxRate, setInvTaxRate] = useState(0);
  const [invDueDays, setInvDueDays] = useState(30);
  const [invAutoSend, setInvAutoSend] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      // Mock data
      await new Promise(resolve => setTimeout(resolve, 800));

      const mockOrg: OrgData = {
        id: 'org1',
        name: 'Acme Corp',
        logo_url: null,
        primary_domain: 'acme.com',
        timezone: 'UTC',
        default_currency: 'USD',
        fiscal_year_start: 1,
        default_working_hours: 8,
        default_hourly_rate: 50,
        attendance_rules: { late_hour: 9, early_checkout_hour: 17 },
        holidays: [],
        ai_settings: { retrospectives_enabled: true, budget_predictions_enabled: true, model: 'google/gemini-3-flash-preview', alert_thresholds: [5, 10, 20, 100] },
        invoice_settings: { number_format: 'INV-YYYY-{SEQ}', default_tax_rate: 10, due_date_days: 30, auto_send_email: false, next_sequence: 1001 }
      };

      const d = mockOrg;
      setOrg(d);
      setName(d.name);
      setDomain(d.primary_domain || '');
      setTimezone(d.timezone);
      setCurrency(d.default_currency);
      setFiscalStart(d.fiscal_year_start);
      setWorkingHours(d.default_working_hours);
      setDefaultRate(d.default_hourly_rate);
      setLateHour((d.attendance_rules as any)?.late_hour ?? 9);
      setEarlyHour((d.attendance_rules as any)?.early_checkout_hour ?? 17);
      setRetroEnabled(d.ai_settings?.retrospectives_enabled ?? true);
      setPredictionEnabled(d.ai_settings?.budget_predictions_enabled ?? true);
      setAiModel(d.ai_settings?.model ?? 'google/gemini-3-flash-preview');
      setInvNumberFormat(d.invoice_settings?.number_format ?? 'INV-YYYY-{SEQ}');
      setInvTaxRate(d.invoice_settings?.default_tax_rate ?? 0);
      setInvDueDays(d.invoice_settings?.due_date_days ?? 30);
      setInvAutoSend(d.invoice_settings?.auto_send_email ?? false);
      setLoading(false);
    };
    fetch();
  }, []);

  const handleSave = async () => {
    if (!org || !isAdmin) return;
    setSaving(true);

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));

    // Update local state is handled by the inputs, and org state isn't strictly needed for update but good for consistency
    setOrg(prev => prev ? ({
      ...prev,
      name,
      primary_domain: domain || null,
      timezone,
      default_currency: currency,
      fiscal_year_start: fiscalStart,
      default_working_hours: workingHours,
      default_hourly_rate: defaultRate,
      attendance_rules: { late_hour: lateHour, early_checkout_hour: earlyHour },
      ai_settings: { retrospectives_enabled: retroEnabled, budget_predictions_enabled: predictionEnabled, model: aiModel, alert_thresholds: [5, 10, 20, 100] },
      invoice_settings: { number_format: invNumberFormat, default_tax_rate: invTaxRate, due_date_days: invDueDays, auto_send_email: invAutoSend, next_sequence: org.invoice_settings?.next_sequence ?? 1 },
    }) : null);

    toast.success('Organization settings saved');
    setSaving(false);
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
  );

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-heading font-bold text-foreground">Organization Settings</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage your organization's global configuration</p>
        </div>
        {isAdmin && (
          <Button onClick={handleSave} disabled={saving} className="gap-1.5">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </Button>
        )}
      </div>

      <div className="space-y-8">
        {/* General */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="w-4 h-4 text-primary" />
            <h2 className="font-heading font-semibold text-foreground">General</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Organization Name</Label>
              <Input value={name} onChange={e => setName(e.target.value)} disabled={!isAdmin} />
            </div>
            <div className="space-y-1.5">
              <Label>Primary Domain</Label>
              <Input value={domain} onChange={e => setDomain(e.target.value)} placeholder="example.com" disabled={!isAdmin} />
            </div>
          </div>
        </section>

        {/* Localization */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <h2 className="font-heading font-semibold text-foreground">Localization</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>Timezone</Label>
              <Select value={timezone} onValueChange={setTimezone} disabled={!isAdmin}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TIMEZONES.map(tz => <SelectItem key={tz} value={tz}>{tz}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Default Currency</Label>
              <Select value={currency} onValueChange={setCurrency} disabled={!isAdmin}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Fiscal Year Start</Label>
              <Select value={String(fiscalStart)} onValueChange={v => setFiscalStart(Number(v))} disabled={!isAdmin}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{MONTHS.map((m, i) => <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
        </section>

        {/* Defaults */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <h2 className="font-heading font-semibold text-foreground">Defaults</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Default Working Hours / Day</Label>
              <Input type="number" value={workingHours} onChange={e => setWorkingHours(Number(e.target.value))} min={1} max={24} disabled={!isAdmin} />
            </div>
            <div className="space-y-1.5">
              <Label>Default Hourly Rate ({currency})</Label>
              <Input type="number" value={defaultRate} onChange={e => setDefaultRate(Number(e.target.value))} min={0} step={0.01} disabled={!isAdmin} />
            </div>
          </div>
        </section>

        {/* Attendance Rules */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <h2 className="font-heading font-semibold text-foreground">Attendance Rules</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Late After (Hour, 24h)</Label>
              <Input type="number" value={lateHour} onChange={e => setLateHour(Number(e.target.value))} min={0} max={23} disabled={!isAdmin} />
              <p className="text-[11px] text-muted-foreground">Check-ins after this hour are flagged as late</p>
            </div>
            <div className="space-y-1.5">
              <Label>Early Checkout Before (Hour, 24h)</Label>
              <Input type="number" value={earlyHour} onChange={e => setEarlyHour(Number(e.target.value))} min={0} max={23} disabled={!isAdmin} />
              <p className="text-[11px] text-muted-foreground">Check-outs before this hour are flagged as early</p>
            </div>
          </div>
        </section>

        {/* Invoice Settings */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <FileText className="w-4 h-4 text-primary" />
            <h2 className="font-heading font-semibold text-foreground">Invoice Settings</h2>
          </div>
          <p className="text-xs text-muted-foreground">Invoices are auto-generated when milestones are approved. Configure defaults below.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Invoice Number Format</Label>
              <Input value={invNumberFormat} onChange={e => setInvNumberFormat(e.target.value)} disabled={!isAdmin} placeholder="INV-YYYY-{SEQ}" />
              <p className="text-[11px] text-muted-foreground">Use YYYY for year, {'{SEQ}'} for sequence number</p>
            </div>
            <div className="space-y-1.5">
              <Label>Default Tax Rate (%)</Label>
              <Input type="number" step="0.1" min="0" max="100" value={invTaxRate} onChange={e => setInvTaxRate(Number(e.target.value))} disabled={!isAdmin} />
            </div>
            <div className="space-y-1.5">
              <Label>Due Date (Days after generation)</Label>
              <Input type="number" min="1" max="365" value={invDueDays} onChange={e => setInvDueDays(Number(e.target.value))} disabled={!isAdmin} />
            </div>
            <div className="flex items-center justify-between pt-4">
              <div>
                <Label>Auto-send Email on Generation</Label>
                <p className="text-[11px] text-muted-foreground">Automatically notify client when invoice is generated</p>
              </div>
              <Switch checked={invAutoSend} onCheckedChange={setInvAutoSend} disabled={!isAdmin} />
            </div>
          </div>
        </section>

        {/* AI Governance */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <Brain className="w-4 h-4 text-primary" />
            <h2 className="font-heading font-semibold text-foreground">AI Governance</h2>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Sprint Retrospectives</Label>
                <p className="text-[11px] text-muted-foreground">AI-generated sprint retrospectives</p>
              </div>
              <Switch checked={retroEnabled} onCheckedChange={setRetroEnabled} disabled={!isAdmin} />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Budget Predictions</Label>
                <p className="text-[11px] text-muted-foreground">AI-powered budget overrun forecasting</p>
              </div>
              <Switch checked={predictionEnabled} onCheckedChange={setPredictionEnabled} disabled={!isAdmin} />
            </div>
            <div className="space-y-1.5">
              <Label>AI Model</Label>
              <Select value={aiModel} onValueChange={setAiModel} disabled={!isAdmin}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="google/gemini-3-flash-preview">Gemini 3 Flash (Fast)</SelectItem>
                  <SelectItem value="google/gemini-2.5-flash">Gemini 2.5 Flash (Balanced)</SelectItem>
                  <SelectItem value="google/gemini-2.5-pro">Gemini 2.5 Pro (Advanced)</SelectItem>
                  <SelectItem value="openai/gpt-5-mini">GPT-5 Mini (Balanced)</SelectItem>
                  <SelectItem value="openai/gpt-5">GPT-5 (Advanced)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
