import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Play,
  RefreshCw,
  Trash2,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { canClientDiff } from '../services/diffEngine';
import { ANALYSIS_STAGES, changeRippleService } from '../services/mockService';
import { formatBytes, inferFileType } from '../utils/format';
import type { Analysis, DocumentFileType } from '../types/domain';

interface UploadedSlot {
  name: string;
  fileType: DocumentFileType;
  sizeBytes: number;
  version: string;
  content?: string;
  sourceDocId?: string;
  isDemoSample: boolean;
}

const MAX_FILE_BYTES = 20 * 1024 * 1024;

export function ChangeAnalysisPage() {
  const navigate = useNavigate();
  const workspaces = useAppStore((s) => s.workspaces);
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const documents = useAppStore((s) => s.documents);
  const components = useAppStore((s) => s.components);
  const dependencies = useAppStore((s) => s.dependencies);
  const recordAnalysis = useAppStore((s) => s.recordAnalysis);
  const addDocument = useAppStore((s) => s.addDocument);
  const pushToast = useAppStore((s) => s.pushToast);

  const [workspaceId, setWorkspaceId] = useState(activeWorkspaceId);
  const [title, setTitle] = useState('Registration Policy v2.4 → v3.0 Re-Analysis');
  const [oldSlot, setOldSlot] = useState<UploadedSlot | null>(null);
  const [newSlot, setNewSlot] = useState<UploadedSlot | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragTarget, setDragTarget] = useState<'old' | 'new' | null>(null);

  const [scope, setScope] = useState<Analysis['scope']>('full');
  const [sourceComponentId, setSourceComponentId] = useState(components[0]?.id ?? '');
  const [selectedIds, setSelectedIds] = useState<string[]>(components.map((c) => c.id));
  const [includeAiSummary, setIncludeAiSummary] = useState(true);
  const [generateActions, setGenerateActions] = useState(true);

  // Processing state
  const [running, setRunning] = useState(false);
  const [activeStage, setActiveStage] = useState<number>(-1);
  const [logs, setLogs] = useState<Array<{ time: string; message: string; stage: number }>>([]);
  const [runError, setRunError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const oldInputRef = useRef<HTMLInputElement>(null);
  const newInputRef = useRef<HTMLInputElement>(null);

  const readFileIntoSlot = async (file: File, side: 'old' | 'new') => {
    setUploadError(null);
    const fileType = inferFileType(file.name);
    if (!fileType) {
      setUploadError(
        `Unsupported format "${file.name}". Please upload PDF, DOCX, TXT, JSON, Markdown (.md), or CSV.`
      );
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setUploadError(`File "${file.name}" exceeds the 20 MB frontend validation limit.`);
      return;
    }

    let content: string | undefined;
    if (canClientDiff(fileType)) {
      content = await file.text();
    }

    const slot: UploadedSlot = {
      name: file.name,
      fileType,
      sizeBytes: file.size,
      version: side === 'old' ? '1.0' : '2.0',
      content,
      isDemoSample: false,
    };

    if (side === 'old') setOldSlot(slot);
    else setNewSlot(slot);
    if (side === 'new' && !title.trim()) {
      setTitle(`Impact Check — ${file.name}`);
    }
  };

  const loadDemoPair = (docId: string) => {
    const doc = documents.find((d) => d.id === docId);
    if (!doc) return;
    setUploadError(null);
    const prev = doc.versions[0];
    const curr = doc.versions[doc.versions.length - 1];
    setOldSlot({
      name: doc.name,
      fileType: doc.fileType,
      sizeBytes: prev.sizeBytes,
      version: prev.version,
      content: prev.content,
      sourceDocId: doc.id,
      isDemoSample: true,
    });
    setNewSlot({
      name: doc.name,
      fileType: doc.fileType,
      sizeBytes: curr.sizeBytes,
      version: curr.version,
      content: curr.content,
      sourceDocId: doc.id,
      isDemoSample: true,
    });
    setTitle(`${doc.name} v${prev.version} → v${curr.version} Impact Analysis`);
    if (doc.linkedComponentIds[0]) setSourceComponentId(doc.linkedComponentIds[0]);
  };

  const toggleComponent = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleStartAnalysis = async () => {
    if (!oldSlot || !newSlot) {
      setUploadError('Select both a previous and updated document version to start analysis.');
      return;
    }
    setUploadError(null);
    setRunError(null);
    setLogs([]);
    setActiveStage(0);
    setRunning(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let sourceDocumentId = newSlot.sourceDocId ?? oldSlot.sourceDocId;
      if (!sourceDocumentId) {
        sourceDocumentId = `doc-upload-${Date.now()}`;
        addDocument({
          id: sourceDocumentId,
          workspaceId,
          name: newSlot.name,
          fileType: newSlot.fileType,
          currentVersion: newSlot.version,
          previousVersion: oldSlot.version,
          sizeBytes: newSlot.sizeBytes,
          updatedAt: new Date().toISOString(),
          tags: ['uploaded', newSlot.fileType],
          linkedComponentIds: [sourceComponentId],
          archived: false,
          isDemo: false,
          description: 'Uploaded during local Change Analysis session.',
          versions: [
            {
              id: `ver-old-${Date.now()}`,
              version: oldSlot.version,
              createdAt: new Date().toISOString(),
              author: 'Demo User',
              sizeBytes: oldSlot.sizeBytes,
              summary: 'Baseline uploaded file.',
              content: oldSlot.content,
            },
            {
              id: `ver-new-${Date.now()}`,
              version: newSlot.version,
              createdAt: new Date().toISOString(),
              author: 'Demo User',
              sizeBytes: newSlot.sizeBytes,
              summary: 'Updated uploaded file.',
              content: newSlot.content,
            },
          ],
        });
      }

      const result = await changeRippleService.runDemoAnalysis(
        {
          workspaceId,
          title: title.trim() || `${newSlot.name} v${oldSlot.version} → v${newSlot.version}`,
          sourceDocumentId,
          sourceDocumentName: newSlot.name,
          fileType: newSlot.fileType,
          previousVersion: oldSlot.version,
          newVersion: newSlot.version,
          previousContent: oldSlot.content,
          newContent: newSlot.content,
          sourceComponentId: sourceComponentId || components[0].id,
          scope,
          selectedComponentIds: selectedIds,
          includeAiSummary,
          generateActionItems: generateActions,
          components,
          dependencies,
        },
        (update) => {
          setActiveStage(update.stageIndex);
          setLogs((prev) => [
            ...prev,
            {
              time: new Date().toLocaleTimeString(),
              message: update.message,
              stage: update.stageIndex,
            },
          ]);
        },
        controller.signal
      );

      recordAnalysis(result.analysis, result.report, generateActions);
      pushToast({
        title: 'Demo analysis completed',
        description: `${result.analysis.findings.length} connected components evaluated.`,
        tone: 'success',
      });
      navigate(`/impact/${result.analysis.id}`);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setRunError('Analysis cancelled by user.');
      } else {
        setRunError(err instanceof Error ? err.message : 'Unexpected analysis error.');
      }
      setRunning(false);
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const renderDropZone = (side: 'old' | 'new', slot: UploadedSlot | null) => {
    const isOld = side === 'old';
    const label = isOld ? 'Previous Version (Baseline)' : 'Updated Version (New)';
    const inputRef = isOld ? oldInputRef : newInputRef;

    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragTarget(side);
        }}
        onDragLeave={() => setDragTarget(null)}
        onDrop={(e) => {
          e.preventDefault();
          setDragTarget(null);
          const file = e.dataTransfer.files?.[0];
          if (file) void readFileIntoSlot(file, side);
        }}
        className={`rounded-xl border-2 border-dashed p-5 transition-colors ${
          dragTarget === side
            ? 'border-[var(--accent-flow)] bg-[var(--accent-flow-soft)]'
            : slot
              ? 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 hover:border-[var(--border-strong)]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.txt,.json,.md,.csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void readFileIntoSlot(file, side);
            e.target.value = '';
          }}
        />
        <div className="flex items-center justify-between mb-3">
          <span className="text-[12px] font-semibold text-[var(--text-primary)]">{label}</span>
          <span className="text-[10.5px] font-mono text-[var(--text-muted)]">
            PDF · DOCX · TXT · JSON · MD · CSV
          </span>
        </div>

        {slot ? (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-5 h-5 text-[var(--accent-flow)] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[13px] font-medium font-mono truncate">{slot.name}</p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    {slot.fileType.toUpperCase()} · {formatBytes(slot.sizeBytes)} · v{slot.version}
                    {slot.isDemoSample ? ' · Demo' : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  title="Replace file"
                  aria-label={`Replace ${side} file`}
                  className="p-1.5 rounded hover:bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => (isOld ? setOldSlot(null) : setNewSlot(null))}
                  title="Remove file"
                  aria-label={`Remove ${side} file`}
                  className="p-1.5 rounded hover:bg-red-500/15 text-[var(--text-secondary)] hover:text-red-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            {!canClientDiff(slot.fileType) && (
              <p className="text-[11.5px] text-amber-600 dark:text-amber-400">
                Binary {slot.fileType.toUpperCase()} extraction requires the backend service. This run will use clearly labeled demonstration analysis.
              </p>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-full py-7 flex flex-col items-center justify-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <UploadCloud className="w-7 h-7 text-[var(--accent-primary)]" />
            <span className="text-[13px] font-medium">Drop file here or click to browse</span>
            <span className="text-[11.5px] text-[var(--text-muted)]">
              Real client-side diff for TXT, MD, JSON, CSV
            </span>
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Change Analysis</h1>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            Compare two versions and propagate impact through registered components. Processing is simulated locally in Demo Mode.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--accent-flow)]/40 bg-[var(--accent-flow-soft)] text-[11px] font-mono text-[var(--accent-flow)] self-start sm:self-auto">
          DEMO ANALYSIS ENGINE
        </span>
      </div>

      {/* Quick demo selector */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <p className="text-[11.5px] font-mono uppercase tracking-wider text-[var(--text-muted)] mb-2.5">
          Quick Start — Select Demonstration Document Pair
        </p>
        <div className="flex flex-wrap gap-2">
          {documents.filter((d) => !d.archived).map((doc) => (
            <button
              key={doc.id}
              type="button"
              disabled={running}
              onClick={() => loadDemoPair(doc.id)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[12px] font-mono hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5 text-[var(--accent-flow)]" />
              {doc.name}
              <span className="text-[var(--text-muted)]">
                v{doc.versions[0]?.version}→v{doc.currentVersion}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Upload zones */}
      <div className="grid md:grid-cols-2 gap-4">
        {renderDropZone('old', oldSlot)}
        {renderDropZone('new', newSlot)}
      </div>

      {uploadError && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-[12.5px] text-red-600 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Analysis options */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <h2 className="text-[14.5px] font-semibold">Analysis Options</h2>

        <div className="grid md:grid-cols-2 gap-4 text-[13px]">
          <label className="block md:col-span-2">
            <span className="text-[12px] text-[var(--text-secondary)]">Analysis Title</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-[13px] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </label>

          <label className="block">
            <span className="text-[12px] text-[var(--text-secondary)]">Workspace</span>
            <select
              value={workspaceId}
              onChange={(e) => setWorkspaceId(e.target.value)}
              className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[13px]"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[12px] text-[var(--text-secondary)]">Starting Source Node</span>
            <select
              value={sourceComponentId}
              onChange={(e) => setSourceComponentId(e.target.value)}
              className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[13px]"
            >
              {components.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <div>
            <span className="text-[12px] text-[var(--text-secondary)]">Analysis Scope</span>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {(['full', 'technical', 'operational', 'custom'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setScope(sc)}
                  className={`px-3 py-1.5 rounded-lg border text-[12px] capitalize font-medium transition-colors ${
                    scope === sc
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 text-[var(--text-secondary)]'
                  }`}
                >
                  {sc}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-end gap-2">
            <label className="inline-flex items-center gap-2 text-[12.5px] text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={generateActions}
                onChange={(e) => setGenerateActions(e.target.checked)}
                className="accent-[var(--accent-primary)]"
              />
              Auto-generate reviewable action items for critical/high hits
            </label>
            <label className="inline-flex items-center gap-2 text-[12.5px] text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={includeAiSummary}
                onChange={(e) => setIncludeAiSummary(e.target.checked)}
                className="accent-[var(--accent-primary)]"
              />
              Include rule-based summary (labeled demo, no real AI call)
            </label>
          </div>
        </div>

        {/* Component scope checklist */}
        <div className="pt-3 border-t border-[var(--border-subtle)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12px] text-[var(--text-secondary)]">
              Registered Components ({selectedIds.length}/{components.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setSelectedIds(
                  selectedIds.length === components.length ? [] : components.map((c) => c.id)
                )
              }
              className="text-[11.5px] text-[var(--accent-primary)] hover:underline"
            >
              {selectedIds.length === components.length ? 'Deselect all' : 'Select all'}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {components.map((c) => {
              const checked = selectedIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleComponent(c.id)}
                  className={`px-2.5 py-1 rounded-md border text-[11.5px] transition-colors ${
                    checked
                      ? 'border-[var(--accent-flow)]/50 bg-[var(--accent-flow-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[var(--text-muted)]'
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-2.5">
          {running && (
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-500/40 text-red-500 text-[13px] font-medium hover:bg-red-500/10"
            >
              <XCircle className="w-4 h-4" />
              Cancel
            </button>
          )}
          <button
            type="button"
            disabled={running}
            onClick={handleStartAnalysis}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent-primary)] text-white text-[13px] font-medium hover:opacity-92 disabled:opacity-60"
          >
            {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
            {running ? 'Running Demo Analysis...' : 'Start Analysis'}
          </button>
        </div>
      </div>

      {/* Real-time processing timeline */}
      {(running || logs.length > 0 || runError) && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[14.5px] font-semibold">Simulated Analysis Pipeline</h2>
            <span className="text-[11px] font-mono text-[var(--accent-flow)]">
              STAGE {Math.min(activeStage + 1, ANALYSIS_STAGES.length)} / {ANALYSIS_STAGES.length}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {ANALYSIS_STAGES.map((label, idx) => {
              const done = activeStage > idx || (!running && !runError && activeStage >= idx);
              const active = running && activeStage === idx;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-[12.5px] ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/10 text-[var(--text-primary)]'
                      : done
                        ? 'border-emerald-500/40 bg-emerald-500/8 text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[var(--text-muted)]'
                  }`}
                >
                  {active ? (
                    <Loader2 className="w-4 h-4 text-cyan-400 animate-spin shrink-0" />
                  ) : done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-[var(--border-strong)] shrink-0" />
                  )}
                  <span className="truncate font-medium">{label}</span>
                </div>
              );
            })}
          </div>

          {runError && (
            <div className="flex items-center gap-2 text-[12.5px] text-amber-500">
              <AlertCircle className="w-4 h-4" />
              {runError}
            </div>
          )}

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3 font-mono text-[11.5px] max-h-40 overflow-y-auto space-y-1">
            {logs.map((log, i) => (
              <div key={i} className="text-[var(--text-secondary)]">
                <span className="text-[var(--text-muted)] mr-2">[{log.time}]</span>
                <span className="text-[var(--accent-flow)] mr-2">0{log.stage + 1}</span>
                {log.message}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
