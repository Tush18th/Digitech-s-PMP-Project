import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

/**
 * Hook to send in-app notifications.
 * Automatically sends to super admins for system-level events.
 */
export function useNotifications() {
  const { user } = useAuth();

  const notify = useCallback(
    async (params: {
      userId: string;
      title: string;
      message: string;
      type?: string;
      entityType?: string;
      entityId?: string;
    }) => {
      await supabase.from('notifications').insert({
        user_id: params.userId,
        title: params.title,
        message: params.message,
        type: params.type || 'info',
        entity_type: params.entityType || null,
        entity_id: params.entityId || null,
      });
    },
    []
  );

  const notifyAdmins = useCallback(
    async (params: {
      title: string;
      message: string;
      type?: string;
      entityType?: string;
      entityId?: string;
    }) => {
      // Get all admin users
      const { data: adminRoles } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'admin');

      if (!adminRoles || adminRoles.length === 0) return;

      const notifications = adminRoles.map(ar => ({
        user_id: ar.user_id,
        title: params.title,
        message: params.message,
        type: params.type || 'info',
        entity_type: params.entityType || null,
        entity_id: params.entityId || null,
      }));

      await supabase.from('notifications').insert(notifications);
    },
    []
  );

  const notifyUser = useCallback(
    async (userId: string, title: string, message: string, type: string = 'info', entityType?: string, entityId?: string) => {
      await notify({ userId, title, message, type, entityType, entityId });
    },
    [notify]
  );

  return { notify, notifyAdmins, notifyUser };
}
