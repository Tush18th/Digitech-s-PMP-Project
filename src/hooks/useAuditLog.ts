import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export function useAuditLog() {
  const { user } = useAuth();

  const logAction = useCallback(
    async (action: string, entityType: string, entityId?: string, detail?: Record<string, any>) => {
      if (!user) return;
      await supabase.rpc('insert_audit_log', {
        _user_id: user.id,
        _action: action,
        _entity_type: entityType,
        _entity_id: entityId || null,
        _detail: detail || {},
      });
    },
    [user]
  );

  return { logAction };
}
