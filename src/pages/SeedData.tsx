import { useState } from 'react';
import { Database, RefreshCw, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';

import { apiClient } from '@/lib/api-client';

export default function SeedData() {
  const [seeding, setSeeding] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [result, setResult] = useState<'success' | 'error' | null>(null);

  const runSeed = async (action?: string) => {
    setSeeding(true);
    setLogs(['Initalizing seed engine...']);
    setResult(null);
    setConfirmReset(false);

    try {
      const endpoint = action === 'reset' ? '/seed/reset' : '/seed/run';
      setLogs(prev => [...prev, `${action === 'reset' ? 'Resetting and seeding' : 'Seeding'} full demo data...`]);

      const response = await apiClient.post<any>(endpoint, {});

      setLogs(prev => [
        ...prev,
        '✅ Database connection established',
        `✅ Created ${response.userCount} employees`,
        `✅ Generated projects and milestones`,
        `✅ Generated 4 months of attendance and logs`,
        '🎉 Demo data seeded successfully!'
      ]);

      setResult('success');
      toast.success('Demo data seeded successfully!');
    } catch (e: any) {
      setLogs(prev => [...prev, `❌ Error: ${e.message}`]);
      setResult('error');
      toast.error(e.message || 'Seeding failed');
    }
    setSeeding(false);
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-heading font-bold text-foreground">Seed Demo Data</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Populate the system with comprehensive demo data for testing all modules
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            <Database className="w-8 h-8 text-primary" />
            <div>
              <h3 className="font-heading font-semibold text-foreground">Seed Full Demo Data</h3>
              <p className="text-xs text-muted-foreground">Creates 25 employees, 3 months history, all modules</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Populates: Organization, Employees, Attendance, Shifts, Leave, OT, Payroll, Projects, Tasks, Time Logs, Workflows, Notifications, Audit Logs
          </p>
          <Button onClick={() => runSeed()} disabled={seeding} className="w-full gap-2">
            {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
            {seeding ? 'Seeding...' : 'Seed Demo Data'}
          </Button>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            <RefreshCw className="w-8 h-8 text-destructive" />
            <div>
              <h3 className="font-heading font-semibold text-foreground">Reset & Reseed</h3>
              <p className="text-xs text-muted-foreground">Deletes ALL data and reseeds from scratch</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            ⚠️ This will permanently delete all existing data including users, projects, attendance records, and configurations.
          </p>
          <Button variant="destructive" onClick={() => setConfirmReset(true)} disabled={seeding} className="w-full gap-2">
            {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            {seeding ? 'Processing...' : 'Reset & Reseed'}
          </Button>
        </Card>
      </div>

      {/* Logs */}
      {logs.length > 0 && (
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-3">
            {result === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-success" />
            ) : result === 'error' ? (
              <AlertTriangle className="w-5 h-5 text-destructive" />
            ) : (
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            )}
            <h3 className="font-heading font-semibold text-foreground">Seed Log</h3>
          </div>
          <ScrollArea className="h-80">
            <div className="space-y-1 font-mono text-xs">
              {logs.map((line, i) => (
                <div key={i} className={`py-0.5 ${line.startsWith('❌') ? 'text-destructive' : line.startsWith('✅') || line.startsWith('🎉') ? 'text-success' : 'text-muted-foreground'}`}>
                  {line}
                </div>
              ))}
            </div>
          </ScrollArea>
        </Card>
      )}

      {/* Reset Confirmation Dialog */}
      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">⚠️ Reset & Reseed</DialogTitle>
            <DialogDescription>
              This will permanently delete ALL data in the system including users, projects, attendance, leave, payroll, and all configurations. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmReset(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => runSeed('reset')}>
              Yes, Reset Everything
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
