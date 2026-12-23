import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Background,
  BackgroundVariant,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type NodeChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Filter,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  SkipBack,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { RippleNode, type NodeAnimationState, type RippleFlowNode } from '../components/graph/RippleNode';
import { RippleEdge, type EdgeAnimationState, type RippleFlowEdge } from '../components/graph/RippleEdge';
import { ComponentIcon } from '../components/ComponentIcon';
import { getDownstreamIds, getUpstreamIds } from '../services/propagationEngine';
import { COMPONENT_TYPE_META, SEVERITY_META } from '../utils/format';
import type { ComponentType, GraphLayout, Severity } from '../types/domain';

const nodeTypes = { ripple: RippleNode };
const edgeTypes = { ripple: RippleEdge };

type PlaybackStatus = 'idle' | 'playing' | 'paused' | 'completed';

function computeAutoLayout(
  components: ReturnType<typeof useAppStore.getState>['components'],
  waveMap: Map<string, number>,
  layout: GraphLayout
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();
  const buckets = new Map<number, typeof components>();

  components.forEach((c) => {
    const wave = waveMap.get(c.id) ?? 0;
    const list = buckets.get(wave) ?? [];
    list.push(c);
    buckets.set(wave, list);
  });

  const sortedWaves = Array.from(buckets.keys()).sort((a, b) => a - b);
  sortedWaves.forEach((wave, wIdx) => {
    const list = buckets.get(wave)!;
    const total = list.length;
    list.forEach((c, idx) => {
      const offset = (idx - (total - 1) / 2);
      if (layout === 'horizontal') {
        positions.set(c.id, { x: wIdx * 290 + 40, y: offset * 155 + 260 });
      } else {
        positions.set(c.id, { x: offset * 270 + 420, y: wIdx * 155 + 40 });
      }
    });
  });

  return positions;
}

