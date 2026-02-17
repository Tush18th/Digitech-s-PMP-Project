import { create } from 'zustand';

export interface Comment {
  id: string;
  taskId: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface Attachment {
  id: string;
  taskId: string;
  name: string;
  size: number;
  type: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface ActivityEntry {
  id: string;
  taskId: string;
  type: 'status_change' | 'comment' | 'attachment' | 'assignment' | 'timer' | 'created';
  actor: string;
  detail: string;
  timestamp: string;
}

export interface Sprint {
  id: string;
  name: string;
  goal: string;
  startDate: string;
  endDate: string;
  status: 'planning' | 'active' | 'completed';
  velocity?: number; // completed story points
}

export type DependencyType = 'blocks' | 'blocked-by' | 'related' | 'parent' | 'child';

export interface TaskDependency {
  id: string;
  fromTaskId: string;
  toTaskId: string;
  type: DependencyType;
}

export interface Task {
  id: string;
  key: string;
  title: string;
  description: string;
  status: 'backlog' | 'todo' | 'in-progress' | 'review' | 'done';
  priority: 'critical' | 'high' | 'medium' | 'low';
  type: 'epic' | 'story' | 'task' | 'subtask' | 'bug';
  assignee?: string;
  storyPoints?: number;
  labels: string[];
  timeLogged: number;
  isTimerRunning: boolean;
  timerStartedAt?: number;
  sprintId?: string;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  key: string;
  methodology: 'kanban' | 'waterfall' | 'scrum';
  description: string;
  color: string;
  tasksCount: number;
  completedCount: number;
  members: number;
}

interface AppState {
  isCheckedIn: boolean;
  checkInTime: number | null;
  activeTimerTaskId: string | null;
  tasks: Task[];
  projects: Project[];
  sprints: Sprint[];
  comments: Comment[];
  attachments: Attachment[];
  activity: ActivityEntry[];
  dependencies: TaskDependency[];
  selectedTaskId: string | null;

  checkIn: () => void;
  checkOut: () => void;
  startTimer: (taskId: string) => void;
  stopTimer: (taskId: string) => void;
  moveTask: (taskId: string, newStatus: Task['status']) => void;
  updateTaskDescription: (taskId: string, description: string) => void;
  addTask: (task: Omit<Task, 'id' | 'key' | 'timeLogged' | 'isTimerRunning' | 'createdAt'>) => void;
  addComment: (taskId: string, author: string, text: string) => void;
  addAttachment: (taskId: string, file: { name: string; size: number; type: string }, uploadedBy: string) => void;
  removeAttachment: (attachmentId: string) => void;
  addDependency: (fromTaskId: string, toTaskId: string, type: DependencyType) => void;
  removeDependency: (dependencyId: string) => void;
  setSelectedTask: (taskId: string | null) => void;
  assignToSprint: (taskId: string, sprintId: string | undefined) => void;
  createSprint: (sprint: Omit<Sprint, 'id'>) => void;
  completeSprint: (sprintId: string) => void;
}

const mockProjects: Project[] = [];

const mockTasks: Task[] = [];

const mockComments: Comment[] = [];

const mockAttachments: Attachment[] = [];

const mockActivity: ActivityEntry[] = [];

const mockDependencies: TaskDependency[] = [];

const mockSprints: Sprint[] = [];

let nextId = 100;
const genId = () => String(++nextId);

export const useAppStore = create<AppState>((set, get) => ({
  isCheckedIn: false,
  checkInTime: null,
  activeTimerTaskId: null,
  tasks: mockTasks,
  projects: mockProjects,
  sprints: mockSprints,
  comments: mockComments,
  attachments: mockAttachments,
  activity: mockActivity,
  dependencies: mockDependencies,
  selectedTaskId: null,

  checkIn: () => set({ isCheckedIn: true, checkInTime: Date.now() }),
  checkOut: () => {
    const { activeTimerTaskId } = get();
    if (activeTimerTaskId) {
      get().stopTimer(activeTimerTaskId);
    }
    set({ isCheckedIn: false, checkInTime: null });
  },

  startTimer: (taskId: string) => {
    const { activeTimerTaskId, tasks } = get();
    let updatedTasks = [...tasks];

    if (activeTimerTaskId && activeTimerTaskId !== taskId) {
      updatedTasks = updatedTasks.map(t => {
        if (t.id === activeTimerTaskId && t.isTimerRunning && t.timerStartedAt) {
          const elapsed = Math.floor((Date.now() - t.timerStartedAt) / 1000);
          return { ...t, isTimerRunning: false, timeLogged: t.timeLogged + elapsed, timerStartedAt: undefined };
        }
        return t;
      });
    }

    updatedTasks = updatedTasks.map(t =>
      t.id === taskId ? { ...t, isTimerRunning: true, timerStartedAt: Date.now() } : t
    );

    set({ tasks: updatedTasks, activeTimerTaskId: taskId });
  },

  stopTimer: (taskId: string) => {
    set(state => ({
      tasks: state.tasks.map(t => {
        if (t.id === taskId && t.isTimerRunning && t.timerStartedAt) {
          const elapsed = Math.floor((Date.now() - t.timerStartedAt) / 1000);
          return { ...t, isTimerRunning: false, timeLogged: t.timeLogged + elapsed, timerStartedAt: undefined };
        }
        return t;
      }),
      activeTimerTaskId: state.activeTimerTaskId === taskId ? null : state.activeTimerTaskId,
    }));
  },

  moveTask: (taskId: string, newStatus: Task['status']) => {
    set(state => ({
      tasks: state.tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t),
    }));
  },

  updateTaskDescription: (taskId: string, description: string) => {
    set(state => ({
      tasks: state.tasks.map(t => t.id === taskId ? { ...t, description } : t),
    }));
  },

  addTask: (taskData) => {
    const id = genId();
    const key = `ATL-${110 + parseInt(id)}`;
    const now = new Date().toISOString();
    const newTask: Task = {
      ...taskData,
      id,
      key,
      timeLogged: 0,
      isTimerRunning: false,
      createdAt: now,
      labels: taskData.labels || [],
    };
    set(state => ({
      tasks: [...state.tasks, newTask],
      activity: [...state.activity, { id: `act-${id}`, taskId: id, type: 'created', actor: taskData.assignee || 'Sarah Chen', detail: 'created this task', timestamp: now }],
    }));
  },

  addComment: (taskId: string, author: string, text: string) => {
    const id = genId();
    const now = new Date().toISOString();
    set(state => ({
      comments: [...state.comments, { id, taskId, author, text, createdAt: now }],
      activity: [...state.activity, { id: `act-${id}`, taskId, type: 'comment', actor: author, detail: 'added a comment', timestamp: now }],
    }));
  },

  addAttachment: (taskId: string, file: { name: string; size: number; type: string }, uploadedBy: string) => {
    const id = genId();
    const now = new Date().toISOString();
    set(state => ({
      attachments: [...state.attachments, { id, taskId, name: file.name, size: file.size, type: file.type, uploadedBy, uploadedAt: now }],
      activity: [...state.activity, { id: `act-${id}`, taskId, type: 'attachment', actor: uploadedBy, detail: `attached ${file.name}`, timestamp: now }],
    }));
  },

  removeAttachment: (attachmentId: string) => {
    set(state => ({
      attachments: state.attachments.filter(a => a.id !== attachmentId),
    }));
  },

  addDependency: (fromTaskId: string, toTaskId: string, type: DependencyType) => {
    const id = genId();
    // Prevent duplicate dependencies
    const existing = get().dependencies.find(
      d => (d.fromTaskId === fromTaskId && d.toTaskId === toTaskId) ||
           (d.fromTaskId === toTaskId && d.toTaskId === fromTaskId)
    );
    if (existing || fromTaskId === toTaskId) return;
    set(state => ({
      dependencies: [...state.dependencies, { id, fromTaskId, toTaskId, type }],
    }));
  },

  removeDependency: (dependencyId: string) => {
    set(state => ({
      dependencies: state.dependencies.filter(d => d.id !== dependencyId),
    }));
  },

  setSelectedTask: (taskId: string | null) => {
    set({ selectedTaskId: taskId });
  },

  assignToSprint: (taskId: string, sprintId: string | undefined) => {
    set(state => ({
      tasks: state.tasks.map(t => t.id === taskId ? { ...t, sprintId } : t),
    }));
  },

  createSprint: (sprintData) => {
    const id = `s-${genId()}`;
    set(state => ({
      sprints: [...state.sprints, { ...sprintData, id }],
    }));
  },

  completeSprint: (sprintId: string) => {
    set(state => {
      const sprintTasks = state.tasks.filter(t => t.sprintId === sprintId);
      const completedSP = sprintTasks
        .filter(t => t.status === 'done')
        .reduce((sum, t) => sum + (t.storyPoints || 0), 0);
      return {
        sprints: state.sprints.map(s =>
          s.id === sprintId ? { ...s, status: 'completed' as const, velocity: completedSP } : s
        ),
        // Move incomplete tasks back to no sprint (backlog)
        tasks: state.tasks.map(t =>
          t.sprintId === sprintId && t.status !== 'done' ? { ...t, sprintId: undefined } : t
        ),
      };
    });
  },
}));
