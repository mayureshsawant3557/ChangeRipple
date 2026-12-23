import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Cpu,
  FolderGit2,
  GitBranch,
  HardDrive,
  MessageSquare,
  ShieldAlert,
  Ticket,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { Integration } from '../types/domain';

function integrationIcon(id: Integration['id']) {
  switch (id) {
    case 'github':
      return <GitBranch className="w-5 h-5 text-[var(--text-primary)]" />;
    case 'gitlab':
      return <FolderGit2 className="w-5 h-5 text-amber-500" />;
    case 'jira':
      return <Ticket className="w-5 h-5 text-sky-500" />;
    case 'google_drive':
      return <HardDrive className="w-5 h-5 text-emerald-500" />;
    case 'microsoft_teams':
      return <MessageSquare className="w-5 h-5 text-violet-500" />;
    case 'mcp':
      return <Cpu className="w-5 h-5 text-cyan-500" />;
  }
}

export function IntegrationsPage() {
  const integrations = useAppStore((s) => s.integrations);
  const [selected, setSelected] = useState<Integration | null>(null);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Integrations</h1>
        <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
          External connectors are not connected in frontend-only mode. No credentials are requested or stored in browser storage.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-[12.5px] text-[var(--text-secondary)]">
        <ShieldAlert className="w-4 h-4 text-[var(--accent-flow)] shrink-0 mt-0.5" />
        <span>
          Production OAuth tokens, webhook secrets, and API keys will be managed server-side by the future FastAPI backend.
        </span>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {integrations.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--border-strong)] transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <span className="w-10 h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-center">
                  {integrationIcon(item.id)}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10.5px] font-mono uppercase ${
                    item.status === 'planned'
                      ? 'border border-violet-500/35 bg-violet-500/12 text-violet-600 dark:text-violet-300'
                      : 'border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                  }`}
                >
                  {item.status === 'planned' ? 'Planned' : 'Not Connected'}
                </span>
              </div>
              <div>
                <h2 className="text-[15px] font-semibold">{item.name}</h2>
                <p className="text-[11px] font-mono text-[var(--text-muted)]">{item.category}</p>
                <p className="text-[12.5px] text-[var(--text-secondary)] mt-2 leading-relaxed">
                  {item.purpose}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelected(item)}
              className="w-full py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[12.5px] font-medium hover:border-[var(--border-strong)] transition-colors"
            >
              View Configuration Plan
            </button>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {selected && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div onClick={() => setSelected(null)} className="absolute inset-0 bg-black/60" />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-md rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  {integrationIcon(selected.id)}
                  <div>
                    <h3 className="text-[15px] font-semibold">{selected.name}</h3>
                    <p className="text-[11px] font-mono text-[var(--text-muted)]">
                      Status: {selected.status === 'planned' ? 'Planned' : 'Not Connected'}
                    </p>
                  </div>
                </div>
                <button type="button" onClick={() => setSelected(null)} className="text-[var(--text-muted)]">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                {selected.purpose}
              </p>

              <div>
                <p className="text-[11px] font-mono uppercase text-[var(--text-muted)] mb-1.5">
                  Planned Capabilities
                </p>
                <ul className="list-disc list-inside text-[12.5px] text-[var(--text-primary)] space-y-1">
                  {selected.capabilities.map((cap) => (
                    <li key={cap}>{cap}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-[12px] text-amber-800 dark:text-amber-200">
                {selected.docsNote}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-[13px] font-medium"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