function ImpactExplorerInner() {
  const { analysisId } = useParams();
  const navigate = useNavigate();
  const { fitView, zoomIn, zoomOut, setCenter } = useReactFlow();
  const containerRef = useRef<HTMLDivElement>(null);

  const components = useAppStore((s) => s.components);
  const dependencies = useAppStore((s) => s.dependencies);
  const analyses = useAppStore((s) => s.analyses);
  const activeAnalysisId = useAppStore((s) => s.activeAnalysisId);
  const setActiveAnalysis = useAppStore((s) => s.setActiveAnalysis);
  const documents = useAppStore((s) => s.documents);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const updateComponentPosition = useAppStore((s) => s.updateComponentPosition);
  const updateFindingStatus = useAppStore((s) => s.updateFindingStatus);
  const addActionItem = useAppStore((s) => s.addActionItem);
  const pushToast = useAppStore((s) => s.pushToast);
  const selectedChangeId = useAppStore((s) => s.selectedChangeId);
  const setSelectedChangeId = useAppStore((s) => s.setSelectedChangeId);
  const highlightedNodeId = useAppStore((s) => s.highlightedNodeId);
  const setHighlightedNodeId = useAppStore((s) => s.setHighlightedNodeId);

  const analysis = useMemo(
    () => analyses.find((a) => a.id === (analysisId ?? activeAnalysisId)) ?? analyses[0],
    [analyses, analysisId, activeAnalysisId]
  );

  useEffect(() => {
    if (analysisId && analysisId !== activeAnalysisId && analyses.some((a) => a.id === analysisId)) {
      setActiveAnalysis(analysisId);
    }
  }, [analysisId, activeAnalysisId, analyses, setActiveAnalysis]);

  // Graph UI controls state
  const [layout, setLayout] = useState<GraphLayout>(settings.defaultLayout);
  const [speed, setSpeed] = useState<0.5 | 1 | 1.5 | 2>(settings.animationSpeed);
  const [showMiniMap, setShowMiniMap] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(true);

  const [severityFilter, setSeverityFilter] = useState<Severity | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<ComponentType | 'all'>('all');
  const [directionFilter, setDirectionFilter] = useState<'all' | 'upstream' | 'downstream'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [newActionTitle, setNewActionTitle] = useState('');
  const [newActionDue, setNewActionDue] = useState('2027-01-12');

  // Shared propagation animation state
  const steps = useMemo(() => analysis?.propagationSteps ?? [], [analysis]);
  const maxWave = useMemo(() => steps.reduce((m, s) => Math.max(m, s.wave), 0), [steps]);

  const [playback, setPlayback] = useState<PlaybackStatus>('completed');
  const [currentWave, setCurrentWave] = useState<number>(maxWave);
  const [customPositions, setCustomPositions] = useState<Map<string, { x: number; y: number }>>(new Map());

  // Sync wave when switching analysis
  useEffect(() => {
    setCurrentWave(maxWave);
    setPlayback('completed');
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setCollapsedIds(new Set());
  }, [analysis?.id, maxWave]);

  // Honor global highlight requests (from Command Palette / Action Items / Compare)
  useEffect(() => {
    if (highlightedNodeId) {
      setSelectedNodeId(highlightedNodeId);
      setHighlightedNodeId(null);
      const pos = customPositions.get(highlightedNodeId) ?? components.find((c) => c.id === highlightedNodeId)?.position;
      if (pos) {
        window.setTimeout(() => setCenter(pos.x + 110, pos.y + 40, { zoom: 1.0, duration: 400 }), 80);
      }
    }
  }, [highlightedNodeId, setHighlightedNodeId, customPositions, components, setCenter]);

  // Pause propagation when tab becomes inactive
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && playback === 'playing') {
        setPlayback('paused');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [playback]);

  // Controlled wave progression timer — zero idle loop
  useEffect(() => {
    if (playback !== 'playing') return;
    if (!settings.animationsEnabled) {
      setCurrentWave(maxWave);
      setPlayback('completed');
      return;
    }

    const delayMs = Math.max(420, 1250 / speed);
    const timer = window.setTimeout(() => {
      setCurrentWave((prev) => {
        if (prev >= maxWave) {
          setPlayback('completed');
          return maxWave;
        }
        return prev + 1;
      });
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [playback, currentWave, maxWave, speed, settings.animationsEnabled]);

  const handleRunAnalysis = useCallback(() => {
    setSelectedChangeId(null);
    setCurrentWave(0);
    setPlayback('playing');
  }, [setSelectedChangeId]);

  const handleReset = useCallback(() => {
    setPlayback('idle');
    setCurrentWave(-1);
    setSeverityFilter('all');
    setTypeFilter('all');
    setDirectionFilter('all');
    setSearchQuery('');
    setSelectedChangeId(null);
    setSelectedEdgeId(null);
    setCollapsedIds(new Set());
    window.setTimeout(() => fitView({ padding: 0.14, duration: 300 }), 40);
  }, [fitView, setSelectedChangeId]);

  const handleToggleLayout = useCallback(() => {
    const next: GraphLayout = layout === 'horizontal' ? 'vertical' : 'horizontal';
    setLayout(next);
    setCustomPositions(new Map());
    updateSettings({ defaultLayout: next });
    window.setTimeout(() => fitView({ padding: 0.14, duration: 350 }), 60);
  }, [layout, updateSettings, fitView]);

  const handleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const findingMap = useMemo(
    () => new Map((analysis?.findings ?? []).map((f) => [f.componentId, f])),
    [analysis]
  );

  const waveMap = useMemo(() => {
    const map = new Map<string, number>();
    steps.forEach((s) => map.set(s.targetId, s.wave));
    return map;
  }, [steps]);

  const autoPositions = useMemo(
    () => computeAutoLayout(components, waveMap, layout),
    [components, waveMap, layout]
  );

  const outgoingCount = useMemo(() => {
    const m = new Map<string, number>();
    dependencies.forEach((d) => m.set(d.sourceId, (m.get(d.sourceId) ?? 0) + 1));
    return m;
  }, [dependencies]);

  // Compute hidden downstream nodes from collapsed toggles
  const hiddenIds = useMemo(() => {
    const hidden = new Set<string>();
    collapsedIds.forEach((cid) => {
      const ds = getDownstreamIds(cid, dependencies);
      ds.forEach((id) => {
        if (id !== cid) hidden.add(id);
      });
    });
    return hidden;
  }, [collapsedIds, dependencies]);

  const directionFocusSet = useMemo(() => {
    if (directionFilter === 'all' || !selectedNodeId) return null;
    return directionFilter === 'upstream'
      ? getUpstreamIds(selectedNodeId, dependencies)
      : getDownstreamIds(selectedNodeId, dependencies);
  }, [directionFilter, selectedNodeId, dependencies]);

  const selectedChange = useMemo(
    () => analysis?.changes.find((c) => c.id === selectedChangeId) ?? null,
    [analysis, selectedChangeId]
  );

  const toggleCollapse = useCallback((id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const { flowNodes, flowEdges, reachedCount } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const visibleComponents = components.filter((c) => !hiddenIds.has(c.id));
    const visibleIds = new Set(visibleComponents.map((c) => c.id));
    let reached = 0;

    const nodes: RippleFlowNode[] = visibleComponents.map((comp) => {
      const finding = findingMap.get(comp.id);
      const effectiveSev: Severity =
        finding?.reviewStatus === 'cleared' ? 'cleared' : finding?.severity ?? 'medium';
      const wave = waveMap.get(comp.id);

      const matchesSearch =
        !q ||
        comp.name.toLowerCase().includes(q) ||
        comp.team.toLowerCase().includes(q) ||
        comp.owner.toLowerCase().includes(q);
      const matchesSeverity = severityFilter === 'all' || effectiveSev === severityFilter;
      const matchesType = typeFilter === 'all' || comp.type === typeFilter;
      const matchesDirection = !directionFocusSet || directionFocusSet.has(comp.id);
      const matchesChange =
        !selectedChange || selectedChange.affectedComponentIds.includes(comp.id) || comp.id === analysis?.sourceComponentId;

      const isFilteredOut =
        !(matchesSearch && matchesSeverity && matchesType && matchesDirection && matchesChange);

      let animState: NodeAnimationState = 'idle';
      if (isFilteredOut) {
        animState = 'dimmed';
      } else if (playback === 'idle' || currentWave < 0) {
        animState = 'idle';
      } else if (typeof wave === 'number') {
        if (wave === currentWave && playback === 'playing') {
          animState = 'active';
          reached++;
        } else if (wave <= currentWave) {
          animState = wave === 0 ? 'source' : 'impacted';
          reached++;
        } else {
          animState = 'idle';
        }
      }

      const fallbackPos =
        layout === 'horizontal' && comp.position
          ? comp.position
          : autoPositions.get(comp.id) ?? { x: 80, y: 120 };
      const pos = customPositions.get(comp.id) ?? fallbackPos;

      return {
        id: comp.id,
        type: 'ripple',
        position: pos,
        selected: comp.id === selectedNodeId,
        data: {
          label: comp.name,
          componentType: comp.type,
          owner: comp.owner,
          team: comp.team,
          severity: finding?.severity ?? 'medium',
          statusLabel: comp.defaultStatus,
          reviewStatus: finding?.reviewStatus,
          animState,
          wave,
          layout,
          selectedMatch: Boolean(q && matchesSearch),
          canCollapse: (outgoingCount.get(comp.id) ?? 0) > 0,
          isCollapsed: collapsedIds.has(comp.id),
          onToggleCollapse: toggleCollapse,
        },
      };
    });

    const nodeStateMap = new Map(nodes.map((n) => [n.id, n.data.animState]));

    const edges: RippleFlowEdge[] = dependencies
      .filter((d) => visibleIds.has(d.sourceId) && visibleIds.has(d.targetId))
      .map((dep) => {
        const srcState = nodeStateMap.get(dep.sourceId) ?? 'idle';
        const tgtState = nodeStateMap.get(dep.targetId) ?? 'idle';
        const srcWave = waveMap.get(dep.sourceId);
        const tgtWave = waveMap.get(dep.targetId);
        const tgtFinding = findingMap.get(dep.targetId);
        const sev: Severity =
          tgtFinding?.reviewStatus === 'cleared' ? 'cleared' : tgtFinding?.severity ?? 'medium';

        let animState: EdgeAnimationState = 'idle';
        if (srcState === 'dimmed' || tgtState === 'dimmed') {
          animState = 'dimmed';
        } else if (playback === 'playing' && typeof srcWave === 'number' && typeof tgtWave === 'number') {
          if (tgtWave === currentWave && srcWave < currentWave) {
            animState = 'active';
          } else if (tgtWave < currentWave && srcWave < currentWave) {
            animState = 'completed';
          }
        } else if ((playback === 'completed' || playback === 'paused') && currentWave >= 0) {
          if (typeof srcWave === 'number' && typeof tgtWave === 'number' && tgtWave <= currentWave && srcWave < tgtWave) {
            animState = tgtWave === currentWave && playback === 'paused' ? 'active' : 'completed';
          }
        }

        const isSelectedEdge = dep.id === selectedEdgeId || dep.sourceId === selectedNodeId || dep.targetId === selectedNodeId;

        return {
          id: dep.id,
          source: dep.sourceId,
          target: dep.targetId,
          type: 'ripple',
          selected: dep.id === selectedEdgeId,
          data: {
            label: dep.label,
            severity: sev,
            animState,
            animateParticles: settings.animationsEnabled && playback !== 'paused',
            speed,
            selected: isSelectedEdge && animState !== 'dimmed',
          },
        };
      });

    return { flowNodes: nodes, flowEdges: edges, reachedCount: reached };
  }, [
    components,
    dependencies,
    hiddenIds,
    findingMap,
    waveMap,
    searchQuery,
    severityFilter,
    typeFilter,
    directionFocusSet,
    selectedChange,
    analysis?.sourceComponentId,
    playback,
    currentWave,
    layout,
    autoPositions,
    customPositions,
    selectedNodeId,
    selectedEdgeId,
    outgoingCount,
    collapsedIds,
    toggleCollapse,
    settings.animationsEnabled,
    speed,
  ]);

  const handleNodesChange = useCallback(
    (changes: NodeChange<RippleFlowNode>[]) => {
      changes.forEach((ch) => {
        if (ch.type === 'position' && ch.position) {
          setCustomPositions((prev) => {
            const next = new Map(prev);
            next.set(ch.id, ch.position!);
            return next;
          });
          if (!ch.dragging && layout === 'horizontal') {
            updateComponentPosition(ch.id, ch.position);
          }
        }
      });
    },
    [layout, updateComponentPosition]
  );

  const selectedComponent = components.find((c) => c.id === selectedNodeId) ?? null;
  const selectedFinding = selectedNodeId ? findingMap.get(selectedNodeId) ?? null : null;
  const selectedEdge = dependencies.find((d) => d.id === selectedEdgeId) ?? null;

  const openCreateActionModal = () => {
    if (!selectedComponent) return;
    setNewActionTitle(`Review impact on ${selectedComponent.name}`);
    setActionModalOpen(true);
  };

  const handleCreateAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComponent || !analysis || !newActionTitle.trim()) return;
    addActionItem({
      workspaceId: analysis.workspaceId,
      title: newActionTitle.trim(),
      description:
        selectedFinding?.reason ?? `Follow-up triggered from Impact Explorer for ${selectedComponent.name}.`,
      componentId: selectedComponent.id,
      analysisId: analysis.id,
      severity:
        selectedFinding?.severity && selectedFinding.severity !== 'cleared'
          ? selectedFinding.severity
          : 'medium',
      owner: selectedComponent.owner,
      dueDate: newActionDue,
      evidence: selectedFinding?.changedRequirement ?? analysis.title,
      status: 'open',
    });
    setActionModalOpen(false);
    pushToast({
      title: 'Action item created',
      description: `Linked to ${selectedComponent.name} and synced with Overview.`,
      tone: 'success',
    });
  };

  return (
    <div
      ref={containerRef}
      className="relative flex flex-col h-full bg-[var(--bg-main)] overflow-hidden"
    >
      {/* Top graph toolbar */}
      <div className="shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-3 py-2 flex flex-wrap items-center justify-between gap-2 z-10">
        <div className="flex flex-wrap items-center gap-2">
          {/* Analysis selector */}
          <select
            aria-label="Select impact analysis"
            value={analysis?.id ?? ''}
            onChange={(e) => navigate(`/impact/${e.target.value}`)}
            className="h-8 max-w-[230px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-[12px] font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
          >
            {analyses.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>

          {/* Primary playback controls */}
          <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
            {playback !== 'playing' ? (
              <button
                type="button"
                onClick={() => {
                  if (playback === 'paused' && currentWave < maxWave) setPlayback('playing');
                  else handleRunAnalysis();
                }}
                className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-[var(--accent-primary)] text-white text-[12px] font-medium hover:opacity-92"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {playback === 'paused' ? 'Resume' : 'Run Analysis'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setPlayback('paused')}
                className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 text-[12px] font-medium"
              >
                <Pause className="w-3.5 h-3.5" />
                Pause
              </button>
            )}
            <button
              type="button"
              onClick={handleRunAnalysis}
              title="Replay propagation"
              aria-label="Replay propagation"
              className="h-7 w-7 flex items-center justify-center rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset graph"
              aria-label="Reset graph"
              className="h-7 w-7 flex items-center justify-center rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Speed */}
          <select
            aria-label="Animation speed"
            value={speed}
            onChange={(e) => {
              const next = Number(e.target.value) as 0.5 | 1 | 1.5 | 2;
              setSpeed(next);
              updateSettings({ animationSpeed: next });
            }}
            className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-[11.5px] font-mono text-[var(--text-secondary)]"
          >
            <option value={0.5}>0.5x</option>
            <option value={1}>1x</option>
            <option value={1.5}>1.5x</option>
            <option value={2}>2x</option>
          </select>

          {/* Live counter */}
          <div className="hidden md:flex items-center gap-2 px-2.5 h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11.5px] font-mono">
            <span
              className={`w-2 h-2 rounded-full ${
                playback === 'playing'
                  ? 'bg-cyan-400 animate-pulse'
                  : playback === 'completed'
                    ? 'bg-violet-500'
                    : 'bg-[var(--text-muted)]'
              }`}
            />
            <span className="tabular-nums text-[var(--text-primary)]">
              {reachedCount}/{components.length} reached
            </span>
            <span className="text-[var(--text-muted)]">·</span>
            <span className="text-[var(--text-secondary)]">
              Wave {Math.max(0, currentWave)}/{maxWave}
            </span>
          </div>
        </div>

        {/* Right graph tools */}
        <div className="flex items-center gap-1.5">
          <div className="relative hidden sm:block">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find node..."
              aria-label="Search graph nodes"
              className="h-8 w-36 xl:w-44 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8 pr-2.5 text-[12px] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border text-[12px] font-medium transition-colors ${
              showFilters || severityFilter !== 'all' || typeFilter !== 'all' || directionFilter !== 'all'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Filters</span>
          </button>
          <button
            type="button"
            onClick={handleToggleLayout}
            title={`Switch to ${layout === 'horizontal' ? 'vertical' : 'horizontal'} layout`}
            aria-label="Toggle graph layout orientation"
            className="h-8 px-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 text-[12px]"
          >
            {layout === 'horizontal' ? (
              <ArrowUpDown className="w-3.5 h-3.5" />
            ) : (
              <ArrowLeftRight className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => zoomIn({ duration: 180 })}
            aria-label="Zoom in"
            className="h-8 w-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => zoomOut({ duration: 180 })}
            aria-label="Zoom out"
            className="h-8 w-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fitView({ padding: 0.14, duration: 280 })}
            aria-label="Fit view"
            className="h-8 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hidden sm:inline-flex"
          >
            Fit
          </button>
          <button
            type="button"
            onClick={() => setShowMiniMap((v) => !v)}
            aria-label="Toggle minimap"
            className={`h-8 w-8 rounded-lg border flex items-center justify-center ${
              showMiniMap
                ? 'border-[var(--accent-flow)]/50 bg-[var(--accent-flow-soft)] text-[var(--accent-flow)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleFullscreen}
            aria-label="Toggle fullscreen"
            className="h-8 w-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Expandable filter bar */}
      <AnimatePresence>
        {(showFilters || selectedChange) && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="shrink-0 overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 z-10"
          >
            <div className="flex flex-wrap items-center gap-2.5 text-[12px]">
              <label className="flex items-center gap-1.5">
                <span className="text-[var(--text-muted)]">Severity</span>
                <select
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value as Severity | 'all')}
                  className="h-7 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 text-[12px]"
                >
                  <option value="all">All</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                  <option value="cleared">Cleared</option>
                </select>
              </label>

              <label className="flex items-center gap-1.5">
                <span className="text-[var(--text-muted)]">Type</span>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as ComponentType | 'all')}
                  className="h-7 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 text-[12px]"
                >
                  <option value="all">All types</option>
                  {Object.entries(COMPONENT_TYPE_META).map(([key, meta]) => (
                    <option key={key} value={key}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-1.5">
                <span className="text-[var(--text-muted)]">Path</span>
                <select
                  value={directionFilter}
                  onChange={(e) => setDirectionFilter(e.target.value as 'all' | 'upstream' | 'downstream')}
                  disabled={!selectedNodeId}
                  className="h-7 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 text-[12px] disabled:opacity-50"
                >
                  <option value="all">All connections</option>
                  <option value="upstream">Upstream of selected</option>
                  <option value="downstream">Downstream of selected</option>
                </select>
              </label>

              {collapsedIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => setCollapsedIds(new Set())}
                  className="h-7 px-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--accent-flow)] hover:underline"
                >
                  Expand all ({collapsedIds.size} collapsed)
                </button>
              )}

              {selectedChange && (
                <div className="ml-auto inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300">
                  <span>Filtering by change: {selectedChange.title}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedChangeId(null)}
                    aria-label="Clear change filter"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main canvas + Inspector */}
      <div className="flex-1 min-h-0 flex relative">
        <div className="flex-1 min-w-0 h-full relative">
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onNodesChange={handleNodesChange}
            onNodeClick={(_, node) => {
              setSelectedNodeId(node.id);
              setSelectedEdgeId(null);
            }}
            onEdgeClick={(_, edge) => {
              setSelectedEdgeId(edge.id);
              setSelectedNodeId(null);
            }}
            onPaneClick={() => {
              setSelectedNodeId(null);
              setSelectedEdgeId(null);
            }}
            fitView
            fitViewOptions={{ padding: 0.14 }}
            minZoom={0.25}
            maxZoom={1.75}
            nodesConnectable={false}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={24}
              size={1.2}
              color="var(--border-subtle)"
            />
            {showMiniMap && (
              <MiniMap
                pannable
                zoomable
                nodeColor={(n) => {
                  const data = n.data as { animState?: string; severity?: Severity };
                  if (data?.animState === 'active') return '#22D3EE';
                  if (data?.animState === 'source') return '#8B5CF6';
                  return SEVERITY_META[data?.severity ?? 'medium'].color;
                }}
              />
            )}
          </ReactFlow>

          {/* Subtle legend overlay */}
          <div className="hidden md:flex items-center gap-3 absolute left-3 bottom-3 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur text-[11px] text-[var(--text-secondary)] pointer-events-none">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              Processing
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-violet-500" />
              Impact
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              Critical
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              High / Risk
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Cleared
            </span>
          </div>
        </div>

        {/* Right-side Node / Edge Inspector Drawer */}
        <AnimatePresence>
          {(selectedComponent || selectedEdge) && (
            <motion.aside
              initial={{ x: 340, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 340, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="w-[340px] max-w-[92vw] shrink-0 h-full border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-y-auto z-20 absolute right-0 top-0 bottom-0 lg:static shadow-2xl lg:shadow-none"
            >
              <div className="sticky top-0 flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                <span className="text-[11.5px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  {selectedComponent ? 'Component Inspector' : 'Dependency Edge'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedNodeId(null);
                    setSelectedEdgeId(null);
                  }}
                  aria-label="Close inspector"
                  className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {selectedComponent && (
                <div className="p-4 space-y-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-center shrink-0">
                        <ComponentIcon type={selectedComponent.type} className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-[15px] font-semibold leading-tight">
                          {selectedComponent.name}
                        </h2>
                        <p className="text-[11.5px] font-mono text-[var(--text-muted)]">
                          {COMPONENT_TYPE_META[selectedComponent.type].label}
                        </p>
                      </div>
                    </div>
                    <p className="text-[12.5px] text-[var(--text-secondary)] mt-2.5 leading-relaxed">
                      {selectedComponent.description}
                    </p>
                  </div>

                  {/* Owner & Severity */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-2.5">
                      <span className="text-[10.5px] font-mono uppercase text-[var(--text-muted)]">Owner</span>
                      <p className="text-[12.5px] font-medium mt-0.5 truncate">{selectedComponent.owner}</p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">{selectedComponent.team}</p>
                    </div>
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-2.5">
                      <span className="text-[10.5px] font-mono uppercase text-[var(--text-muted)]">Severity</span>
                      <div className="mt-1">
                        {(() => {
                          const sev: Severity =
                            selectedFinding?.reviewStatus === 'cleared'
                              ? 'cleared'
                              : selectedFinding?.severity ?? 'medium';
                          return (
                            <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-medium ${SEVERITY_META[sev].badgeClass}`}>
                              {SEVERITY_META[sev].label}
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* Evidence quality + Review Status */}
                  {selectedFinding && (
                    <>
                      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3 space-y-2.5">
                        <div>
                          <span className="text-[10.5px] font-mono uppercase text-[var(--text-muted)]">
                            Reason for Potential Impact
                          </span>
                          <p className="text-[12.5px] text-[var(--text-primary)] mt-1 leading-relaxed">
                            {selectedFinding.reason}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-[var(--border-subtle)]">
                          <span className="text-[10.5px] font-mono uppercase text-[var(--text-muted)]">
                            Relevant Changed Requirement
                          </span>
                          <p className="text-[12px] text-[var(--accent-flow)] font-mono mt-0.5">
                            {selectedFinding.changedRequirement}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
                          <span className="text-[10.5px] font-mono uppercase text-[var(--text-muted)]">
                            Evidence Quality
                          </span>
                          <span className="text-[11.5px] font-medium px-2 py-0.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)]">
                            {selectedFinding.evidenceQuality}
                          </span>
                        </div>
                      </div>

                      <div>
                        <span className="text-[10.5px] font-mono uppercase text-[var(--text-muted)]">
                          Dependency Path
                        </span>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[11.5px]">
                          {selectedFinding.dependencyPath.map((pid, idx) => {
                            const node = components.find((c) => c.id === pid);
                            return (
                              <span key={`${pid}-${idx}`} className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setSelectedNodeId(pid)}
                                  className={`px-1.5 py-0.5 rounded border transition-colors ${
                                    pid === selectedComponent.id
                                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                  }`}
                                >
                                  {node?.name.split(' ').slice(0, 2).join(' ') ?? pid}
                                </button>
                                {idx < selectedFinding.dependencyPath.length - 1 && (
                                  <span className="text-[var(--text-muted)]">→</span>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3">
                        <span className="text-[10.5px] font-mono uppercase text-[var(--text-muted)]">
                          Recommended Action
                        </span>
                        <p className="text-[12.5px] text-[var(--text-secondary)] mt-1 leading-relaxed">
                          {selectedFinding.recommendedAction}
                        </p>
                      </div>

                      {/* Review Status switcher */}
                      <div>
                        <span className="text-[10.5px] font-mono uppercase text-[var(--text-muted)]">
                          Review Status
                        </span>
                        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                          {(['pending', 'reviewed', 'cleared'] as const).map((status) => (
                            <button
                              key={status}
                              type="button"
                              onClick={() => {
                                updateFindingStatus(analysis.id, selectedComponent.id, status);
                                pushToast({
                                  title: `${selectedComponent.name} marked ${status}`,
                                  tone: status === 'cleared' ? 'success' : 'info',
                                });
                              }}
                              className={`py-1.5 rounded-lg border text-[11.5px] font-medium capitalize transition-colors ${
                                selectedFinding.reviewStatus === status
                                  ? status === 'cleared'
                                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                    : 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                              }`}
                            >
                              {status}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Related documents */}
                  <div>
                    <span className="text-[10.5px] font-mono uppercase text-[var(--text-muted)]">
                      Related Documents
                    </span>
                    <div className="mt-1.5 space-y-1.5">
                      {selectedComponent.documentRefs.map((docId) => {
                        const doc = documents.find((d) => d.id === docId);
                        if (!doc) return null;
                        return (
                          <button
                            key={docId}
                            type="button"
                            onClick={() => navigate(`/compare/${doc.id}`)}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 hover:border-[var(--border-strong)] text-left"
                          >
                            <span className="text-[12px] font-mono truncate">{doc.name}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                          </button>
                        );
                      })}
                      {selectedComponent.documentRefs.length === 0 && (
                        <p className="text-[12px] text-[var(--text-muted)]">No documents linked.</p>
                      )}
                    </div>
                  </div>

                  {/* Action CTA */}
                  <button
                    type="button"
                    onClick={openCreateActionModal}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[var(--accent-primary)] text-white text-[13px] font-medium hover:opacity-92"
                  >
                    <Plus className="w-4 h-4" />
                    Create Action Item
                  </button>
                </div>
              )}

              {selectedEdge && !selectedComponent && (
                <div className="p-4 space-y-3">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3">
                    <span className="text-[10.5px] font-mono uppercase text-[var(--text-muted)]">
                      Relationship
                    </span>
                    <p className="text-[14px] font-semibold mt-1">{selectedEdge.label}</p>
                    <p className="text-[11px] font-mono text-[var(--accent-flow)] mt-0.5">
                      {selectedEdge.relationshipType}
                    </p>
                  </div>
                  <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
                    {selectedEdge.description}
                  </p>
                  <div className="space-y-2 text-[12px]">
                    <div className="flex items-center justify-between px-3 py-2 rounded-lg border border-[var(--border-subtle)]">
                      <span className="text-[var(--text-muted)]">From</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedNodeId(selectedEdge.sourceId);
                          setSelectedEdgeId(null);
                        }}
                        className="font-medium text-[var(--accent-primary)] hover:underline"
                      >
                        {components.find((c) => c.id === selectedEdge.sourceId)?.name}
                      </button>
                    </div>
                    <div className="flex items-center justify-between px-3 py-2 rounded-lg border border-[var(--border-subtle)]">
                      <span className="text-[var(--text-muted)]">To</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedNodeId(selectedEdge.targetId);
                          setSelectedEdgeId(null);
                        }}
                        className="font-medium text-[var(--accent-primary)] hover:underline"
                      >
                        {components.find((c) => c.id === selectedEdge.targetId)?.name}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom expandable Propagation Timeline */}
      <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] z-10">
        <button
          type="button"
          onClick={() => setTimelineOpen((v) => !v)}
          className="w-full px-4 py-2 flex items-center justify-between text-[12px] hover:bg-[var(--bg-elevated)]/60 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <span className="font-mono uppercase tracking-wider text-[11px] text-[var(--text-muted)]">
              Propagation Timeline
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[10.5px] text-[var(--text-secondary)]">
              {steps.length} steps · {maxWave + 1} waves
            </span>
            <span className="hidden sm:inline text-[11.5px] text-[var(--text-muted)]">
              Click any step to jump & inspect
            </span>
          </div>
          {timelineOpen ? <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" /> : <ChevronUp className="w-4 h-4 text-[var(--text-muted)]" />}
        </button>

        <AnimatePresence>
          {timelineOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="overflow-hidden border-t border-[var(--border-subtle)]"
            >
              <div className="flex gap-2 overflow-x-auto px-4 py-2.5">
                {steps.map((step) => {
                  const comp = components.find((c) => c.id === step.targetId);
                  const reached = step.wave <= currentWave && playback !== 'idle';
                  const isCurrentWave = step.wave === currentWave && playback !== 'idle';
                  const sev = SEVERITY_META[step.severity];

                  return (
                    <button
                      key={step.stepIndex}
                      type="button"
                      onClick={() => {
                        setPlayback('paused');
                        setCurrentWave(step.wave);
                        setSelectedNodeId(step.targetId);
                        setSelectedEdgeId(null);
                      }}
                      className={`shrink-0 w-[188px] text-left rounded-lg border px-2.5 py-2 transition-all ${
                        isCurrentWave
                          ? 'border-cyan-400 bg-cyan-500/10'
                          : reached
                            ? 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono">
                        <span className="text-[var(--text-muted)]">
                          {step.wave === 0 ? 'SRC' : `WAVE ${step.wave}`}
                        </span>
                        <span style={{ color: sev.color }} className="uppercase">
                          {sev.label}
                        </span>
                      </div>
                      <div className="text-[12px] font-medium text-[var(--text-primary)] truncate mt-0.5 flex items-center gap-1">
                        {reached && step.wave < currentWave && (
                          <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                        )}
                        <span className="truncate">{comp?.name ?? step.targetId}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Create Action Item Modal */}
      <AnimatePresence>
        {actionModalOpen && selectedComponent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActionModalOpen(false)}
              className="absolute inset-0 bg-black/60"
            />
            <motion.form
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onSubmit={handleCreateAction}
              className="relative w-full max-w-md rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold">Create Action Item</h3>
                <button
                  type="button"
                  onClick={() => setActionModalOpen(false)}
                  aria-label="Close modal"
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3 text-[13px]">
                <label className="block">
                  <span className="text-[12px] text-[var(--text-secondary)]">Title</span>
                  <input
                    required
                    value={newActionTitle}
                    onChange={(e) => setNewActionTitle(e.target.value)}
                    className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-[13px]"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[12px] text-[var(--text-secondary)]">Owner</span>
                    <div className="mt-1 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 flex items-center text-[12.5px]">
                      {selectedComponent.owner}
                    </div>
                  </div>
                  <label className="block">
                    <span className="text-[12px] text-[var(--text-secondary)]">Due date</span>
                    <input
                      type="date"
                      value={newActionDue}
                      onChange={(e) => setNewActionDue(e.target.value)}
                      className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[12.5px]"
                    />
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActionModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] text-[13px] hover:bg-[var(--bg-elevated)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-[13px] font-medium hover:opacity-92"
                >
                  Create Action
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ImpactExplorerPage() {
  return (
    <ReactFlowProvider>
      <ImpactExplorerInner />
    </ReactFlowProvider>
  );
}
