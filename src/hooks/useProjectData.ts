import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Project, Task, Member, Dependency, ProjectStatus, ProjectRisk, DEFAULT_STATUSES } from '@/components/project/types';

export function useProjectData(projectId: string | undefined) {
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [dependencies, setDependencies] = useState<Dependency[]>([]);
  const [statuses, setStatuses] = useState<ProjectStatus[]>([]);
  const [risks, setRisks] = useState<ProjectRisk[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!projectId) return;
    const [projRes, tasksRes, membersRes, depsRes, statusRes, risksRes] = await Promise.all([
      supabase.from('projects').select('*').eq('id', projectId).maybeSingle(),
      supabase.from('tasks').select('*').eq('project_id', projectId).order('sort_order'),
      supabase.from('project_members').select('id, user_id, project_role, hourly_rate, profiles!project_members_user_id_profiles_fkey(full_name, email)').eq('project_id', projectId),
      supabase.from('task_dependencies').select('*'),
      supabase.from('project_statuses').select('*').eq('project_id', projectId).order('sort_order'),
      supabase.from('project_risks').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
    ]);
    if (projRes.data) setProject(projRes.data as unknown as Project);
    if (tasksRes.data) setTasks(tasksRes.data as unknown as Task[]);
    if (membersRes.data) setMembers(membersRes.data as unknown as Member[]);
    if (depsRes.data) {
      const taskIds = new Set((tasksRes.data || []).map((t: any) => t.id));
      setDependencies((depsRes.data as unknown as Dependency[]).filter(d => taskIds.has(d.task_id)));
    }
    if (statusRes.data) setStatuses(statusRes.data as unknown as ProjectStatus[]);
    if (risksRes.data) setRisks(risksRes.data as unknown as ProjectRisk[]);
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return {
    project, setProject,
    tasks, setTasks,
    members, setMembers,
    dependencies, setDependencies,
    statuses, setStatuses,
    risks, setRisks,
    loading,
    refetch: fetchAll,
  };
}
