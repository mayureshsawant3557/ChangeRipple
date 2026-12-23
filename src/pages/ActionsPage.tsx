import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Kanban,
  Network,
  Plus,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { ACTION_STATUS_META, SEVERITY_META } from '../utils/format';
import type { ActionItem, ActionStatus } from '../types/domain';

const COLUMNS: ActionStatus[] = ['open', 'in_progress', 'under_review', 'resolved'];
const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };

export function ActionsPage() {
  const navigate = useNavigate();
  const actionItems = useAppStore((s) => s.actionItems);
  const components = useAppStore((s) => s.components);
  const analyses = useAppStore((s) => s.analyses);
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const addActionItem = useAppStore((s) => s.addActionItem);
  const updateActionItem = useAppStore((s) => s.updateActionItem);
  const moveActionItemStatus = useAppStore((s) => s.moveActionItemStatus);
  const deleteActionItem = useAppStore((s) => s.deleteActionItem);
  const setHighlightedNodeId = useAppStore((s) => s.setHighlightedNodeId);
  const pushToast = useAppStore((s) => s.pushToast);

  const [view, setView] = useState<'kanban' | 'table'>('kanban');
  const [query, setQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | ActionItem['severity']>('all');
  const [sortBy, setSortBy] = useState<'severity' | 'dueDate'>('severity');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formComp, setFormComp] = useState(components[0]?.id ?? '');
  const [formSeverity, setFormSeverity] = useState<ActionItem['severity']>('high');
  const [formOwner, setFormOwner] = useState('');
  const [formDue, setFormDue] = useState('2027-01-14');
  const [formEvidence, setFormEvidence] = useState('');

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = actionItems.filter((item) => {
      if (severityFilter !== 'all' && item.severity !== severityFilter) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.owner.toLowerCase().includes(q) &&
        !item.evidence.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) =>
      sortBy === 'severity'
        ? SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
        : a.dueDate.localeCompare(b.dueDate)
    );
  }, [actionItems, query, severityFilter, sortBy]);

  const resolvedCount = actionItems.filter((a) => a.status === 'resolved').length;
  const completionPct = actionItems.length
    ? Math.round((resolvedCount / actionItems.length) * 100)
    : 0;
  const selectedItem = actionItems.find((a) => a.id === selectedId) ?? null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    addActionItem({
      workspaceId: activeWorkspaceId,
      title: formTitle.trim(),
      description: formDesc.trim(),
      componentId: formComp || components[0]?.id || '',
      analysisId: analyses[0]?.id ?? '',
      severity: formSeverity,
      owner: formOwner.trim() || 'Unassigned',
      dueDate: formDue,
      evidence: formEvidence.trim() || 'Manual action item',
      status: 'open',
    });
    setCreateOpen(false);
    setFormTitle('');
    setFormDesc('');
    setFormEvidence('');
    pushToast({
      title: 'Action item created',
      description: 'Dashboard counts updated automatically.',
      tone: 'success',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Action Items</h1>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            Track remediation tasks across teams. Drag cards between columns to update dashboard metrics live.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-[13px] font-medium hover:opacity-92 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          New Action
        </button>
      </div>

      {/* Toolbar & progress */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title or owner..."
              className="h-8 w-44 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-2 text-[12px]"
            />
          </div>
          <select
            aria-label="Filter by severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as 'all' | ActionItem['severity'])}
            className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 text-[12px]"
          >
            <option value="all">All severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select
            aria-label="Sort action items"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'severity' | 'dueDate')}
            className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 text-[12px]"
          >
            <option value="severity">Sort: Severity</option>
            <option value="dueDate">Sort: Due date</option>
          </select>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 text-[12px]">
            <div className="w-24 h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <span className="font-mono text-[11px] text-[var(--text-secondary)]">
              {resolvedCount}/{actionItems.length} ({completionPct}%)
            </span>
          </div>

          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
            <button
              type="button"
              onClick={() => setView('kanban')}
              className={`inline-flex items-center gap-1 px-2.5 h-7 rounded text-[12px] font-medium ${
                view === 'kanban' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              Board
            </button>
            <button
              type="button"
              onClick={() => setView('table')}
              className={`inline-flex items-center gap-1 px-2.5 h-7 rounded text-[12px] font-medium ${
                view === 'table' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              Table
            </button>
          </div>
        </div>
      </div>

      {/* Kanban view */}
      {view === 'kanban' ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {COLUMNS.map((status) => {
            const colItems = filteredItems.filter((i) => i.status === status);
            const meta = ACTION_STATUS_META[status];
            return (
              <div
                key={status}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedId) {
                    moveActionItemStatus(draggedId, status);
                    pushToast({ title: `Moved to ${meta.label}`, tone: 'info' });
                    setDraggedId(null);
                  }
                }}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-2.5 min-h-[360px] flex flex-col gap-2"
              >
                <div className="flex items-center justify-between px-1.5 py-1">
                  <div className="flex items-center gap-2 text-[12.5px] font-semibold">
                    <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                    {meta.label}
                  </div>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {colItems.length}
                  </span>
                </div>

                {colItems.map((item) => {
                  const comp = components.find((c) => c.id === item.componentId);
                  return (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={() => setDraggedId(item.id)}
                      onDragEnd={() => setDraggedId(null)}
                      onClick={() => setSelectedId(item.id)}
                      className={`rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 cursor-pointer hover:border-[var(--border-strong)] transition-all space-y-2 ${
                        draggedId === item.id ? 'opacity-50' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${SEVERITY_META[item.severity].badgeClass}`}>
                          {SEVERITY_META[item.severity].label}
                        </span>
                        <span className="text-[10.5px] font-mono text-[var(--text-muted)]">
                          {item.dueDate}
                        </span>
                      </div>
                      <p className="text-[12.5px] font-medium leading-snug text-[var(--text-primary)]">
                        {item.title}
                      </p>
                      <div className="flex items-center justify-between pt-1.5 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)]">
                        <span className="truncate max-w-[140px]">{comp?.name ?? 'System'}</span>
                        <span className="shrink-0">{item.owner.split(' ')[0]}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[var(--bg-elevated)]/60 text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Action Item</th>
                  <th className="px-4 py-2.5 font-medium">Severity</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Component</th>
                  <th className="px-4 py-2.5 font-medium">Owner</th>
                  <th className="px-4 py-2.5 font-medium">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className="hover:bg-[var(--bg-elevated)]/35 cursor-pointer"
                  >
                    <td className="px-4 py-3 font-medium">{item.title}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${SEVERITY_META[item.severity].badgeClass}`}>
                        {SEVERITY_META[item.severity].label}
                      </span>
                    </td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <select
                        aria-label={`Status for ${item.title}`}
                        value={item.status}
                        onChange={(e) => moveActionItemStatus(item.id, e.target.value as ActionStatus)}
                        className="h-7 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 text-[12px]"
                      >
                        {COLUMNS.map((st) => (
                          <option key={st} value={st}>
                            {ACTION_STATUS_META[st].label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-[var(--text-secondary)]">
                      {components.find((c) => c.id === item.componentId)?.name ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-[12px]">{item.owner}</td>
                    <td className="px-4 py-3 font-mono text-[12px] text-[var(--text-muted)]">
                      {item.dueDate}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Details slide-over */}
      <AnimatePresence>
        {selectedItem && (
          <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedId(null)}
              className="absolute inset-0 bg-black/50"
            />
            <motion.aside
              initial={{ x: 400 }}
              animate={{ x: 0 }}
              exit={{ x: 400 }}
              transition={{ duration: 0.2 }}
              className="relative w-full max-w-md h-full bg-[var(--bg-surface)] border-l border-[var(--border-strong)] p-5 overflow-y-auto space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-2">
                <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${SEVERITY_META[selectedItem.severity].badgeClass}`}>
                  {SEVERITY_META[selectedItem.severity].label}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <h2 className="text-[17px] font-semibold leading-snug">{selectedItem.title}</h2>
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                {selectedItem.description}
              </p>

              <div className="space-y-3 text-[12.5px]">
                <label className="block">
                  <span className="text-[var(--text-muted)] text-[11px] font-mono uppercase">Status</span>
                  <select
                    value={selectedItem.status}
                    onChange={(e) => moveActionItemStatus(selectedItem.id, e.target.value as ActionStatus)}
                    className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5"
                  >
                    {COLUMNS.map((st) => (
                      <option key={st} value={st}>
                        {ACTION_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[var(--text-muted)] text-[11px] font-mono uppercase">Owner</span>
                  <input
                    value={selectedItem.owner}
                    onChange={(e) => updateActionItem(selectedItem.id, { owner: e.target.value })}
                    className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3"
                  />
                </label>

                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3">
                  <span className="text-[10.5px] font-mono uppercase text-[var(--text-muted)]">Evidence</span>
                  <p className="mt-1 text-[var(--text-primary)]">{selectedItem.evidence}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setHighlightedNodeId(selectedItem.componentId);
                    navigate(`/impact/${selectedItem.analysisId}`);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:border-[var(--accent-flow)] text-[13px] font-medium"
                >
                  <Network className="w-4 h-4 text-[var(--accent-flow)]" />
                  Locate Node in Impact Explorer
                </button>

                <button
                  type="button"
                  onClick={() => {
                    deleteActionItem(selectedItem.id);
                    setSelectedId(null);
                    pushToast({ title: 'Action item deleted', tone: 'info' });
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg text-red-500 hover:bg-red-500/10 text-[12.5px]"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Action Item
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Create Action Modal */}
      <AnimatePresence>
        {createOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div onClick={() => setCreateOpen(false)} className="absolute inset-0 bg-black/60" />
            <motion.form
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onSubmit={handleCreate}
              className="relative w-full max-w-md rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-3.5 text-[12.5px]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold">New Action Item</h3>
                <button type="button" onClick={() => setCreateOpen(false)} className="text-[var(--text-muted)]">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <label className="block">
                <span className="text-[var(--text-secondary)]">Title</span>
                <input
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3"
                />
              </label>
              <label className="block">
                <span className="text-[var(--text-secondary)]">Description</span>
                <textarea
                  rows={2}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[var(--text-secondary)]">Component</span>
                  <select
                    value={formComp}
                    onChange={(e) => setFormComp(e.target.value)}
                    className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2"
                  >
                    {components.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-[var(--text-secondary)]">Severity</span>
                  <select
                    value={formSeverity}
                    onChange={(e) => setFormSeverity(e.target.value as ActionItem['severity'])}
                    className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2"
                  >
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-[var(--text-secondary)]">Owner</span>
                  <input
                    value={formOwner}
                    onChange={(e) => setFormOwner(e.target.value)}
                    placeholder="e.g. Maya Lin"
                    className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3"
                  />
                </label>
                <label className="block">
                  <span className="text-[var(--text-secondary)]">Due Date</span>
                  <input
                    type="date"
                    value={formDue}
                    onChange={(e) => setFormDue(e.target.value)}
                    className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5"
                  />
                </label>
              </div>
              <label className="block">
                <span className="text-[var(--text-secondary)]">Evidence Reference</span>
                <input
                  value={formEvidence}
                  onChange={(e) => setFormEvidence(e.target.value)}
                  placeholder="Section 2.4 / Policy v3.0"
                  className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-3.5 py-2 rounded-lg border border-[var(--border-subtle)]">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[var(--accent-primary)] text-white font-medium">
                  Create
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
