import { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { ComponentIcon } from '../ComponentIcon';
import type { ComponentType, GraphLayout, Severity } from '../../types/domain';
import { COMPONENT_TYPE_META, SEVERITY_META } from '../../utils/format';

export type NodeAnimationState = 'idle' | 'source' | 'active' | 'impacted' | 'dimmed';

export interface RippleNodeData extends Record<string, unknown> {
  label: string;
  componentType: ComponentType;
  owner: string;
  team: string;
  severity: Severity;
  statusLabel: string;
  reviewStatus?: 'pending' | 'reviewed' | 'cleared';
  animState: NodeAnimationState;
  wave?: number;
  layout: GraphLayout;
  selectedMatch?: boolean;
  canCollapse?: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: (id: string) => void;
}

export type RippleFlowNode = Node<RippleNodeData, 'ripple'>;

const TYPE_ACCENT_BAR: Record<ComponentType, string> = {
  source_document: 'bg-cyan-500',
  business_policy: 'bg-violet-500',
  requirement: 'bg-indigo-500',
  frontend_app: 'bg-sky-500',
  backend_service: 'bg-violet-500',
  api_endpoint: 'bg-cyan-400',
  database: 'bg-emerald-500',
  ai_assistant: 'bg-fuchsia-500',
  infrastructure: 'bg-slate-400',
  department: 'bg-amber-500',
  team: 'bg-teal-500',
  action_item: 'bg-rose-500',
};

function RippleNodeComponent({ id, data, selected }: NodeProps<RippleFlowNode>) {
  const {
    label,
    componentType,
    severity,
    statusLabel,
    reviewStatus,
    animState,
    wave,
    layout,
    selectedMatch,
    canCollapse,
    isCollapsed,
    onToggleCollapse,
  } = data;

  const effectiveSeverity: Severity = reviewStatus === 'cleared' ? 'cleared' : severity;
  const sev = SEVERITY_META[effectiveSeverity];
  const typeMeta = COMPONENT_TYPE_META[componentType];

  const isHorizontal = layout === 'horizontal';
  const targetPos = isHorizontal ? Position.Left : Position.Top;
  const sourcePos = isHorizontal ? Position.Right : Position.Bottom;

  let borderColor = 'var(--border-subtle)';
  let boxShadow = 'none';

  if (animState === 'active') {
    borderColor = '#22D3EE';
    boxShadow = '0 0 0 2px rgba(34, 211, 238, 0.35), 0 0 22px rgba(34, 211, 238, 0.25)';
  } else if (animState === 'source') {
    borderColor = '#8B5CF6';
    boxShadow = '0 0 0 2px rgba(139, 92, 246, 0.35), 0 0 18px rgba(139, 92, 246, 0.2)';
  } else if (animState === 'impacted') {
    borderColor = sev.color;
    boxShadow = selected
      ? `0 0 0 2px ${sev.color}55, 0 8px 24px rgba(0,0,0,0.28)`
      : `0 0 0 1px ${sev.color}44`;
  } else if (selected || selectedMatch) {
    borderColor = '#8B5CF6';
    boxShadow = '0 0 0 2px rgba(139, 92, 246, 0.35)';
  }

  return (
    <div
      style={{
        borderColor,
        boxShadow,
        opacity: animState === 'dimmed' ? 0.28 : 1,
      }}
      className="relative w-[228px] rounded-xl border bg-[var(--bg-surface)] text-[var(--text-primary)] transition-all duration-200 select-none overflow-hidden"
    >
      {/* Component-specific subtle top bar */}
      <div className={`h-[3px] w-full ${animState === 'active' ? 'bg-cyan-400' : TYPE_ACCENT_BAR[componentType]}`} />

      <Handle
        type="target"
        position={targetPos}
        className="!w-2.5 !h-2.5 !bg-[var(--bg-elevated)] !border-[1.5px] !border-[var(--border-strong)]"
      />

      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-center shrink-0">
              <ComponentIcon type={componentType} className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] truncate">
                {typeMeta.shortLabel}
                {typeof wave === 'number' && wave > 0 ? ` · W${wave}` : wave === 0 ? ' · SRC' : ''}
              </div>
              <div className="text-[12.5px] font-semibold leading-tight text-[var(--text-primary)] truncate">
                {label}
              </div>
            </div>
          </div>

          {canCollapse && onToggleCollapse && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCollapse(id);
              }}
              aria-label={isCollapsed ? 'Expand downstream nodes' : 'Collapse downstream nodes'}
              className="nodrag nopan w-5 h-5 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] flex items-center justify-center shrink-0"
            >
              {isCollapsed ? '+' : '−'}
            </button>
          )}
        </div>

        <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium ${
              animState === 'active'
                ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40'
                : sev.badgeClass
            }`}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: animState === 'active' ? '#22D3EE' : sev.color }}
            />
            {animState === 'active' ? 'Scanning' : sev.label}
          </span>
          <span className="text-[10.5px] text-[var(--text-muted)] truncate max-w-[116px]">
            {statusLabel}
          </span>
        </div>
      </div>

      <Handle
        type="source"
        position={sourcePos}
        className="!w-2.5 !h-2.5 !bg-[var(--bg-elevated)] !border-[1.5px] !border-[var(--border-strong)]"
      />
    </div>
  );
}

export const RippleNode = memo(RippleNodeComponent);
