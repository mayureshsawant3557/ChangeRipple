import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CheckSquare,
  FileText,
  GitBranch,
  Layers,
  LayoutDashboard,
  Network,
  Plug,
  Search,
  Settings,
  BarChart3,
  GitCompare,
  Sparkles,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

interface PaletteItem {
  id: string;
  group: 'Pages' | 'Documents' | 'Components' | 'Analyses' | 'Action Items';
  label: string;
  meta: string;
  href: string;
  nodeId?: string;
}

const PAGES: PaletteItem[] = [
  { id: 'pg-overview', group: 'Pages', label: 'Overview', meta: 'Workspace dashboard', href: '/overview' },
  { id: 'pg-analysis', group: 'Pages', label: 'Change Analysis', meta: 'New version comparison wizard', href: '/analysis' },
  { id: 'pg-impact', group: 'Pages', label: 'Impact Explorer', meta: 'Animated dependency graph', href: '/impact' },
  { id: 'pg-compare', group: 'Pages', label: 'Document Comparison', meta: 'Side-by-side & inline diff', href: '/compare' },
  { id: 'pg-documents', group: 'Pages', label: 'Documents', meta: 'Document library & versions', href: '/documents' },
  { id: 'pg-registry', group: 'Pages', label: 'Component Registry', meta: 'Edit nodes & dependencies', href: '/registry' },
  { id: 'pg-actions', group: 'Pages', label: 'Action Items', meta: 'Kanban & table tracker', href: '/actions' },
  { id: 'pg-reports', group: 'Pages', label: 'Reports', meta: 'Executive summary & exports', href: '/reports' },
  { id: 'pg-integrations', group: 'Pages', label: 'Integrations', meta: 'Planned connectors', href: '/integrations' },
  { id: 'pg-settings', group: 'Pages', label: 'Settings', meta: 'Theme, motion & demo data', href: '/settings' },
];

function groupIcon(item: PaletteItem) {
  switch (item.group) {
    case 'Pages':
      if (item.href === '/overview') return <LayoutDashboard className="w-4 h-4 text-[var(--accent-primary)]" />;
      if (item.href === '/analysis') return <Sparkles className="w-4 h-4 text-[var(--accent-flow)]" />;
      if (item.href === '/impact') return <Network className="w-4 h-4 text-[var(--accent-flow)]" />;
      if (item.href === '/compare') return <GitCompare className="w-4 h-4 text-[var(--accent-primary)]" />;
      if (item.href === '/registry') return <Layers className="w-4 h-4 text-[var(--text-secondary)]" />;
      if (item.href === '/actions') return <CheckSquare className="w-4 h-4 text-[var(--text-secondary)]" />;
      if (item.href === '/reports') return <BarChart3 className="w-4 h-4 text-[var(--text-secondary)]" />;
      if (item.href === '/integrations') return <Plug className="w-4 h-4 text-[var(--text-secondary)]" />;
      if (item.href === '/settings') return <Settings className="w-4 h-4 text-[var(--text-secondary)]" />;
      return <FileText className="w-4 h-4 text-[var(--text-secondary)]" />;
    case 'Documents':
      return <FileText className="w-4 h-4 text-cyan-500" />;
    case 'Components':
      return <GitBranch className="w-4 h-4 text-violet-500" />;
    case 'Analyses':
      return <Network className="w-4 h-4 text-amber-500" />;
    case 'Action Items':
      return <CheckSquare className="w-4 h-4 text-emerald-500" />;
  }
}

export function CommandPalette() {
  const navigate = useNavigate();
  const open = useAppStore((s) => s.commandPaletteOpen);
  const setOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const documents = useAppStore((s) => s.documents);
  const components = useAppStore((s) => s.components);
  const analyses = useAppStore((s) => s.analyses);
  const actionItems = useAppStore((s) => s.actionItems);
  const setHighlightedNodeId = useAppStore((s) => s.setHighlightedNodeId);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const all: PaletteItem[] = [
      ...PAGES,
      ...documents.map((d) => ({
        id: `doc-${d.id}`,
        group: 'Documents' as const,
        label: d.name,
        meta: `v${d.currentVersion} · ${d.fileType.toUpperCase()}`,
        href: `/compare/${d.id}`,
      })),
      ...components.map((c) => ({
        id: `cmp-${c.id}`,
        group: 'Components' as const,
        label: c.name,
        meta: `${c.team} · ${c.owner}`,
        href: '/impact',
        nodeId: c.id,
      })),
      ...analyses.map((a) => ({
        id: `ana-${a.id}`,
        group: 'Analyses' as const,
        label: a.title,
        meta: `${a.findings.length} affected · Demo`,
        href: `/impact/${a.id}`,
      })),
      ...actionItems.map((act) => ({
        id: `act-${act.id}`,
        group: 'Action Items' as const,
        label: act.title,
        meta: `${act.severity} · ${act.owner}`,
        href: '/actions',
      })),
    ];

    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, 18);
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    ).slice(0, 24);
  }, [query, documents, components, analyses, actionItems]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const selectItem = (item: PaletteItem) => {
    if (item.nodeId) setHighlightedNodeId(item.nodeId);
    setOpen(false);
    navigate(item.href);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % Math.max(1, items.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + Math.max(1, items.length)) % Math.max(1, items.length));
    } else if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      selectItem(items[activeIndex]);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Global command palette"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="relative w-full max-w-xl rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--border-subtle)]">
              <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search pages, documents, components, analyses, actions..."
                className="w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <kbd className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-[var(--border-subtle)] text-[var(--text-muted)]">
                ESC
              </kbd>
            </div>

            <div className="max-h-[380px] overflow-y-auto p-1.5">
              {items.length === 0 ? (
                <div className="py-10 text-center text-[13px] text-[var(--text-muted)]">
                  No matching items for "{query}"
                </div>
              ) : (
                items.map((item, idx) => {
                  const selected = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectItem(item)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                        selected
                          ? 'bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <span className="shrink-0">{groupIcon(item)}</span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[13px] font-medium text-[var(--text-primary)] truncate">
                          {item.label}
                        </span>
                        <span className="block text-[11px] text-[var(--text-muted)] truncate">
                          {item.group} · {item.meta}
                        </span>
                      </span>
                      <ArrowRight
                        className={`w-3.5 h-3.5 shrink-0 transition-opacity ${
                          selected ? 'opacity-100 text-[var(--accent-primary)]' : 'opacity-0'
                        }`}
                      />
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between px-4 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[11px] text-[var(--text-muted)]">
              <div className="flex items-center gap-3">
                <span>↑↓ navigate</span>
                <span>↵ open</span>
                <span>esc close</span>
              </div>
              <span className="font-mono">Ctrl+K / ⌘K</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
