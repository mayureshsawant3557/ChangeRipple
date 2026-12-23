import type {
  Analysis,
  ChangeRecord,
  ComponentNode,
  Dependency,
  DocumentRecord,
  ImpactFinding,
  Report,
} from '../types/domain';
import { API_CONFIG, isDemoMode } from './apiConfig';
import { computeTextDiff, canClientDiff } from './diffEngine';
import { buildPropagation } from './propagationEngine';

export interface RunAnalysisInput {
  workspaceId: string;
  title: string;
  sourceDocumentId: string;
  sourceDocumentName: string;
  fileType: DocumentRecord['fileType'];
  previousVersion: string;
  newVersion: string;
  previousContent?: string;
  newContent?: string;
  sourceComponentId: string;
  scope: Analysis['scope'];
  selectedComponentIds: string[];
  includeAiSummary: boolean;
  generateActionItems: boolean;
  components: ComponentNode[];
  dependencies: Dependency[];
}

export interface AnalysisStageUpdate {
  stageIndex: number;
  label: string;
  message: string;
}

export const ANALYSIS_STAGES = [
  'Reading document versions',
  'Comparing content',
  'Identifying changed requirements',
  'Matching registered dependencies',
  'Propagating potential impact',
  'Preparing action items',
] as const;

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Analysis cancelled', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      cleanup();
      resolve();
    }, ms);
    const onAbort = () => {
      cleanup();
      reject(new DOMException('Analysis cancelled', 'AbortError'));
    };
    const cleanup = () => {
      window.clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Typed service layer ready to swap for real FastAPI calls without rewriting UI components.
 */
export const changeRippleService = {
  config: API_CONFIG,

  async runDemoAnalysis(
    input: RunAnalysisInput,
    onStage: (update: AnalysisStageUpdate) => void,
    signal?: AbortSignal
  ): Promise<{ analysis: Analysis; report: Report }> {
    const startTime = Date.now();
    const isRealDiff =
      canClientDiff(input.fileType) &&
      typeof input.previousContent === 'string' &&
      typeof input.newContent === 'string';

    // Simulate staged progress while performing genuine client-side diff & graph propagation.
    const stageMessages = [
      `Loaded ${input.sourceDocumentName} (${input.previousVersion} → ${input.newVersion}) in demo mode.`,
      isRealDiff
        ? `Running client-side line comparison for ${input.fileType.toUpperCase()} content.`
        : `Binary ${input.fileType.toUpperCase()} detected; using labeled demonstration diff rules.`,
      'Extracting added, removed, and modified requirement sections.',
      `Matching against ${input.selectedComponentIds.length} selected registry components.`,
      'Traversing registered dependency graph to compute downstream impact waves.',
      input.generateActionItems
        ? 'Preparing reviewable action items linked to affected nodes.'
        : 'Finalizing impact report without auto-generated actions.',
    ];

    for (let i = 0; i < ANALYSIS_STAGES.length; i++) {
      onStage({ stageIndex: i, label: ANALYSIS_STAGES[i], message: stageMessages[i] });
      await sleep(i === 1 ? 650 : 520, signal);
    }

    const analysisId = `ana-${Date.now()}`;
    const scopedComponents =
      input.selectedComponentIds.length > 0
        ? input.components.filter(
            (c) =>
              input.selectedComponentIds.includes(c.id) || c.id === input.sourceComponentId
          )
        : input.components;

    const scopedIds = new Set(scopedComponents.map((c) => c.id));
    const scopedDependencies = input.dependencies.filter(
      (d) => scopedIds.has(d.sourceId) && scopedIds.has(d.targetId)
    );

    const steps = buildPropagation(input.sourceComponentId, scopedComponents, scopedDependencies);

    let changes: ChangeRecord[] = [];
    if (isRealDiff) {
      const diff = computeTextDiff(input.previousContent!, input.newContent!, input.fileType);
      const changedRows = diff.rows.filter((r) => r.type !== 'unchanged').slice(0, 12);
      changes = changedRows.map((row, idx) => ({
        id: `chg-${Date.now()}-${idx}`,
        analysisId,
        documentId: input.sourceDocumentId,
        type: row.type === 'unchanged' ? 'modified' : row.type,
        section: row.section,
        lineNumber: row.newLineNo ?? row.oldLineNo ?? idx + 1,
        title: `${row.type === 'added' ? 'Added' : row.type === 'removed' ? 'Removed' : 'Modified'} line in ${row.section}`,
        beforeText: row.oldText,
        afterText: row.newText,
        severity: row.type === 'removed' ? 'high' : row.type === 'added' ? 'high' : 'medium',
        affectedComponentIds: steps.slice(1, 5).map((s) => s.targetId),
      }));
    } else {
      changes = [
        {
          id: `chg-${Date.now()}-0`,
          analysisId,
          documentId: input.sourceDocumentId,
          type: 'modified',
          section: 'Demo Binary Extraction',
          lineNumber: 1,
          title: `Simulated change detected in ${input.sourceDocumentName} (${input.newVersion})`,
          beforeText: `${input.sourceDocumentName} v${input.previousVersion} baseline`,
          afterText: `${input.sourceDocumentName} v${input.newVersion} updated policy content (demo placeholder)`,
          severity: 'high',
          affectedComponentIds: steps.slice(1, 6).map((s) => s.targetId),
        },
      ];
    }

    const findings: ImpactFinding[] = steps.map((step, idx) => ({
      id: `find-${Date.now()}-${idx}`,
      componentId: step.targetId,
      severity: step.severity,
      reason: step.reason,
      changedRequirement:
        changes[idx % Math.max(1, changes.length)]?.title ?? 'Source document update',
      dependencyPath: step.path,
      evidenceQuality: step.evidenceQuality,
      recommendedAction:
        step.wave === 0
          ? 'Verify source document diff accuracy and confirm release effective date.'
          : 'Review connected component against updated requirements and assign remediation owner.',
      relatedDocumentIds: [input.sourceDocumentId],
      reviewStatus: 'pending',
      wave: step.wave,
    }));

    const criticalCount = findings.filter((f) => f.severity === 'critical').length;
    const highCount = findings.filter((f) => f.severity === 'high').length;

    const analysis: Analysis = {
      id: analysisId,
      workspaceId: input.workspaceId,
      title: input.title,
      sourceDocumentId: input.sourceDocumentId,
      previousVersion: input.previousVersion,
      newVersion: input.newVersion,
      sourceComponentId: input.sourceComponentId,
      scope: input.scope,
      status: 'completed',
      createdAt: new Date().toISOString(),
      durationMs: Date.now() - startTime,
      isDemo: isDemoMode(),
      summary: `${isRealDiff ? 'Client-side diff + demo propagation' : 'Simulated demo analysis'} detected ${changes.length} change${changes.length === 1 ? '' : 's'} reaching ${findings.length} component${findings.length === 1 ? '' : 's'} (${criticalCount} critical, ${highCount} high).`,
      findings,
      changes,
      propagationSteps: steps,
      limitations: [
        isRealDiff
          ? 'Line comparison was executed locally in the browser; impact propagation uses rule-based registry links (no live AI model).'
          : `Binary format (${input.fileType.toUpperCase()}) cannot be extracted in the browser; findings represent labeled demonstration data.`,
        'Ready for future FastAPI extraction and semantic analysis endpoints.',
      ],
    };

    const report: Report = {
      id: `rep-${Date.now()}`,
      workspaceId: input.workspaceId,
      analysisId: analysis.id,
      title: `Impact Report — ${input.title}`,
      generatedAt: analysis.createdAt,
      executiveSummary: analysis.summary,
      reviewStatus: 'draft',
      isDemo: true,
      limitations: analysis.limitations,
    };

    return { analysis, report };
  },
};
