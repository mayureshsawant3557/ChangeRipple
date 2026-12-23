import { useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { downloadTextFile } from '../utils/format';
import type { GraphLayout } from '../types/domain';

export function SettingsPage() {
  const workspaces = useAppStore((s) => s.workspaces);
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const updateWorkspaceName = useAppStore((s) => s.updateWorkspaceName);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const resetDemoData = useAppStore((s) => s.resetDemoData);
  const pushToast = useAppStore((s) => s.pushToast);

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];
  const [wsName, setWsName] = useState(activeWorkspace.name);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsName.trim()) return;
    updateWorkspaceName(wsName.trim());
    pushToast({ title: 'Workspace name saved', tone: 'success' });
  };

  const handleExportLocalState = () => {
    const raw = window.localStorage.getItem('changeripple_state_v1') ?? '{}';
    downloadTextFile('changeripple-demo-state.json', raw, 'application/json');
    pushToast({ title: 'Local demo state exported', tone: 'success' });
  };

  const handleReset = () => {
    resetDemoData();
    setWsName('Acme Education Services');
    pushToast({
      title: 'Demonstration data restored',
      description: 'Acme Education Services seed data has been reset.',
      tone: 'info',
    });
  };

  const handleClearStorage = () => {
    window.localStorage.removeItem('changeripple_state_v1');
    resetDemoData();
    pushToast({ title: 'Local browser storage cleared', tone: 'warning' });
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Settings</h1>
        <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
          Preferences are persisted locally in your browser without storing any credentials.
        </p>
      </div>

      {/* Workspace */}
      <form
        onSubmit={handleSaveName}
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3"
      >
        <h2 className="text-[14.5px] font-semibold">Workspace</h2>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            value={wsName}
            onChange={(e) => setWsName(e.target.value)}
            aria-label="Workspace name"
            className="flex-1 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-[13px]"
          />
          <button
            type="submit"
            className="h-9 px-4 rounded-lg bg-[var(--accent-primary)] text-white text-[13px] font-medium hover:opacity-92"
          >
            Save Name
          </button>
        </div>
      </form>

      {/* Appearance & motion */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <h2 className="text-[14.5px] font-semibold">Display & Motion</h2>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium">Theme</p>
            <p className="text-[12px] text-[var(--text-muted)]">
              Switch between dark engineering theme and crisp light theme.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium ${
                settings.theme === 'dark' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Dark
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium ${
                settings.theme === 'light' ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Light
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-3 border-t border-[var(--border-subtle)]">
          <div>
            <p className="text-[13px] font-medium">Graph & UI Animations</p>
            <p className="text-[12px] text-[var(--text-muted)]">
              Disable for reduced-motion accessibility or static presentation.
            </p>
          </div>
          <input
            type="checkbox"
            aria-label="Enable animations"
            checked={settings.animationsEnabled}
            onChange={(e) => updateSettings({ animationsEnabled: e.target.checked })}
            className="w-4 h-4 accent-[var(--accent-primary)]"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-[var(--border-subtle)] text-[13px]">
          <label className="block">
            <span className="font-medium">Default Graph Layout</span>
            <select
              value={settings.defaultLayout}
              onChange={(e) => updateSettings({ defaultLayout: e.target.value as GraphLayout })}
              className="mt-1.5 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5"
            >
              <option value="horizontal">Horizontal (Left → Right)</option>
              <option value="vertical">Vertical (Top → Bottom)</option>
            </select>
          </label>
          <label className="block">
            <span className="font-medium">Default Animation Speed</span>
            <select
              value={settings.animationSpeed}
              onChange={(e) =>
                updateSettings({ animationSpeed: Number(e.target.value) as 0.5 | 1 | 1.5 | 2 })
              }
              className="mt-1.5 w-full h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 font-mono"
            >
              <option value={0.5}>0.5x</option>
              <option value={1}>1x</option>
              <option value={1.5}>1.5x</option>
              <option value={2}>2x</option>
            </select>
          </label>
        </div>
      </div>

      {/* Notifications */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
        <h2 className="text-[14.5px] font-semibold">Notification Preferences</h2>
        <label className="flex items-center justify-between text-[13px]">
          <span>In-app analysis completion alerts</span>
          <input
            type="checkbox"
            checked={settings.emailAlerts}
            onChange={(e) => updateSettings({ emailAlerts: e.target.checked })}
            className="w-4 h-4 accent-[var(--accent-primary)]"
          />
        </label>
        <label className="flex items-center justify-between text-[13px] pt-2 border-t border-[var(--border-subtle)]">
          <span>Highlight critical impacts only</span>
          <input
            type="checkbox"
            checked={settings.criticalOnlyAlerts}
            onChange={(e) => updateSettings({ criticalOnlyAlerts: e.target.checked })}
            className="w-4 h-4 accent-[var(--accent-primary)]"
          />
        </label>
      </div>

      {/* Local Data Management */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
        <h2 className="text-[14.5px] font-semibold">Local Demo Data Management</h2>
        <p className="text-[12.5px] text-[var(--text-secondary)]">
          Export your workspace snapshot as JSON, reset Acme Education Services to defaults, or clear persisted browser state.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleExportLocalState}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[12.5px] font-medium hover:bg-[var(--bg-hover)]"
          >
            <Download className="w-4 h-4" />
            Export JSON Snapshot
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[12.5px] font-medium hover:bg-[var(--bg-hover)]"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Demo Data
          </button>
          <button
            type="button"
            onClick={handleClearStorage}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 text-[12.5px] font-medium hover:bg-red-500/15"
          >
            <Trash2 className="w-4 h-4" />
            Clear Local Storage
          </button>
        </div>
      </div>
    </div>
  );
}
