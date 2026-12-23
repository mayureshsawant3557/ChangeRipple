import {
  Bot,
  Building2,
  CheckSquare,
  Database,
  FileText,
  Globe,
  ListChecks,
  Server,
  ShieldCheck,
  Users,
  Webhook,
  Workflow,
} from 'lucide-react';
import type { ComponentType } from '../types/domain';

interface ComponentIconProps {
  type: ComponentType;
  className?: string;
}

const ICON_COLOR: Record<ComponentType, string> = {
  source_document: 'text-cyan-500 dark:text-cyan-400',
  business_policy: 'text-violet-600 dark:text-violet-400',
  requirement: 'text-indigo-500 dark:text-indigo-400',
  frontend_app: 'text-sky-500 dark:text-sky-400',
  backend_service: 'text-violet-500 dark:text-violet-400',
  api_endpoint: 'text-cyan-600 dark:text-cyan-300',
  database: 'text-emerald-600 dark:text-emerald-400',
  ai_assistant: 'text-fuchsia-500 dark:text-fuchsia-400',
  infrastructure: 'text-slate-600 dark:text-slate-300',
  department: 'text-amber-600 dark:text-amber-400',
  team: 'text-teal-600 dark:text-teal-400',
  action_item: 'text-rose-500 dark:text-rose-400',
};

export function ComponentIcon({ type, className = 'w-4 h-4' }: ComponentIconProps) {
  const cls = `${className} ${ICON_COLOR[type]}`;
  switch (type) {
    case 'source_document':
      return <FileText className={cls} />;
    case 'business_policy':
      return <ShieldCheck className={cls} />;
    case 'requirement':
      return <ListChecks className={cls} />;
    case 'frontend_app':
      return <Globe className={cls} />;
    case 'backend_service':
      return <Server className={cls} />;
    case 'api_endpoint':
      return <Webhook className={cls} />;
    case 'database':
      return <Database className={cls} />;
    case 'ai_assistant':
      return <Bot className={cls} />;
    case 'infrastructure':
      return <Workflow className={cls} />;
    case 'department':
      return <Building2 className={cls} />;
    case 'team':
      return <Users className={cls} />;
    case 'action_item':
      return <CheckSquare className={cls} />;
  }
}
