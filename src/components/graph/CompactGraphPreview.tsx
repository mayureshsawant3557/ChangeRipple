import { useMemo } from 'react';
import { Background, BackgroundVariant, ReactFlow, ReactFlowProvider } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store/useAppStore';
import { RippleNode, type RippleFlowNode } from './RippleNode';
import { RippleEdge, type RippleFlowEdge } from './RippleEdge';

const nodeTypes = { ripple: RippleNode };
const edgeTypes = { ripple: RippleEdge };

interface CompactGraphPreviewProps {
  analysisId?: string;
  heightClass?: string;
  interactive?: boolean;
}

function InnerCompactGraph({ analysisId, heightClass = 'h-[300px]', interactive = true }: CompactGraphPreviewProps) {
  const navigate = useNavigate();
  const components = useAppStore((s) => s.components);
  const dependencies = useAppStore((s) => s.dependencies);
  const analyses = useAppStore((s) => s.analyses);
  const activeAnalysisId = useAppStore((s) => s.activeAnalysisId);
  const setHighlightedNodeId = useAppStore((s) => s.setHighlightedNodeId);

  const analysis =
    analyses.find((a) => a.id === (analysisId ?? activeAnalysisId)) ?? analyses[0];

  const { nodes, edges } = useMemo(() => {
    const findingMap = new Map(analysis?.findings.map((f) => [f.componentId, f]) ?? []);
    const subsetIds = new Set(components.slice(0, 9).map((c) => c.id));
    const filteredComps = components.filter((c) => subsetIds.has(c.id));

    const flowNodes: RippleFlowNode[] = filteredComps.map((c, idx) => {
      const finding = findingMap.get(c.id);
      return {
        id: c.id,
        type: 'ripple',
        position: c.position ?? { x: (idx % 3) * 280, y: Math.floor(idx / 3) * 140 },
        draggable: false,
        data: {
          label: c.name,
          componentType: c.type,
          owner: c.owner,
          team: c.team,
          severity: finding?.severity ?? 'medium',
          statusLabel: c.defaultStatus,
          reviewStatus: finding?.reviewStatus,
          animState: c.id === analysis?.sourceComponentId ? 'source' : finding ? 'impacted' : 'idle',
          wave: finding?.wave,
          layout: 'horizontal',
        },
      };
    });

    const flowEdges: RippleFlowEdge[] = dependencies
      .filter((d) => subsetIds.has(d.sourceId) && subsetIds.has(d.targetId))
      .map((d) => ({
        id: d.id,
        source: d.sourceId,
        target: d.targetId,
        type: 'ripple',
        data: {
          label: undefined,
          severity: findingMap.get(d.targetId)?.severity ?? 'medium',
          animState: findingMap.has(d.targetId) ? 'completed' : 'idle',
          animateParticles: false,
          speed: 1,
        },
      }));

    return { nodes: flowNodes, edges: flowEdges };
  }, [components, dependencies, analysis]);

  return (
    <div className={`${heightClass} w-full rounded-lg overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-main)]`}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.16 }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={interactive}
        zoomOnScroll={false}
        panOnDrag={interactive}
        onNodeClick={
          interactive
            ? (_, node) => {
                setHighlightedNodeId(node.id);
                navigate(`/impact/${analysis?.id ?? ''}`);
              }
            : undefined
        }
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="var(--border-subtle)" />
      </ReactFlow>
    </div>
  );
}

export function CompactGraphPreview(props: CompactGraphPreviewProps) {
  return (
    <ReactFlowProvider>
      <InnerCompactGraph {...props} />
    </ReactFlowProvider>
  );
}
