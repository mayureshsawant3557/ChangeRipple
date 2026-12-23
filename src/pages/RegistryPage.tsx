import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Link2, Network, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppStore } from '../store/useAppStore';
import { ComponentIcon } from '../components/ComponentIcon';
import { COMPONENT_TYPE_META } from '../utils/format';
import type { ComponentNode, ComponentType, Dependency } from '../types/domain';

const REL_TYPES: Dependency['relationshipType'][] = [
  'governs',
  'implements',
  'validates',
  'persists',
  'informs',
  'depends_on',
  'triggers',
];

export function RegistryPage() {
  const navigate = useNavigate();
  const components = useAppStore((s) => s.components);
  const dependencies = useAppStore((s) => s.dependencies);
  const documents = useAppStore((s) => s.documents);
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const addComponent = useAppStore((s) => s.addComponent);
  const updateComponent = useAppStore((s) => s.updateComponent);
  const deleteComponent = useAppStore((s) => s.deleteComponent);
  const addDependency = useAppStore((s) => s.addDependency);
  const removeDependency = useAppStore((s) => s.removeDependency);
  const setHighlightedNodeId = useAppStore((s) => s.setHighlightedNodeId);
  const pushToast = useAppStore((s) => s.pushToast);

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ComponentType>('all');
  const [selectedId, setSelectedId] = useState<string>(components[0]?.id ?? '');

  // Component modal state
  const [compModalOpen, setCompModalOpen] = useState(false);
  const [editingComp, setEditingComp] = useState<ComponentNode | null>(null);
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState<ComponentType>('backend_service');
  const [formOwner, setFormOwner] = useState('');
  const [formTeam, setFormTeam] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formDocs, setFormDocs] = useState<string[]>([]);

  // Dependency form state
  const [depSource, setDepSource] = useState(components[0]?.id ?? '');
  const [depTarget, setDepTarget] = useState(components[1]?.id ?? '');
  const [depLabel, setDepLabel] = useState('depends on');
  const [depType, setDepType] = useState<Dependency['relationshipType']>('depends_on');
  const [depDesc, setDepDesc] = useState('');

  const filteredComponents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return components.filter((c) => {
      if (typeFilter !== 'all' && c.type !== typeFilter) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.owner.toLowerCase().includes(q) &&
        !c.team.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [components, query, typeFilter]);

  const selectedComp = components.find((c) => c.id === selectedId) ?? components[0] ?? null;
  const incomingDeps = dependencies.filter((d) => d.targetId === selectedComp?.id);
  const outgoingDeps = dependencies.filter((d) => d.sourceId === selectedComp?.id);

  const openAddModal = () => {
    setEditingComp(null);
    setFormName('');
    setFormType('backend_service');
    setFormOwner('');
    setFormTeam('');
    setFormDesc('');
    setFormDocs([]);
    setCompModalOpen(true);
  };

  const openEditModal = (comp: ComponentNode) => {
    setEditingComp(comp);
    setFormName(comp.name);
    setFormType(comp.type);
    setFormOwner(comp.owner);
    setFormTeam(comp.team);
    setFormDesc(comp.description);
    setFormDocs(comp.documentRefs);
    setCompModalOpen(true);
  };

  const saveComponent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    if (editingComp) {
      updateComponent(editingComp.id, {
        name: formName.trim(),
        type: formType,
        owner: formOwner.trim() || 'Unassigned',
        team: formTeam.trim() || 'Engineering',
        description: formDesc.trim(),
        documentRefs: formDocs,
      });
      pushToast({ title: `Updated ${formName.trim()}`, tone: 'success' });
    } else {
      const newId = addComponent({
        workspaceId: activeWorkspaceId,
        name: formName.trim(),
        type: formType,
        owner: formOwner.trim() || 'Unassigned',
        team: formTeam.trim() || 'Engineering',
        description: formDesc.trim() || 'Registered component added via Component Registry.',
        documentRefs: formDocs,
        defaultStatus: 'Registered',
        position: { x: 960 + Math.round(Math.random() * 240), y: 520 },
      });
      setSelectedId(newId);
      setDepTarget(newId);
      pushToast({
        title: `Added ${formName.trim()}`,
        description: 'Now available in Impact Explorer graph.',
        tone: 'success',
      });
    }
    setCompModalOpen(false);
  };

  const handleAddDep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!depSource || !depTarget || depSource === depTarget) {
      pushToast({ title: 'Choose two distinct components', tone: 'warning' });
      return;
    }
    addDependency({
      workspaceId: activeWorkspaceId,
      sourceId: depSource,
      targetId: depTarget,
      label: depLabel.trim() || 'depends on',
      description: depDesc.trim() || 'Registered relationship connecting two workspace components.',
      relationshipType: depType,
    });
    setDepDesc('');
    pushToast({
      title: 'Dependency added',
      description: 'Impact Explorer graph updated immediately.',
      tone: 'success',
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Component Registry</h1>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            Define systems, policies, owners, and dependencies. Edits immediately update the Impact Explorer graph.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/impact')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[13px] font-medium hover:bg-[var(--bg-elevated)]"
          >
            <Network className="w-4 h-4 text-[var(--accent-flow)]" />
            View Graph
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-[13px] font-medium hover:opacity-92"
          >
            <Plus className="w-4 h-4" />
            Add Component
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-4">
        {/* Component list */}
        <div className="lg:col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden flex flex-col max-h-[620px]">
          <div className="p-3 border-b border-[var(--border-subtle)] flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search components..."
                className="h-8 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-2 text-[12px]"
              />
            </div>
            <select
              aria-label="Filter component type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | ComponentType)}
              className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 text-[11.5px] max-w-[130px]"
            >
              <option value="all">All types</option>
              {Object.entries(COMPONENT_TYPE_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.shortLabel}
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-y-auto divide-y divide-[var(--border-subtle)]">
            {filteredComponents.map((comp) => (
              <button
                key={comp.id}
                type="button"
                onClick={() => {
                  setSelectedId(comp.id);
                  setDepSource(comp.id);
                }}
                className={`w-full text-left px-3.5 py-2.5 flex items-center gap-3 transition-colors ${
                  selectedComp?.id === comp.id
                    ? 'bg-[var(--accent-primary-soft)]'
                    : 'hover:bg-[var(--bg-elevated)]/50'
                }`}
              >
                <span className="w-8 h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-center shrink-0">
                  <ComponentIcon type={comp.type} className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium truncate">{comp.name}</p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    {COMPONENT_TYPE_META[comp.type].label} · {comp.owner}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Visual relationship editor & details */}
        <div className="lg:col-span-7 space-y-4">
          {selectedComp && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-center shrink-0">
                    <ComponentIcon type={selectedComp.type} className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-[16px] font-semibold truncate">{selectedComp.name}</h2>
                    <p className="text-[12px] text-[var(--text-muted)] font-mono">
                      {COMPONENT_TYPE_META[selectedComp.type].label} · {selectedComp.team} · {selectedComp.owner}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setHighlightedNodeId(selectedComp.id);
                      navigate('/impact');
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] text-[12px] hover:bg-[var(--bg-elevated)]"
                  >
                    Focus in Graph
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedComp)}
                    aria-label="Edit component"
                    className="p-1.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteComponent(selectedComp.id);
                      pushToast({ title: `Deleted ${selectedComp.name}`, tone: 'info' });
                    }}
                    aria-label="Delete component"
                    className="p-1.5 rounded-lg border border-[var(--border-subtle)] hover:bg-red-500/15 hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-[13px] text-[var(--text-secondary)]">{selectedComp.description}</p>

              {/* Visual neighborhood map */}
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] p-4 bg-grid">
                <p className="text-[10.5px] font-mono uppercase tracking-wider text-[var(--text-muted)] mb-3">
                  Visual Relationship Map
                </p>
                <div className="grid sm:grid-cols-3 gap-3 items-center text-[12px]">
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">Upstream ({incomingDeps.length})</div>
                    {incomingDeps.length === 0 ? (
                      <div className="text-[11px] text-[var(--text-muted)] italic">None</div>
                    ) : (
                      incomingDeps.map((d) => (
                        <div
                          key={d.id}
                          className="flex items-center justify-between gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedId(d.sourceId)}
                            className="truncate text-left hover:text-[var(--accent-primary)]"
                          >
                            {components.find((c) => c.id === d.sourceId)?.name}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeDependency(d.id)}
                            title="Remove dependency"
                            className="text-[var(--text-muted)] hover:text-red-500 shrink-0"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="flex items-center justify-center gap-2">
                    <ArrowRight className="w-4 h-4 text-[var(--text-muted)] hidden sm:block shrink-0" />
                    <div className="rounded-lg border-2 border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] px-3 py-2 text-center font-semibold text-[12.5px]">
                      {selectedComp.name}
                    </div>
                    <ArrowRight className="w-4 h-4 text-[var(--text-muted)] hidden sm:block shrink-0" />
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">Downstream ({outgoingDeps.length})</div>
                    {outgoingDeps.length === 0 ? (
                      <div className="text-[11px] text-[var(--text-muted)] italic">None</div>
                    ) : (
                      outgoingDeps.map((d) => (
                        <div
                          key={d.id}
                          className="flex items-center justify-between gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedId(d.targetId)}
                            className="truncate text-left hover:text-[var(--accent-primary)]"
                          >
                            {components.find((c) => c.id === d.targetId)?.name}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeDependency(d.id)}
                            title="Remove dependency"
                            className="text-[var(--text-muted)] hover:text-red-500 shrink-0"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Add dependency form */}
          <form
            onSubmit={handleAddDep}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-[14px] font-semibold">
              <Link2 className="w-4 h-4 text-[var(--accent-flow)]" />
              Register New Relationship
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-[12.5px]">
              <label className="block">
                <span className="text-[var(--text-secondary)]">Source Component</span>
                <select
                  value={depSource}
                  onChange={(e) => setDepSource(e.target.value)}
                  className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5"
                >
                  {components.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[var(--text-secondary)]">Target Component</span>
                <select
                  value={depTarget}
                  onChange={(e) => setDepTarget(e.target.value)}
                  className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5"
                >
                  {components.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[var(--text-secondary)]">Edge Label</span>
                <input
                  value={depLabel}
                  onChange={(e) => setDepLabel(e.target.value)}
                  placeholder="e.g. validates payload"
                  className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3"
                />
              </label>
              <label className="block">
                <span className="text-[var(--text-secondary)]">Relationship Type</span>
                <select
                  value={depType}
                  onChange={(e) => setDepType(e.target.value as Dependency['relationshipType'])}
                  className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5"
                >
                  {REL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block sm:col-span-2">
                <span className="text-[var(--text-secondary)]">Description</span>
                <input
                  value={depDesc}
                  onChange={(e) => setDepDesc(e.target.value)}
                  placeholder="Describe how a change in source affects target..."
                  className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3"
                />
              </label>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-[12.5px] font-medium hover:opacity-92"
              >
                Add Relationship
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Add/Edit component modal */}
      <AnimatePresence>
        {compModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div onClick={() => setCompModalOpen(false)} className="absolute inset-0 bg-black/60" />
            <motion.form
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onSubmit={saveComponent}
              className="relative w-full max-w-lg rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold">
                  {editingComp ? 'Edit Component' : 'Add Component'}
                </h3>
                <button
                  type="button"
                  onClick={() => setCompModalOpen(false)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-3 text-[12.5px]">
                <label className="block sm:col-span-2">
                  <span className="text-[var(--text-secondary)]">Component Name</span>
                  <input
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Notification Webhook Service"
                    className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3"
                  />
                </label>
                <label className="block">
                  <span className="text-[var(--text-secondary)]">Type</span>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as ComponentType)}
                    className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5"
                  >
                    {Object.entries(COMPONENT_TYPE_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-[var(--text-secondary)]">Owner</span>
                  <input
                    value={formOwner}
                    onChange={(e) => setFormOwner(e.target.value)}
                    placeholder="e.g. Jordan Lee"
                    className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[var(--text-secondary)]">Team</span>
                  <input
                    value={formTeam}
                    onChange={(e) => setFormTeam(e.target.value)}
                    placeholder="e.g. Core Platform"
                    className="mt-1 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[var(--text-secondary)]">Description</span>
                  <textarea
                    rows={2}
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5"
                  />
                </label>
                <div className="sm:col-span-2">
                  <span className="text-[var(--text-secondary)]">Document References</span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {documents.map((doc) => {
                      const checked = formDocs.includes(doc.id);
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() =>
                            setFormDocs((prev) =>
                              prev.includes(doc.id)
                                ? prev.filter((id) => id !== doc.id)
                                : [...prev, doc.id]
                            )
                          }
                          className={`px-2 py-1 rounded border text-[11px] font-mono ${
                            checked
                              ? 'border-[var(--accent-flow)] bg-[var(--accent-flow-soft)] text-[var(--text-primary)]'
                              : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                          }`}
                        >
                          {doc.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCompModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] text-[13px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-[13px] font-medium"
                >
                  {editingComp ? 'Save Changes' : 'Add Component'}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
