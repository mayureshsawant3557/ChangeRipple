import { useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Columns,
  Network,
  Rows,
  Search,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { canClientDiff, computeTextDiff } from '../services/diffEngine';
import { SEVERITY_META } from '../utils/format';
import type { ChangeType } from '../types/domain';

export function ComparePage() {
  const { docId } = useParams();
  const navigate = useNavigate();

  const documents = useAppStore((s) => s.documents);
  const analyses = useAppStore((s) => s.analyses);
  const components = useAppStore((s) => s.components);
  const setSelectedChangeId = useAppStore((s) => s.setSelectedChangeId);

  const selectedDoc = useMemo(
    () => documents.find((d) => d.id === docId) ?? documents[0],
    [documents, docId]
  );

  const [mode, setMode] = useState<'side-by-side' | 'inline'>('side-by-side');
  const [filterType, setFilterType] = useState<'all' | ChangeType>('all');
  const [query, setQuery] = useState('');
  const [activeChangeCursor, setActiveChangeCursor] = useState(0);

  const leftScrollRef = useRef<HTMLDivElement>(null);
  const rightScrollRef = useRef<HTMLDivElement>(null);
  const syncingRef = useRef(false);

  const isTextDiff = selectedDoc ? canClientDiff(selectedDoc.fileType) : false;
  const oldVer = selectedDoc?.versions[0];
  const newVer = selectedDoc?.versions[selectedDoc.versions.length - 1];

  const diffResult = useMemo(() => {
    if (!selectedDoc || !isTextDiff || !oldVer?.content || !newVer?.content) return null;
    return computeTextDiff(oldVer.content, newVer.content, selectedDoc.fileType);
  }, [selectedDoc, isTextDiff, oldVer, newVer]);

  const linkedAnalysis = useMemo(
    () => analyses.find((a) => a.sourceDocumentId === selectedDoc?.id) ?? analyses[0],
    [analyses, selectedDoc]
  );

  const filteredRows = useMemo(() => {
    if (!diffResult) return [];
    const q = query.trim().toLowerCase();
    return diffResult.rows.filter((r) => {
      const matchType = filterType === 'all' || r.type === filterType;
      const matchQuery =
        !q ||
        r.oldText.toLowerCase().includes(q) ||
        r.newText.toLowerCase().includes(q) ||
        r.section.toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [diffResult, filterType, query]);

  const changedIndices = useMemo(
    () => filteredRows.map((r, i) => (r.type !== 'unchanged' ? i : -1)).filter((i) => i >= 0),
    [filteredRows]
  );

  const handleSyncScroll = (source: 'left' | 'right') => {
    if (syncingRef.current || mode !== 'side-by-side') return;
    syncingRef.current = true;
    const from = source === 'left' ? leftScrollRef.current : rightScrollRef.current;
    const to = source === 'left' ? rightScrollRef.current : leftScrollRef.current;
    if (from && to) {
      to.scrollTop = from.scrollTop;
      to.scrollLeft = from.scrollLeft;
    }
    window.requestAnimationFrame(() => {
      syncingRef.current = false;
    });
  };

  const jumpChange = (delta: number) => {
    if (changedIndices.length === 0) return;
    const next = (activeChangeCursor + delta + changedIndices.length) % changedIndices.length;
    setActiveChangeCursor(next);
    const targetRow = filteredRows[changedIndices[next]];
    const el = document.getElementById(`row-${targetRow.id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const rowBg = (type: 'unchanged' | ChangeType, side: 'old' | 'new') => {
    if (type === 'unchanged') return '';
    if (type === 'added' && side === 'new') return 'bg-emerald-500/14 text-emerald-700 dark:text-emerald-200';
    if (type === 'removed' && side === 'old') return 'bg-red-500/14 text-red-700 dark:text-red-200';
    if (type === 'modified') return 'bg-amber-500/14 text-amber-800 dark:text-amber-200';
    return 'bg-[var(--bg-elevated)]/30 opacity-50';
  };

  const inspectChangeInGraph = (changeId: string) => {
    setSelectedChangeId(changeId);
    navigate(`/impact/${linkedAnalysis?.id ?? ''}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Document Comparison</h1>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            {isTextDiff
              ? `Real client-side ${selectedDoc.fileType.toUpperCase()} diff with synchronized scrolling.`
              : `Demo comparison view for binary ${selectedDoc?.fileType.toUpperCase()} document.`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Select document to compare"
            value={selectedDoc?.id ?? ''}
            onChange={(e) => navigate(`/compare/${e.target.value}`)}
            className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[12.5px] font-mono"
          >
            {documents.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
            <button
              type="button"
              onClick={() => setMode('side-by-side')}
              className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-md text-[12px] font-medium ${
                mode === 'side-by-side'
                  ? 'bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              Split
            </button>
            <button
              type="button"
              onClick={() => setMode('inline')}
              className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-md text-[12px] font-medium ${
                mode === 'inline'
                  ? 'bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <Rows className="w-3.5 h-3.5" />
              Unified
            </button>
          </div>
        </div>
      </div>

      {/* Summary & controls */}
      {diffResult && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-[12px] font-mono">
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              +{diffResult.summary.added} added
            </span>
            <span className="px-2 py-0.5 rounded bg-red-500/15 text-red-600 dark:text-red-400">
              −{diffResult.summary.removed} removed
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-400">
              ~{diffResult.summary.modified} modified
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search diff..."
                className="h-8 w-40 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-2 text-[12px]"
              />
            </div>

            <select
              aria-label="Filter change types"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as 'all' | ChangeType)}
              className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 text-[12px]"
            >
              <option value="all">All lines</option>
              <option value="added">Additions</option>
              <option value="removed">Removals</option>
              <option value="modified">Modifications</option>
            </select>

            <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
              <button
                type="button"
                onClick={() => jumpChange(-1)}
                aria-label="Previous change"
                className="h-8 w-8 flex items-center justify-center hover:text-[var(--accent-primary)]"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <span className="text-[11px] font-mono px-1.5 text-[var(--text-muted)]">
                {changedIndices.length === 0 ? '0/0' : `${activeChangeCursor + 1}/${changedIndices.length}`}
              </span>
              <button
                type="button"
                onClick={() => jumpChange(1)}
                aria-label="Next change"
                className="h-8 w-8 flex items-center justify-center hover:text-[var(--accent-primary)]"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Diff viewer */}
      {isTextDiff && diffResult ? (
        mode === 'side-by-side' ? (
          <div className="grid md:grid-cols-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
            <div className="border-b md:border-b-0 md:border-r border-[var(--border-subtle)] min-w-0">
              <div className="px-3.5 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 flex items-center justify-between text-[11.5px] font-mono">
                <span className="text-[var(--text-secondary)]">Previous · v{oldVer?.version}</span>
                <span className="text-[var(--text-muted)]">{oldVer?.author}</span>
              </div>
              <div
                ref={leftScrollRef}
                onScroll={() => handleSyncScroll('left')}
                className="max-h-[430px] overflow-auto font-mono text-[12px] leading-[22px]"
              >
                {filteredRows.map((row) => (
                  <div
                    key={`l-${row.id}`}
                    id={`row-${row.id}`}
                    className={`flex min-w-max ${rowBg(row.type, 'old')}`}
                  >
                    <span className="w-10 shrink-0 select-none text-right pr-2.5 text-[var(--text-muted)] border-r border-[var(--border-subtle)]">
                      {row.oldLineNo ?? ''}
                    </span>
                    <span className="px-3 whitespace-pre">{row.oldText || ' '}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="min-w-0">
              <div className="px-3.5 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 flex items-center justify-between text-[11.5px] font-mono">
                <span className="text-[var(--accent-flow)]">Updated · v{newVer?.version}</span>
                <span className="text-[var(--text-muted)]">{newVer?.author}</span>
              </div>
              <div
                ref={rightScrollRef}
                onScroll={() => handleSyncScroll('right')}
                className="max-h-[430px] overflow-auto font-mono text-[12px] leading-[22px]"
              >
                {filteredRows.map((row) => (
                  <div
                    key={`r-${row.id}`}
                    className={`flex min-w-max ${rowBg(row.type, 'new')}`}
                  >
                    <span className="w-10 shrink-0 select-none text-right pr-2.5 text-[var(--text-muted)] border-r border-[var(--border-subtle)]">
                      {row.newLineNo ?? ''}
                    </span>
                    <span className="px-3 whitespace-pre">{row.newText || ' '}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
            <div className="px-3.5 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[11.5px] font-mono text-[var(--text-secondary)]">
              Unified Comparison · v{oldVer?.version} → v{newVer?.version}
            </div>
            <div className="max-h-[460px] overflow-auto font-mono text-[12px] leading-[22px]">
              {filteredRows.map((row) => (
                <div key={`u-${row.id}`} id={`row-${row.id}`}>
                  {(row.type === 'removed' || row.type === 'modified') && (
                    <div className="flex min-w-max bg-red-500/14 text-red-700 dark:text-red-200">
                      <span className="w-10 shrink-0 text-right pr-2 text-[var(--text-muted)] border-r border-[var(--border-subtle)]">
                        {row.oldLineNo ?? ''}
                      </span>
                      <span className="w-6 shrink-0 text-center select-none">−</span>
                      <span className="pr-3 whitespace-pre">{row.oldText}</span>
                    </div>
                  )}
                  {(row.type === 'added' || row.type === 'modified') && (
                    <div className="flex min-w-max bg-emerald-500/14 text-emerald-700 dark:text-emerald-200">
                      <span className="w-10 shrink-0 text-right pr-2 text-[var(--text-muted)] border-r border-[var(--border-subtle)]">
                        {row.newLineNo ?? ''}
                      </span>
                      <span className="w-6 shrink-0 text-center select-none">+</span>
                      <span className="pr-3 whitespace-pre">{row.newText}</span>
                    </div>
                  )}
                  {row.type === 'unchanged' && (
                    <div className="flex min-w-max">
                      <span className="w-10 shrink-0 text-right pr-2 text-[var(--text-muted)] border-r border-[var(--border-subtle)]">
                        {row.newLineNo ?? ''}
                      </span>
                      <span className="w-6 shrink-0 text-center text-[var(--text-muted)]"> </span>
                      <span className="pr-3 whitespace-pre">{row.newText}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      ) : (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-5 text-[13px] text-amber-800 dark:text-amber-200">
          <p className="font-semibold">
            Client-side text extraction is unavailable for {selectedDoc?.fileType.toUpperCase()} files.
          </p>
          <p className="mt-1 text-[12.5px] opacity-90">
            ChangeRipple does not fabricate extracted binary content. Connect a backend FastAPI parser for full PDF/DOCX diffing, or switch to a Markdown, JSON, TXT, or CSV document above.
          </p>
        </div>
      )}

      {/* Affected component cross-linking */}
      {linkedAnalysis && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[14px] font-semibold">Identified Changes & Affected Components</h2>
              <p className="text-[12px] text-[var(--text-muted)]">
                Select any change to highlight its connected components in Impact Explorer.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/impact/${linkedAnalysis.id}`)}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--accent-primary)] hover:underline"
            >
              <Network className="w-3.5 h-3.5" />
              Open full graph
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-2.5">
            {linkedAnalysis.changes.map((chg) => (
              <button
                key={chg.id}
                type="button"
                onClick={() => inspectChangeInGraph(chg.id)}
                className="text-left rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-3 hover:border-[var(--accent-primary)] transition-colors group"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-[var(--text-muted)]">
                    {chg.section} · L{chg.lineNumber}
                  </span>
                  <span className={SEVERITY_META[chg.severity].badgeClass + ' px-1.5 py-0.5 rounded text-[10px]'}>
                    {SEVERITY_META[chg.severity].label}
                  </span>
                </div>
                <p className="text-[12.5px] font-medium text-[var(--text-primary)] mt-1">
                  {chg.title}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {chg.affectedComponentIds.slice(0, 3).map((cid) => (
                      <span
                        key={cid}
                        className="text-[10.5px] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                      >
                        {components.find((c) => c.id === cid)?.name.split(' ').slice(0, 2).join(' ') ?? cid}
                      </span>
                    ))}
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] shrink-0" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
