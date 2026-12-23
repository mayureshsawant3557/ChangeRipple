import type {
  ComponentType,
  DocumentFileType,
  Severity,
  ActionStatus,
} from '../types/domain';

export const COMPONENT_TYPE_META: Record<
  ComponentType,
  { label: string; shortLabel: string; category: string }
> = {
  source_document: { label: 'Source Document', shortLabel: 'Document', category: 'Governance' },
  business_policy: { label: 'Business Policy', shortLabel: 'Policy', category: 'Governance' },
  requirement: { label: 'Requirement', shortLabel: 'Requirement', category: 'Governance' },
  frontend_app: { label: 'Frontend Application', shortLabel: 'Frontend', category: 'Software' },
  backend_service: { label: 'Backend Service', shortLabel: 'Service', category: 'Software' },
  api_endpoint: { label: 'API Endpoint', shortLabel: 'API', category: 'Software' },
  database: { label: 'Database', shortLabel: 'Database', category: 'Data' },
  ai_assistant: { label: 'AI Assistant', shortLabel: 'AI', category: 'Intelligence' },
  infrastructure: { label: 'Infrastructure', shortLabel: 'Infra', category: 'Platform' },
  department: { label: 'Department', shortLabel: 'Department', category: 'Organization' },
  team: { label: 'Team', shortLabel: 'Team', category: 'Organization' },
  action_item: { label: 'Action Item', shortLabel: 'Action', category: 'Execution' },
};

export const SEVERITY_META: Record<
  Severity,
  { label: string; color: string; bg: string; border: string; textClass: string; badgeClass: string }
> = {
  critical: {
    label: 'Critical',
    color: '#EF4444',
    bg: 'rgba(239, 68, 68, 0.14)',
    border: '#EF4444',
    textClass: 'text-red-500 dark:text-red-400',
    badgeClass:
      'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/30',
  },
  high: {
    label: 'High',
    color: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: '#F59E0B',
    textClass: 'text-amber-600 dark:text-amber-400',
    badgeClass:
      'bg-amber-500/12 text-amber-700 dark:text-amber-400 border border-amber-500/30',
  },
  medium: {
    label: 'Medium',
    color: '#8B5CF6',
    bg: 'rgba(139, 92, 246, 0.14)',
    border: '#8B5CF6',
    textClass: 'text-violet-600 dark:text-violet-400',
    badgeClass:
      'bg-violet-500/12 text-violet-700 dark:text-violet-300 border border-violet-500/30',
  },
  low: {
    label: 'Low',
    color: '#22D3EE',
    bg: 'rgba(34, 211, 238, 0.14)',
    border: '#22D3EE',
    textClass: 'text-cyan-700 dark:text-cyan-400',
    badgeClass:
      'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30',
  },
  cleared: {
    label: 'Cleared',
    color: '#22C55E',
    bg: 'rgba(34, 197, 94, 0.14)',
    border: '#22C55E',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    badgeClass:
      'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30',
  },
};

export const ACTION_STATUS_META: Record<ActionStatus, { label: string; dotClass: string }> = {
  open: { label: 'Open', dotClass: 'bg-red-500' },
  in_progress: { label: 'In Progress', dotClass: 'bg-cyan-500' },
  under_review: { label: 'Under Review', dotClass: 'bg-amber-500' },
  resolved: { label: 'Resolved', dotClass: 'bg-emerald-500' },
};

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60_000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
}

export function inferFileType(filename: string): DocumentFileType | null {
  const ext = filename.split('.').pop()?.toLowerCase();
  if (ext === 'pdf' || ext === 'docx' || ext === 'txt' || ext === 'json' || ext === 'md' || ext === 'csv') {
    return ext;
  }
  return null;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
