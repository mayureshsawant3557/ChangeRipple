import { memo } from 'react';
import { BaseEdge, EdgeLabelRenderer, getBezierPath, type Edge, type EdgeProps } from '@xyflow/react';
import type { Severity } from '../../types/domain';
import { SEVERITY_META } from '../../utils/format';

export type EdgeAnimationState = 'idle' | 'active' | 'completed' | 'dimmed';

export interface RippleEdgeData extends Record<string, unknown> {
  label?: string;
  severity: Severity;
  animState: EdgeAnimationState;
  animateParticles: boolean;
  speed: number;
  selected?: boolean;
}

export type RippleFlowEdge = Edge<RippleEdgeData, 'ripple'>;

function RippleEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}: EdgeProps<RippleFlowEdge>) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature: 0.35,
  });

  const animState = data?.animState ?? 'idle';
  const severity = data?.severity ?? 'medium';
  const speed = data?.speed ?? 1;
  const animateParticles = Boolean(data?.animateParticles);
  const label = data?.label;

  const isHighlighted = selected || data?.selected;
  const sevColor = SEVERITY_META[severity].color;

  let stroke = 'var(--border-strong)';
  let strokeWidth = 1.6;
  let opacity = 0.72;
  let particleColor = '#22D3EE';

  if (animState === 'dimmed') {
    opacity = 0.16;
  } else if (animState === 'active') {
    stroke = '#22D3EE';
    strokeWidth = 2.6;
    opacity = 1;
    particleColor = '#22D3EE';
  } else if (animState === 'completed') {
    stroke = severity === 'critical' ? '#EF4444' : severity === 'high' ? '#F59E0B' : severity === 'cleared' ? '#22C55E' : '#8B5CF6';
    strokeWidth = isHighlighted ? 2.8 : 2.1;
    opacity = 0.92;
    particleColor = sevColor;
  } else if (isHighlighted) {
    stroke = '#8B5CF6';
    strokeWidth = 2.4;
    opacity = 1;
  }

  const pathId = `cr-edge-path-${id}`;
  const durationSec = Math.max(0.55, 1.45 / speed);

  return (
    <g style={{ opacity, transition: 'opacity 200ms ease' }}>
      {/* Exact Bézier path referenced by <mpath> so particles strictly follow curve */}
      <path id={pathId} d={edgePath} fill="none" stroke="none" />

      {animState === 'active' && (
        <path
          d={edgePath}
          fill="none"
          stroke="#22D3EE"
          strokeWidth={7}
          strokeOpacity={0.18}
          strokeLinecap="round"
        />
      )}

      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke,
          strokeWidth,
          transition: 'stroke 200ms ease, stroke-width 200ms ease',
        }}
      />

      {/* Luminous particles strictly following the SVG Bezier path */}
      {animateParticles && animState !== 'dimmed' && (animState === 'active' || isHighlighted) && (
        <>
          <circle r={animState === 'active' ? 4.2 : 3.2} fill={particleColor} opacity={0.95}>
            <animateMotion dur={`${durationSec}s`} repeatCount="indefinite" rotate="auto">
              <mpath href={`#${pathId}`} />
            </animateMotion>
          </circle>
          <circle r={animState === 'active' ? 7 : 5} fill={particleColor} opacity={0.28}>
            <animateMotion dur={`${durationSec}s`} repeatCount="indefinite" rotate="auto">
              <mpath href={`#${pathId}`} />
            </animateMotion>
          </circle>
          {animState === 'active' && (
            <circle r={3.2} fill="#F1F5F9" opacity={0.9}>
              <animateMotion
                dur={`${durationSec}s`}
                begin={`${durationSec * 0.5}s`}
                repeatCount="indefinite"
                rotate="auto"
              >
                <mpath href={`#${pathId}`} />
              </animateMotion>
            </circle>
          )}
        </>
      )}

      {label && animState !== 'dimmed' && (animState === 'active' || animState === 'completed' || isHighlighted) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'none',
            }}
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono border backdrop-blur-sm ${
              animState === 'active'
                ? 'bg-[var(--bg-elevated)]/95 border-cyan-500/40 text-cyan-600 dark:text-cyan-300'
                : 'bg-[var(--bg-surface)]/95 border-[var(--border-subtle)] text-[var(--text-muted)]'
            }`}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </g>
  );
}

export const RippleEdge = memo(RippleEdgeComponent);
