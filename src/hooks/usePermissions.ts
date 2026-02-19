import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';

interface Permission {
  id: string;
  key: string;
  label: string;
  category: string;
}

interface CustomRole {
  id: string;
  name: string;
  description: string;
  is_system: boolean;
  created_at: string;
}

export function usePermissions() {
  const { user } = useAuth();
  const [userPermissions, setUserPermissions] = useState<string[]>([]);
  const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
  const [allRoles, setAllRoles] = useState<CustomRole[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchPermissions = useCallback(async () => {
    if (!user) return;

    // Mock data
    setAllPermissions([]);
    setAllRoles([]);
    setUserPermissions([]);

    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  const hasPermission = useCallback(
    (permKey: string) => userPermissions.includes(permKey),
    [userPermissions]
  );

  return { userPermissions, allPermissions, allRoles, hasPermission, isLoading, refetch: fetchPermissions };
}
