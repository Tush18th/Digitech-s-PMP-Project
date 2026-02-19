import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/lib/api-client';
import { toast } from 'sonner';

export interface SOW {
  id: string;
  project_id: string;
  title: string;
  client_name: string;
  effective_date: string | null;
  status: string;
  owner_id: string | null;
  is_governing: boolean;
  current_version: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SOWVersion {
  id: string;
  sow_id: string;
  version_number: string;
  version_int: number;
  content: Record<string, string>;
  change_summary: string;
  ai_impact_summary: any;
  created_by: string | null;
  created_at: string;
  is_locked: boolean;
}

export interface SOWActivity {
  id: string;
  sow_id: string;
  version_id: string | null;
  action: string;
  detail: string;
  user_id: string | null;
  created_at: string;
}

export const SOW_SECTIONS = [
  { key: 'executive_summary', label: 'Executive Summary' },
  { key: 'project_scope_in', label: 'In-Scope' },
  { key: 'project_scope_out', label: 'Out-of-Scope' },
  { key: 'deliverables_milestones', label: 'Deliverables & Milestones' },
  { key: 'assumptions_constraints', label: 'Assumptions & Constraints' },
  { key: 'roles_responsibilities', label: 'Roles & Responsibilities' },
  { key: 'acceptance_criteria', label: 'Acceptance Criteria' },
  { key: 'change_management', label: 'Change Management' },
  { key: 'timeline_schedule', label: 'Timeline & Schedule' },
  { key: 'budget_payment', label: 'Budget & Payment' },
];

export function useSOW(projectId: string | undefined) {
  const { user } = useAuth();
  const [sows, setSOWs] = useState<SOW[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSOWs = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const data = await apiClient.get<SOW[]>(`/projects/${projectId}/sows`);
      setSOWs(data || []);
    } catch (error) {
      console.error('Failed to fetch SOWs:', error);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => { fetchSOWs(); }, [fetchSOWs]);

  const createSOW = async (title: string, clientName: string, effectiveDate: string | null) => {
    if (!projectId || !user) return null;
    try {
      const newSow = await apiClient.post<SOW>(`/projects/${projectId}/sows`, {
        title, client_name: clientName, effective_date: effectiveDate
      });
      setSOWs(prev => [newSow, ...prev]);
      toast.success('SOW created');
      return newSow;
    } catch (error: any) {
      toast.error(error.message || 'Failed to create SOW');
      return null;
    }
  };

  const deleteSOW = async (sowId: string) => {
    try {
      await apiClient.delete(`/sows/${sowId}`);
      setSOWs(prev => prev.filter(s => s.id !== sowId));
      toast.success('SOW deleted');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete SOW');
    }
  };

  const setGoverning = async (sowId: string) => {
    if (!projectId) return;
    try {
      await apiClient.put(`/sows/${sowId}/governing`);
      setSOWs(prev => prev.map(s => ({
        ...s,
        is_governing: s.id === sowId
      })));
      toast.success('Governing SOW updated');
    } catch (error: any) {
      toast.error(error.message || 'Failed to set governing SOW');
    }
  };

  return { sows, loading, fetchSOWs, createSOW, deleteSOW, setGoverning };
}

export function useSOWVersions(sowId: string | undefined) {
  const { user } = useAuth();
  const [versions, setVersions] = useState<SOWVersion[]>([]);
  const [activities, setActivities] = useState<SOWActivity[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchVersions = useCallback(async () => {
    if (!sowId) return;
    setLoading(true);
    try {
      const [vData, aData] = await Promise.all([
        apiClient.get<SOWVersion[]>(`/sows/${sowId}/versions`),
        apiClient.get<SOWActivity[]>(`/sows/${sowId}/activities`),
      ]);
      setVersions(vData || []);
      setActivities(aData || []);
    } catch (error) {
      console.error('Failed to fetch versions/activities:', error);
    } finally {
      setLoading(false);
    }
  }, [sowId]);

  useEffect(() => { fetchVersions(); }, [fetchVersions]);

  const saveVersion = async (content: Record<string, string>, changeSummary: string, impactSummary?: any) => {
    if (!sowId || !user) return;
    try {
      const newVersion = await apiClient.post<SOWVersion>(`/sows/${sowId}/versions`, {
        content, change_summary: changeSummary, ai_impact_summary: impactSummary
      });
      setVersions(prev => [newVersion, ...prev]);
      toast.success('Version saved');
    } catch (error: any) {
      toast.error(error.message || 'Failed to save version');
    }
  };

  const updateVersionContent = async (versionId: string, content: Record<string, string>) => {
    try {
      await apiClient.put(`/versions/${versionId}`, { content });
      setVersions(prev => prev.map(v => v.id === versionId ? { ...v, content } : v));
      toast.success('Version updated');
    } catch (error: any) {
      toast.error(error.message || 'Failed to update version');
    }
  };

  return { versions, activities, loading, fetchVersions, saveVersion, updateVersionContent };
}

