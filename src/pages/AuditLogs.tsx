import { useState, useEffect } from 'react';
import { ScrollText, Loader2, Shield } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Badge } from '@/components/ui/badge';

interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  detail: Record<string, any>;
  created_at: string;
}

interface Profile {
  user_id: string;
  full_name: string;
}

const entityColors: Record<string, string> = {
  custom_role: 'bg-accent text-accent-foreground',
  user_custom_role: 'bg-primary/10 text-primary',
  time_log: 'bg-success/10 text-success',
  task: 'bg-warning/10 text-warning',
  invoice: 'bg-destructive/10 text-destructive',
  attendance: 'bg-muted text-muted-foreground',
};

export default function AuditLogs() {
  const { hasRole } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const isAdmin = hasRole('admin');

  useEffect(() => {
    if (!isAdmin) { setLoading(false); return; }

    const fetchLogs = async () => {
      // Mock data
      await new Promise(resolve => setTimeout(resolve, 800));

      const mockLogs: AuditLog[] = [
        { id: '1', user_id: 'u1', action: 'create', entity_type: 'task', entity_id: 't1', detail: { title: 'New Task' }, created_at: new Date().toISOString() },
        { id: '2', user_id: 'u2', action: 'update', entity_type: 'project', entity_id: 'p1', detail: { status: 'active' }, created_at: new Date(Date.now() - 86400000).toISOString() },
        { id: '3', user_id: 'u1', action: 'delete', entity_type: 'time_log', entity_id: 'tl1', detail: { duration: 60 }, created_at: new Date(Date.now() - 172800000).toISOString() },
      ];

      const mockProfiles: Profile[] = [
        { user_id: 'u1', full_name: 'John Doe' },
        { user_id: 'u2', full_name: 'Jane Smith' },
      ];

      setLogs(mockLogs);
      const map: Record<string, string> = {};
      mockProfiles.forEach(p => { map[p.user_id] = p.full_name; });
      setProfiles(map);
      setLoading(false);
    };
    fetchLogs();
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="p-6 text-center">
        <Shield className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
        <h3 className="text-lg font-heading font-semibold text-foreground mb-1">Access Denied</h3>
        <p className="text-sm text-muted-foreground">Only administrators can view audit logs</p>
      </div>
    );
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-heading font-bold text-foreground">Audit Logs</h1>
        <p className="text-muted-foreground text-sm mt-1">Immutable record of all system actions</p>
      </div>

      {logs.length === 0 ? (
        <div className="text-center py-16">
          <ScrollText className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <h3 className="text-lg font-heading font-semibold text-foreground mb-1">No audit logs</h3>
          <p className="text-sm text-muted-foreground">System actions will be recorded here</p>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card divide-y divide-border">
          {logs.map(log => (
            <div key={log.id} className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {profiles[log.user_id] || 'Unknown'}
                  </p>
                  <span className="text-sm text-muted-foreground">{log.action.replace(/_/g, ' ')}</span>
                  <Badge variant="outline" className={`text-[10px] ${entityColors[log.entity_type] || ''}`}>
                    {log.entity_type.replace(/_/g, ' ')}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {new Date(log.created_at).toLocaleString()}
                </p>
              </div>
              {Object.keys(log.detail).length > 0 && (
                <p className="text-xs text-muted-foreground mt-1.5 bg-muted/50 rounded px-2 py-1">
                  {JSON.stringify(log.detail)}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
