import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AppShell } from './components/AppShell';
import { CommandPalette } from './components/CommandPalette';
import { ToastContainer } from './components/ToastContainer';
import { LandingPage } from './pages/LandingPage';
import { useAppStore } from './store/useAppStore';

// Lazy-load workspace routes for faster initial load.
const OverviewPage = lazy(() =>
  import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage }))
);
const ChangeAnalysisPage = lazy(() =>
  import('./pages/ChangeAnalysisPage').then((m) => ({ default: m.ChangeAnalysisPage }))
);
const ImpactExplorerPage = lazy(() =>
  import('./pages/ImpactExplorerPage').then((m) => ({ default: m.ImpactExplorerPage }))
);
const ComparePage = lazy(() =>
  import('./pages/ComparePage').then((m) => ({ default: m.ComparePage }))
);
const DocumentsPage = lazy(() =>
  import('./pages/DocumentsPage').then((m) => ({ default: m.DocumentsPage }))
);
const RegistryPage = lazy(() =>
  import('./pages/RegistryPage').then((m) => ({ default: m.RegistryPage }))
);
const ActionsPage = lazy(() =>
  import('./pages/ActionsPage').then((m) => ({ default: m.ActionsPage }))
);
const ReportsPage = lazy(() =>
  import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const IntegrationsPage = lazy(() =>
  import('./pages/IntegrationsPage').then((m) => ({ default: m.IntegrationsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function RouteSkeleton() {
  return (
    <div className="p-6 space-y-4 animate-pulse" aria-label="Loading view">
      <div className="h-7 w-48 rounded-lg bg-[var(--bg-elevated)]" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="h-24 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]" />
        <div className="h-24 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]" />
        <div className="h-24 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]" />
        <div className="h-24 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]" />
      </div>
      <div className="h-72 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]" />
    </div>
  );
}

export function App() {
  const theme = useAppStore((s) => s.settings.theme);
  const animationsEnabled = useAppStore((s) => s.settings.animationsEnabled);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  return (
    <MotionConfig reducedMotion={animationsEnabled ? 'user' : 'always'}>
      <BrowserRouter>
        <Suspense fallback={<RouteSkeleton />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route element={<AppShell />}>
              <Route path="/overview" element={<OverviewPage />} />
              <Route path="/analysis" element={<ChangeAnalysisPage />} />
              <Route path="/impact" element={<ImpactExplorerPage />} />
              <Route path="/impact/:analysisId" element={<ImpactExplorerPage />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/compare/:docId" element={<ComparePage />} />
              <Route path="/documents" element={<DocumentsPage />} />
              <Route path="/registry" element={<RegistryPage />} />
              <Route path="/actions" element={<ActionsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/integrations" element={<IntegrationsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <CommandPalette />
        <ToastContainer />
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
