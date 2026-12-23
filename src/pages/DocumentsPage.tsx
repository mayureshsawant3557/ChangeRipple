import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  FileText,
  GitCompare,
  LayoutGrid,
  List,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { canClientDiff } from '../services/diffEngine';
import { formatBytes, formatDate, inferFileType } from '../utils/format';
import type { DocumentFileType } from '../types/domain';

export function DocumentsPage() {
  const navigate = useNavigate();
  const documents = useAppStore((s) => s.documents);
  const components = useAppStore((s) => s.components);
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const addDocument = useAppStore((s) => s.addDocument);
  const renameDocument = useAppStore((s) => s.renameDocument);
  const toggleArchiveDocument = useAppStore((s) => s.toggleArchiveDocument);
  const deleteDocument = useAppStore((s) => s.deleteDocument);
  const pushToast = useAppStore((s) => s.pushToast);

  const [view, setView] = useState<'list' | 'grid'>('list');
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | DocumentFileType>('all');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents.filter((d) => {
      if (d.archived !== showArchived) return false;
      if (typeFilter !== 'all' && d.fileType !== typeFilter) return false;
      if (
        q &&
        !d.name.toLowerCase().includes(q) &&
        !d.tags.some((t) => t.toLowerCase().includes(q)) &&
        !d.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [documents, query, typeFilter, showArchived]);

  const selectedDoc = documents.find((d) => d.id === selectedId) ?? null;

  const handleUpload = async (file: File) => {
    const fileType = inferFileType(file.name);
    if (!fileType) {
      pushToast({
        title: 'Unsupported file format',
        description: 'Supported: PDF, DOCX, TXT, JSON, MD, CSV.',
        tone: 'error',
      });
      return;
    }
    const content = canClientDiff(fileType) ? await file.text() : undefined;
    addDocument({
      id: `doc-${Date.now()}`,
      workspaceId: activeWorkspaceId,
      name: file.name,
      fileType,
      currentVersion: '1.0',
      sizeBytes: file.size,
      updatedAt: new Date().toISOString(),
      tags: ['uploaded', fileType],
      linkedComponentIds: [],
      archived: false,
      isDemo: false,
      description: content
        ? 'Locally uploaded text document (stored in browser demo state).'
        : 'Uploaded binary metadata placeholder (extraction requires backend).',
      versions: [
        {
          id: `ver-${Date.now()}`,
          version: '1.0',
          createdAt: new Date().toISOString(),
          author: 'Demo User',
          sizeBytes: file.size,
          summary: 'Initial upload',
          content,
        },
      ],
    });
    pushToast({ title: `Uploaded ${file.name}`, tone: 'success' });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Documents</h1>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            Versioned policy, schema, and specification files persisted locally for demonstration workflows.
          </p>
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt,.json,.md,.csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleUpload(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-[13px] font-medium hover:opacity-92"
          >
            <Upload className="w-4 h-4" />
            Upload Document
          </button>
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or tag..."
              className="h-8 w-48 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-2.5 text-[12px]"
            />
          </div>
          <select
            aria-label="Filter by file type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | DocumentFileType)}
            className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 text-[12px] uppercase font-mono"
          >
            <option value="all">ALL TYPES</option>
            <option value="md">MD</option>
            <option value="json">JSON</option>
            <option value="csv">CSV</option>
            <option value="txt">TXT</option>
            <option value="pdf">PDF</option>
            <option value="docx">DOCX</option>
          </select>
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className={`h-8 px-2.5 rounded-lg border text-[12px] font-medium ${
              showArchived
                ? 'border-amber-500/50 bg-amber-500/12 text-amber-600 dark:text-amber-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 text-[var(--text-secondary)]'
            }`}
          >
            {showArchived ? 'Showing Archived' : 'Active'}
          </button>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
          <button
            type="button"
            onClick={() => setView('list')}
            aria-label="List view"
            className={`h-7 w-8 flex items-center justify-center rounded ${
              view === 'list' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
            }`}
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setView('grid')}
            aria-label="Grid view"
            className={`h-7 w-8 flex items-center justify-center rounded ${
              view === 'grid' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Empty state */}
      {filteredDocs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-subtle)] py-16 text-center text-[13px] text-[var(--text-muted)]">
          No {showArchived ? 'archived' : 'active'} documents match your filters.
        </div>
      ) : view === 'list' ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[var(--bg-elevated)]/60 text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Document</th>
                  <th className="px-4 py-2.5 font-medium">Type</th>
                  <th className="px-4 py-2.5 font-medium">Version</th>
                  <th className="px-4 py-2.5 font-medium">Size</th>
                  <th className="px-4 py-2.5 font-medium">Updated</th>
                  <th className="px-4 py-2.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredDocs.map((doc) => (
                  <tr
                    key={doc.id}
                    onClick={() => setSelectedId(doc.id)}
                    className="hover:bg-[var(--bg-elevated)]/35 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-[var(--accent-flow)] shrink-0" />
                        {renamingId === doc.id ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              renameDocument(doc.id, renameValue);
                              setRenamingId(null);
                              pushToast({ title: 'Document renamed', tone: 'info' });
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              autoFocus
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              className="h-7 rounded border border-[var(--accent-primary)] bg-[var(--bg-elevated)] px-2 text-[12.5px] font-mono"
                            />
                            <button type="submit" className="text-[11px] text-[var(--accent-primary)]">
                              Save
                            </button>
                          </form>
                        ) : (
                          <div>
                            <div className="font-medium font-mono text-[12.5px]">{doc.name}</div>
                            <div className="flex flex-wrap gap-1 mt-0.5">
                              {doc.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="text-[10px] px-1.5 py-0 rounded bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11.5px] uppercase text-[var(--text-secondary)]">
                      {doc.fileType}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px]">
                      v{doc.currentVersion}
                      {doc.previousVersion && (
                        <span className="text-[var(--text-muted)]"> ({doc.versions.length} vers)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-[var(--text-secondary)]">
                      {formatBytes(doc.sizeBytes)}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-[var(--text-muted)]">
                      {formatDate(doc.updatedAt)}
                    </td>
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/compare/${doc.id}`)}
                          title="Compare versions"
                          className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--accent-flow)]"
                        >
                          <GitCompare className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(doc.id);
                            setRenameValue(doc.name);
                          }}
                          title="Rename"
                          className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            toggleArchiveDocument(doc.id);
                            pushToast({
                              title: doc.archived ? 'Document restored' : 'Document archived',
                              tone: 'info',
                            });
                          }}
                          title={doc.archived ? 'Restore' : 'Archive'}
                          className="p-1.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                        >
                          {doc.archived ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(doc.id)}
                          title="Delete"
                          className="p-1.5 rounded hover:bg-red-500/15 text-[var(--text-secondary)] hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredDocs.map((doc) => (
            <button
              key={doc.id}
              type="button"
              onClick={() => setSelectedId(doc.id)}
              className="text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 hover:border-[var(--border-strong)] transition-colors space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="w-9 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-center">
                  <FileText className="w-4 h-4 text-[var(--accent-flow)]" />
                </span>
                <span className="font-mono text-[10.5px] uppercase px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                  {doc.fileType} · v{doc.currentVersion}
                </span>
              </div>
              <div>
                <h2 className="text-[13.5px] font-semibold font-mono truncate">{doc.name}</h2>
                <p className="text-[12px] text-[var(--text-secondary)] mt-1 line-clamp-2">
                  {doc.description}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)]">
                <span>{formatBytes(doc.sizeBytes)}</span>
                <span>{doc.linkedComponentIds.length} linked nodes</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Document details slide-over drawer */}
      <AnimatePresence>
        {selectedDoc && (
          <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedId(null)}
              className="absolute inset-0 bg-black/50"
            />
            <motion.aside
              initial={{ x: 420 }}
              animate={{ x: 0 }}
              exit={{ x: 420 }}
              transition={{ duration: 0.2 }}
              className="relative w-full max-w-md h-full bg-[var(--bg-surface)] border-l border-[var(--border-strong)] overflow-y-auto p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-mono uppercase text-[var(--accent-flow)]">
                    {selectedDoc.fileType.toUpperCase()} · v{selectedDoc.currentVersion}
                  </span>
                  <h2 className="text-[16px] font-semibold font-mono break-all mt-0.5">
                    {selectedDoc.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
                {selectedDoc.description}
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/compare/${selectedDoc.id}`)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-[12.5px] font-medium"
                >
                  <GitCompare className="w-4 h-4" />
                  Compare Versions
                </button>
              </div>

              <div>
                <h3 className="text-[11.5px] font-mono uppercase text-[var(--text-muted)] mb-2">
                  Version History ({selectedDoc.versions.length})
                </h3>
                <div className="space-y-2">
                  {selectedDoc.versions.map((ver) => (
                    <div
                      key={ver.id}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3 text-[12px]"
                    >
                      <div className="flex items-center justify-between font-mono">
                        <span className="font-semibold text-[var(--text-primary)]">v{ver.version}</span>
                        <span className="text-[var(--text-muted)]">{formatDate(ver.createdAt)}</span>
                      </div>
                      <p className="text-[var(--text-secondary)] mt-1">{ver.summary}</p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-1">
                        {ver.author} · {formatBytes(ver.sizeBytes)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-[11.5px] font-mono uppercase text-[var(--text-muted)] mb-2">
                  Linked Components
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {selectedDoc.linkedComponentIds.map((cid) => (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => navigate('/impact')}
                      className="px-2 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11.5px] hover:border-[var(--accent-primary)]"
                    >
                      {components.find((c) => c.id === cid)?.name ?? cid}
                    </button>
                  ))}
                  {selectedDoc.linkedComponentIds.length === 0 && (
                    <span className="text-[12px] text-[var(--text-muted)]">None linked yet.</span>
                  )}
                </div>
              </div>

              {selectedDoc.versions[selectedDoc.versions.length - 1]?.content && (
                <div>
                  <h3 className="text-[11.5px] font-mono uppercase text-[var(--text-muted)] mb-2">
                    Content Preview (Latest)
                  </h3>
                  <pre className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3 font-mono text-[11px] leading-relaxed overflow-auto max-h-60 text-[var(--text-secondary)]">
                    {selectedDoc.versions[selectedDoc.versions.length - 1].content}
                  </pre>
                </div>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Delete confirmation */}
      <AnimatePresence>
        {confirmDeleteId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div onClick={() => setConfirmDeleteId(null)} className="absolute inset-0 bg-black/60" />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-sm rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-4"
            >
              <h3 className="text-[15px] font-semibold">Delete document?</h3>
              <p className="text-[13px] text-[var(--text-secondary)]">
                This removes the document from local demonstration state. You can restore all seed files in Settings.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="px-3.5 py-1.5 rounded-lg border border-[var(--border-subtle)] text-[13px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteDocument(confirmDeleteId);
                    if (selectedId === confirmDeleteId) setSelectedId(null);
                    setConfirmDeleteId(null);
                    pushToast({ title: 'Document deleted', tone: 'info' });
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-red-600 text-white text-[13px] font-medium hover:bg-red-500"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
