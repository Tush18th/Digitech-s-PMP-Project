import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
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

    // Fetch all permissions/roles (admin-only tables - will return empty for non-admins)
    const [permRes, rolesRes] = await Promise.all([
      supabase.from('permissions').select('*').order('category'),
      supabase.from('custom_roles').select('*').order('is_system', { ascending: false }),
    ]);

    setAllPermissions((permRes.data as unknown as Permission[]) || []);
    setAllRoles((rolesRes.data as unknown as CustomRole[]) || []);

    // Use secure RPC to get current user's permission keys (works for all users)
    const { data: permKeys } = await supabase.rpc('get_my_permission_keys');
    setUserPermissions((permKeys as unknown as string[]) || []);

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
