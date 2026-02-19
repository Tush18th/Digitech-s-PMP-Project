import { useCallback } from 'react';
import { apiClient } from '@/lib/api-client';

export function useAuditLog() {
  const logAction = useCallback(
    async (action: string, entityType: string, entityId?: string, detail?: Record<string, any>) => {
      try {
        await apiClient.post('/audit', {
          action,
          entity_type: entityType,
          entity_id: entityId,
          detail
        });
      } catch (error) {
        console.error('Failed to log audit action:', error);
      }
    },
    []
  );

  return { logAction };
}

