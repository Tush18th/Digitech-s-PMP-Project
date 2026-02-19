import { useCallback } from 'react';
import { apiClient } from '@/lib/api-client';

export function useNotifications() {
  const notify = useCallback(
    async (params: {
      userId: string;
      title: string;
      message: string;
      type?: string;
      entityType?: string;
      entityId?: string;
    }) => {
      try {
        await apiClient.post('/notifications', params);
      } catch (error) {
        console.error('Failed to send notification:', error);
      }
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
      try {
        await apiClient.post('/notifications/admin', params);
      } catch (error) {
        console.error('Failed to send admin notification:', error);
      }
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

