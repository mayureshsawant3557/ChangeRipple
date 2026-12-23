import type {
  ComponentNode,
  Dependency,
  EvidenceQuality,
  ImpactFinding,
  PropagationStep,
  Severity,
} from '../types/domain';

const SEVERITY_BY_TYPE: Record<ComponentNode['type'], Severity> = {
  source_document: 'high',
  business_policy: 'critical',
  requirement: 'critical',
  frontend_app: 'high',
  backend_service: 'critical',
  api_endpoint: 'high',
  database: 'critical',
  ai_assistant: 'medium',
  infrastructure: 'medium',
  department: 'medium',
  team: 'low',
  action_item: 'high',
};

const EVIDENCE_BY_REL: Record<Dependency['relationshipType'], EvidenceQuality> = {
  governs: 'Direct match',
  implements: 'Direct match',
  validates: 'Schema reference',
  persists: 'Schema reference',
  informs: 'Dependency link',
  depends_on: 'Dependency link',
  triggers: 'Heuristic review',
};

/**
 * Deterministic BFS propagation over registered dependencies.
 * Guarantees newly added registry components participate immediately in graph animation and analysis.
 */
export function buildPropagation(
  sourceId: string,
  components: ComponentNode[],
  dependencies: Dependency[],
  existingFindings: ImpactFinding[] = []
): PropagationStep[] {
  const componentMap = new Map(components.map((c) => [c.id, c]));
  const findingMap = new Map(existingFindings.map((f) => [f.componentId, f]));
  const outgoing = new Map<string, Dependency[]>();

  for (const dep of dependencies) {
    const list = outgoing.get(dep.sourceId) ?? [];
    list.push(dep);
    outgoing.set(dep.sourceId, list);
  }

  const visited = new Set<string>();
  const pathMap = new Map<string, string[]>();
  const steps: PropagationStep[] = [];
  const queue: Array<{ nodeId: string; wave: number; viaEdge: Dependency | null; fromId: string | null }> = [
    { nodeId: sourceId, wave: 0, viaEdge: null, fromId: null },
  ];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (!componentMap.has(current.nodeId)) continue;

    const alreadyVisited = visited.has(current.nodeId);
    if (!alreadyVisited) {
      visited.add(current.nodeId);
      const comp = componentMap.get(current.nodeId)!;
      const finding = findingMap.get(current.nodeId);
      const parentPath = current.fromId ? pathMap.get(current.fromId) ?? [] : [];
      const path = [...parentPath, current.nodeId];
      pathMap.set(current.nodeId, path);

      const severity: Severity =
        finding?.severity ??
        (current.wave === 0
          ? 'high'
          : current.wave >= 4
            ? SEVERITY_BY_TYPE[comp.type] === 'critical'
              ? 'high'
              : 'medium'
            : SEVERITY_BY_TYPE[comp.type]);

      const evidenceQuality: EvidenceQuality =
        finding?.evidenceQuality ??
        (current.viaEdge ? EVIDENCE_BY_REL[current.viaEdge.relationshipType] : 'Direct match');

      const reason =
        finding?.reason ??
        (current.viaEdge
          ? `Connected via "${current.viaEdge.label}" dependency: ${current.viaEdge.description}`
          : 'Originating source document change selected for impact analysis.');

      steps.push({
        stepIndex: steps.length,
        wave: current.wave,
        edgeId: current.viaEdge?.id ?? null,
        sourceId: current.fromId,
        targetId: current.nodeId,
        severity,
        reason,
        evidenceQuality,
        path,
        timestampOffsetMs: current.wave * 1100,
      });

      const nextEdges = outgoing.get(current.nodeId) ?? [];
      for (const edge of nextEdges) {
        if (!visited.has(edge.targetId)) {
          queue.push({
            nodeId: edge.targetId,
            wave: current.wave + 1,
            viaEdge: edge,
            fromId: current.nodeId,
          });
        }
      }
    }
  }

  return steps;
}

export function getUpstreamIds(targetId: string, dependencies: Dependency[]): Set<string> {
  const incoming = new Map<string, string[]>();
  for (const d of dependencies) {
    const arr = incoming.get(d.targetId) ?? [];
    arr.push(d.sourceId);
    incoming.set(d.targetId, arr);
  }
  const result = new Set<string>([targetId]);
  const stack = [targetId];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    for (const prev of incoming.get(cur) ?? []) {
      if (!result.has(prev)) {
        result.add(prev);
        stack.push(prev);
      }
    }
  }
  return result;
}

export function getDownstreamIds(sourceId: string, dependencies: Dependency[]): Set<string> {
  const outgoing = new Map<string, string[]>();
  for (const d of dependencies) {
    const arr = outgoing.get(d.sourceId) ?? [];
    arr.push(d.targetId);
    outgoing.set(d.sourceId, arr);
  }
  const result = new Set<string>([sourceId]);
  const stack = [sourceId];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    for (const next of outgoing.get(cur) ?? []) {
      if (!result.has(next)) {
        result.add(next);
        stack.push(next);
      }
    }
  }
  return result;
}
