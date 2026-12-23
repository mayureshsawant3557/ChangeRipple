import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  Bell,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  FileText,
  GitCompare,
  Layers,
  LayoutDashboard,
  Menu,
  Moon,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Search,
  Settings,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useAppStore } from '../store/useAppStore';
import { formatRelativeTime, SEVERITY_META } from '../utils/format';

const NAV_ITEMS = [
  { to: '/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/analysis', label: 'Change Analysis', icon: Sparkles },
  { to: '/impact', label: 'Impact Explorer', icon: Network },
  { to: '/documents', label: 'Documents', icon: FileText },
  { to: '/registry', label: 'Component Registry', icon: Layers },
  { to: '/actions', label: 'Action Items', icon: CheckSquare },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/integrations', label: 'Integrations', icon: Plug },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const ROUTE_LABELS: Record<string, string> = {
  overview: 'Overview',
  analysis: 'Change Analysis',
  impact: 'Impact Explorer',
  compare: 'Document Comparison',
  documents: 'Documents',
  registry: 'Component Registry',
  actions: 'Action Items',
  reports: 'Reports',
  integrations: 'Integrations',
  settings: 'Settings',
};

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();

  const workspaces = useAppStore((s) => s.workspaces);
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const setActiveWorkspace = useAppStore((s) => s.setActiveWorkspace);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const notifications = useAppStore((s) => s.notifications);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead);
  const openActionsCount = useAppStore(
    (s) => s.actionItems.filter((a) => a.status !== 'resolved').length
  );

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [wsOpen, setWsOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const wsRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (wsRef.current && !wsRef.current.contains(e.target as Node)) setWsOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];
  const unreadCount = notifications.filter((n) => !n.read).length;
  const collapsed = settings.sidebarCollapsed;
  const segments = location.pathname.split('/').filter(Boolean);
  const primaryCrumb = ROUTE_LABELS[segments[0]] ?? 'Overview';
  const secondaryCrumb = segments[1] ? decodeURIComponent(segments[1]) : null;
  const isFullBleedGraph = segments[0] === 'impact';

  const renderSidebarLinks = (isMobile = false) => (
    <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
              isActive
                ? 'bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            } ${!isMobile && collapsed ? 'justify-center px-2' : ''}`
          }
          title={!isMobile && collapsed ? label : undefined}
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[var(--accent-primary)]" />
              )}
              <Icon
                className={`w-[17px] h-[17px] shrink-0 ${
                  isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                }`}
              />
              {(isMobile || !collapsed) && (
                <>
                  <span className="truncate flex-1">{label}</span>
                  {to === '/actions' && openActionsCount > 0 && (
                    <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                      {openActionsCount}
                    </span>
                  )}
                </>
              )}
            </>
          )}
        </NavLink>
      ))}
      <div className="pt-3 mt-3 border-t border-[var(--border-subtle)]">
        <NavLink
          to="/compare"
          className={({ isActive }) =>
            `group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
              isActive
                ? 'bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            } ${!isMobile && collapsed ? 'justify-center px-2' : ''}`
          }
          title={!isMobile && collapsed ? 'Document Comparison' : undefined}
        >
          {({ isActive }) => (
            <>
              <GitCompare
                className={`w-[17px] h-[17px] shrink-0 ${
                  isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                }`}
              />
              {(isMobile || !collapsed) && <span className="truncate">Compare Diff</span>}
            </>
          )}
        </NavLink>
      </div>
    </nav>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg-main)] text-[var(--text-primary)]">
      {/* Desktop collapsible sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 68 : 236 }}
        transition={{ duration: settings.animationsEnabled ? 0.2 : 0, ease: [0.22, 1, 0.36, 1] }}
        className="hidden lg:flex flex-col shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] no-print"
      >
        <div
          className={`flex items-center h-14 border-b border-[var(--border-subtle)] px-3.5 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link to="/" className="hover:opacity-90 transition-opacity" title="Back to Landing Page">
            <BrandMark compact={collapsed} />
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={() => updateSettings({ sidebarCollapsed: true })}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {renderSidebarLinks(false)}

        <div className="p-2.5 border-t border-[var(--border-subtle)]">
          {collapsed ? (
            <button
              type="button"
              onClick={() => updateSettings({ sidebarCollapsed: false })}
              aria-label="Expand sidebar"
              className="w-full flex justify-center p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          ) : (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-flow)]">
                  Demo Mode
                </span>
                <span className="w-2 h-2 rounded-full bg-[var(--accent-flow)]" />
              </div>
              <p className="text-[11.5px] text-[var(--text-secondary)] mt-1 leading-snug">
                Simulated local analysis · FastAPI adapter ready.
              </p>
            </div>
          )}
        </div>
      </motion.aside>

      {/* Mobile drawer sidebar */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden no-print" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="absolute inset-0 bg-black/60"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.2 }}
              className="absolute left-0 top-0 bottom-0 w-64 flex flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] shadow-2xl"
            >
              <div className="flex items-center justify-between h-14 px-4 border-b border-[var(--border-subtle)]">
                <Link to="/">
                  <BrandMark />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderSidebarLinks(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="h-14 shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/90 backdrop-blur px-3 sm:px-5 flex items-center justify-between gap-3 z-20 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumbs */}
            <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-[13px] min-w-0">
              <Link
                to="/overview"
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] truncate"
              >
                {activeWorkspace.name}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
              <span className="font-medium text-[var(--text-primary)] truncate">{primaryCrumb}</span>
              {secondaryCrumb && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  <span className="font-mono text-[12px] text-[var(--text-secondary)] truncate max-w-[160px]">
                    {secondaryCrumb}
                  </span>
                </>
              )}
            </nav>
            <span className="sm:hidden text-[13px] font-semibold truncate">{primaryCrumb}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Workspace selector */}
            <div className="relative hidden md:block" ref={wsRef}>
              <button
                type="button"
                onClick={() => setWsOpen((v) => !v)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
                <span className="max-w-[140px] truncate">{activeWorkspace.name}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>
              <AnimatePresence>
                {wsOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-1.5 w-64 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl p-1.5 z-40"
                  >
                    <p className="px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                      Demo Workspaces
                    </p>
                    {workspaces.map((ws) => (
                      <button
                        key={ws.id}
                        type="button"
                        onClick={() => {
                          setActiveWorkspace(ws.id);
                          setWsOpen(false);
                        }}
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left hover:bg-[var(--bg-elevated)]"
                      >
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-medium text-[var(--text-primary)] truncate">
                            {ws.name}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] truncate">
                            {ws.organization} · Demo
                          </div>
                        </div>
                        {ws.id === activeWorkspaceId && (
                          <Check className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                        )}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Global search / Command palette trigger */}
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[12px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              aria-label="Open command palette"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Search...</span>
              <kbd className="hidden sm:inline font-mono text-[10px] px-1 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                ⌘K
              </kbd>
            </button>

            {/* Theme switcher */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${settings.theme === 'dark' ? 'light' : 'dark'} theme`}
              className="p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
            >
              {settings.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--status-critical)]" />
                )}
              </button>
              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-1.5 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden z-40"
                  >
                    <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[var(--border-subtle)]">
                      <span className="text-[12.5px] font-semibold">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-[11px] text-[var(--accent-primary)] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.href) navigate(n.href);
                          }}
                          className={`w-full text-left px-3.5 py-2.5 hover:bg-[var(--bg-elevated)] transition-colors ${
                            !n.read ? 'bg-[var(--accent-primary-soft)]/35' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10.5px] font-mono uppercase ${SEVERITY_META[n.severity].textClass}`}
                            >
                              {SEVERITY_META[n.severity].label}
                            </span>
                            <span className="text-[10.5px] text-[var(--text-muted)]">
                              {formatRelativeTime(n.createdAt)}
                            </span>
                          </div>
                          <p className="text-[12.5px] font-medium text-[var(--text-primary)] mt-0.5 leading-snug">
                            {n.title}
                          </p>
                          <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5 leading-snug line-clamp-2">
                            {n.description}
                          </p>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User profile menu */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-label="User profile menu"
                className="flex items-center gap-2 p-1 pr-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] transition-colors"
              >
                <span className="w-6 h-6 rounded-md bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center">
                  <User className="w-3.5 h-3.5" />
                </span>
                <span className="hidden md:inline text-[12px] font-medium text-[var(--text-primary)]">
                  Demo User
                </span>
              </button>
              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-1.5 w-52 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl p-1.5 z-40"
                  >
                    <div className="px-2.5 py-2 border-b border-[var(--border-subtle)] mb-1">
                      <p className="text-[12.5px] font-semibold">Demo Reviewer</p>
                      <p className="text-[11px] text-[var(--text-muted)]">Acme Education Services</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/settings');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-[12.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      Workspace Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-[12.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      View Landing Page
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Page outlet */}
        <main
          className={`flex-1 min-h-0 ${
            isFullBleedGraph ? 'overflow-hidden' : 'overflow-y-auto'
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={segments[0] ?? 'root'}
              initial={settings.animationsEnabled ? { opacity: 0, y: 6 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={settings.animationsEnabled ? { opacity: 0 } : undefined}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className={isFullBleedGraph ? 'h-full' : 'p-4 sm:p-6 max-w-[1520px] mx-auto w-full'}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
