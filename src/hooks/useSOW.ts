import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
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
    const { data } = await supabase
      .from('sows')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false });
    setSOWs((data as unknown as SOW[]) || []);
    setLoading(false);
  }, [projectId]);

  useEffect(() => { fetchSOWs(); }, [fetchSOWs]);

  const createSOW = async (title: string, clientName: string, effectiveDate: string | null) => {
    if (!projectId || !user) return null;
    const { data, error } = await supabase.from('sows').insert({
      project_id: projectId,
      title,
      client_name: clientName,
      effective_date: effectiveDate || null,
      owner_id: user.id,
      created_by: user.id,
    }).select().single();
    if (error) { toast.error(error.message); return null; }
    const sow = data as unknown as SOW;

    // Create initial empty version
    await supabase.from('sow_versions').insert({
      sow_id: sow.id,
      version_number: 'v1.0',
      version_int: 1,
      content: {},
      created_by: user.id,
    });

    // Log activity
    await supabase.from('sow_activity').insert({
      sow_id: sow.id, action: 'created', detail: `SOW "${title}" created`, user_id: user.id,
    });

    await fetchSOWs();
    return sow;
  };

  const deleteSOW = async (sowId: string) => {
    const { error } = await supabase.from('sows').delete().eq('id', sowId);
    if (error) { toast.error(error.message); return; }
    setSOWs(prev => prev.filter(s => s.id !== sowId));
    toast.success('SOW deleted');
  };

  const setGoverning = async (sowId: string) => {
    if (!projectId) return;
    // Unset all others
    await supabase.from('sows').update({ is_governing: false }).eq('project_id', projectId);
    await supabase.from('sows').update({ is_governing: true }).eq('id', sowId);
    await fetchSOWs();
    toast.success('Governing SOW updated');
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
    const [vRes, aRes] = await Promise.all([
      supabase.from('sow_versions').select('*').eq('sow_id', sowId).order('version_int', { ascending: false }),
      supabase.from('sow_activity').select('*').eq('sow_id', sowId).order('created_at', { ascending: false }).limit(50),
    ]);
    setVersions((vRes.data as unknown as SOWVersion[]) || []);
    setActivities((aRes.data as unknown as SOWActivity[]) || []);
    setLoading(false);
  }, [sowId]);

  useEffect(() => { fetchVersions(); }, [fetchVersions]);

  const saveVersion = async (content: Record<string, string>, changeSummary: string, impactSummary?: any) => {
    if (!sowId || !user) return;
    const currentMax = versions.length > 0 ? Math.max(...versions.map(v => v.version_int)) : 0;
    const newInt = currentMax + 1;
    const major = Math.floor(newInt / 1);
    const versionNumber = `v${major}.${newInt % 10}`;

    // Lock previous version
    if (versions.length > 0) {
      await supabase.from('sow_versions').update({ is_locked: true }).eq('id', versions[0].id);
    }

    const { error } = await supabase.from('sow_versions').insert({
      sow_id: sowId,
      version_number: versionNumber,
      version_int: newInt,
      content,
      change_summary: changeSummary,
      ai_impact_summary: impactSummary || null,
      created_by: user.id,
    });
    if (error) { toast.error(error.message); return; }

    // Update SOW current_version
    await supabase.from('sows').update({ current_version: newInt }).eq('id', sowId);

    // Log
    await supabase.from('sow_activity').insert({
      sow_id: sowId, action: 'version_created', detail: `Version ${versionNumber} created: ${changeSummary}`, user_id: user.id,
    });

    await fetchVersions();
    toast.success(`Version ${versionNumber} saved`);
  };

  const updateVersionContent = async (versionId: string, content: Record<string, string>) => {
    const version = versions.find(v => v.id === versionId);
    if (version?.is_locked) { toast.error('This version is locked'); return; }
    const { error } = await supabase.from('sow_versions').update({ content }).eq('id', versionId);
    if (error) { toast.error(error.message); return; }
    setVersions(prev => prev.map(v => v.id === versionId ? { ...v, content } : v));
  };

  return { versions, activities, loading, fetchVersions, saveVersion, updateVersionContent };
}
