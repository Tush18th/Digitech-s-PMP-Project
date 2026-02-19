import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/lib/api-client';
import type { Project, Task, Member, Dependency, ProjectStatus, ProjectRisk } from '@/components/project/types';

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
    setLoading(true);

    try {
      const [projData, tasksData, membersData] = await Promise.all([
        apiClient.get<Project>(`/projects/${projectId}`),
        apiClient.get<Task[]>(`/projects/${projectId}/tasks`),
        apiClient.get<Member[]>(`/projects/${projectId}/members`),
      ]);

      setProject(projData);
      setTasks(tasksData || []);
      setMembers(membersData || []);

      // Initialize other lists if they are expected to be empty or fetched separately
      setDependencies([]);
      setStatuses([]);
      setRisks([]);
    } catch (error) {
      console.error('Failed to fetch project data:', error);
    } finally {
      setLoading(false);
    }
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

