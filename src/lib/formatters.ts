export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function formatSessionTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export function getPriorityColor(priority: string): string {
  switch (priority) {
    case 'critical': return 'text-destructive';
    case 'high': return 'text-warning';
    case 'medium': return 'text-primary';
    case 'low': return 'text-muted-foreground';
    default: return 'text-muted-foreground';
  }
}

export function getTypeIcon(type: string): string {
  switch (type) {
    case 'epic': return '⚡';
    case 'story': return '📖';
    case 'task': return '✅';
    case 'subtask': return '📌';
    case 'bug': return '🐛';
    default: return '📋';
  }
}
