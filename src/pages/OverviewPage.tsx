import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  AlertTriangle,
  CheckSquare,
  GitBranch,
  Network,
  Sparkles,
  Activity,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppStore } from '../store/useAppStore';
import { ACTION_TREND_SEED } from '../data/demoSeed';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { CompactGraphPreview } from '../components/graph/CompactGraphPreview';
import { formatRelativeTime, SEVERITY_META } from '../utils/format';

export function OverviewPage() {
  const navigate = useNavigate();
  const analyses = useAppStore((s) => s.analyses);
  const components = useAppStore((s) => s.components);
  const actionItems = useAppStore((s) => s.actionItems);
  const documents = useAppStore((s) => s.documents);
  const notifications = useAppStore((s) => s.notifications);
  const settings = useAppStore((s) => s.settings);

  const latestAnalysis = analyses[0];

  const metrics = useMemo(() => {
    const totalChanges = analyses.reduce((sum, a) => sum + a.changes.length, 0);
    const affectedComponentIds = new Set<string>();
    analyses.forEach((a) => a.findings.forEach((f) => affectedComponentIds.add(f.componentId)));

    const openActions = actionItems.filter((a) => a.status !== 'resolved').length;
    const criticalUnresolved = actionItems.filter(
      (a) => a.severity === 'critical' && a.status !== 'resolved'
    ).length;

    const severityBuckets = { critical: 0, high: 0, medium: 0, low: 0, cleared: 0 };
    (latestAnalysis?.findings ?? []).forEach((f) => {
      const key = f.reviewStatus === 'cleared' ? 'cleared' : f.severity;
      severityBuckets[key]++;
    });

    const resolvedActions = actionItems.filter((a) => a.status === 'resolved').length;
    const trendData = [
      ...ACTION_TREND_SEED.slice(0, 4),
      { week: 'Now', open: openActions, resolved: resolvedActions },
    ];

    return {
      totalChanges,
      affectedCount: affectedComponentIds.size,
      openActions,
      criticalUnresolved,
      severityData: [
        { name: 'Critical', value: severityBuckets.critical, color: SEVERITY_META.critical.color },
        { name: 'High', value: severityBuckets.high, color: SEVERITY_META.high.color },
        { name: 'Medium', value: severityBuckets.medium, color: SEVERITY_META.medium.color },
        { name: 'Low', value: severityBuckets.low, color: SEVERITY_META.low.color },
        { name: 'Cleared', value: severityBuckets.cleared, color: SEVERITY_META.cleared.color },
      ],
      trendData,
    };
  }, [analyses, actionItems, latestAnalysis]);

  const kpis = [
    {
      label: 'Analyzed Changes',
      value: metrics.totalChanges,
      sub: `Across ${analyses.length} demo analyses`,
      icon: Activity,
      accent: 'text-[var(--accent-flow)]',
      href: '/compare',
    },
    {
      label: 'Affected Components',
      value: metrics.affectedCount,
      sub: `${components.length} registered total`,
      icon: GitBranch,
      accent: 'text-[var(--accent-primary)]',
      href: '/impact',
    },
    {
      label: 'Open Action Items',
      value: metrics.openActions,
      sub: `${actionItems.filter((a) => a.status === 'resolved').length} resolved`,
      icon: CheckSquare,
      accent: 'text-amber-500',
      href: '/actions',
    },
    {
      label: 'Critical Unresolved',
      value: metrics.criticalUnresolved,
      sub: 'Require review before rollout',
      icon: AlertTriangle,
      accent: 'text-red-500',
      href: '/actions',
    },
  ];

  const axisColor = settings.theme === 'dark' ? '#94A3B8' : '#475569';
  const gridColor = settings.theme === 'dark' ? '#263247' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: settings.theme === 'dark' ? '#182236' : '#FFFFFF',
    border: `1px solid ${gridColor}`,
    borderRadius: '8px',
    fontSize: '12px',
    color: settings.theme === 'dark' ? '#F1F5F9' : '#0F172A',
  };

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Overview</h1>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            Live workspace summary from shared demonstration state ({documents.length} documents, {components.length} components).
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/impact"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[13px] font-medium hover:bg-[var(--bg-elevated)] transition-colors"
          >
            <Network className="w-4 h-4 text-[var(--accent-flow)]" />
            Impact Explorer
          </Link>
          <Link
            to="/analysis"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-[13px] font-medium hover:opacity-92 transition-opacity"
          >
            <Sparkles className="w-4 h-4" />
            New Analysis
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpis.map(({ label, value, sub, icon: Icon, accent, href }) => (
          <Link
            key={label}
            to={href}
            className="group rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 hover:border-[var(--border-strong)] transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[var(--text-secondary)]">{label}</span>
              <Icon className={`w-4 h-4 ${accent}`} />
            </div>
            <div className="mt-2.5 text-[28px] font-semibold tracking-tight leading-none">
              <AnimatedCounter value={value} />
            </div>
            <p className="mt-1.5 text-[11.5px] text-[var(--text-muted)] truncate">{sub}</p>
          </Link>
        ))}
      </div>

      {/* Main grid: compact graph + recent activity */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-[14px] font-semibold">Dependency Graph Preview</h2>
              <p className="text-[12px] text-[var(--text-muted)]">
                Click any component to inspect full propagation in Impact Explorer.
              </p>
            </div>
            <Link
              to="/impact"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent-primary)] hover:underline"
            >
              Open full graph
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <CompactGraphPreview analysisId={latestAnalysis?.id} heightClass="h-[290px]" />
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[14px] font-semibold">Recent Change Activity</h2>
            <span className="text-[11px] font-mono text-[var(--text-muted)]">DEMO</span>
          </div>
          <div className="space-y-2.5 flex-1">
            {notifications.slice(0, 5).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => item.href && navigate(item.href)}
                className="w-full text-left rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 px-3 py-2.5 hover:border-[var(--border-strong)] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[10.5px] font-mono uppercase ${SEVERITY_META[item.severity].textClass}`}
                  >
                    {SEVERITY_META[item.severity].label}
                  </span>
                  <span className="text-[10.5px] text-[var(--text-muted)]">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </div>
                <p className="text-[12.5px] font-medium mt-0.5 leading-snug">{item.title}</p>
                <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5 line-clamp-2">
                  {item.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="mb-3">
            <h2 className="text-[14px] font-semibold">Change Severity Distribution</h2>
            <p className="text-[12px] text-[var(--text-muted)]">
              Latest analysis findings grouped by current impact severity.
            </p>
          </div>
          <div className="h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.severityData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11.5 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11.5 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(139,92,246,0.08)' }} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {metrics.severityData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="mb-3">
            <h2 className="text-[14px] font-semibold">Action Item Completion Trend</h2>
            <p className="text-[12px] text-[var(--text-muted)]">
              Live current counts synced with Action Items board changes.
            </p>
          </div>
          <div className="h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.trendData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="crOpenGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="crDoneGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22C55E" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="week" tick={{ fill: axisColor, fontSize: 11.5 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11.5 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="open"
                  name="Open / Active"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                  fill="url(#crOpenGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#22C55E"
                  strokeWidth={2}
                  fill="url(#crDoneGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent impact analyses */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)]">
          <h2 className="text-[14px] font-semibold">Recent Impact Analyses</h2>
          <Link to="/reports" className="text-[12px] text-[var(--accent-primary)] hover:underline">
            View reports
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[var(--bg-elevated)]/60 text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-2.5 font-medium">Analysis</th>
                <th className="px-4 py-2.5 font-medium">Version</th>
                <th className="px-4 py-2.5 font-medium">Scope</th>
                <th className="px-4 py-2.5 font-medium">Impacted</th>
                <th className="px-4 py-2.5 font-medium">Critical</th>
                <th className="px-4 py-2.5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {analyses.map((ana) => {
                const criticalCount = ana.findings.filter((f) => f.severity === 'critical').length;
                return (
                  <tr key={ana.id} className="hover:bg-[var(--bg-elevated)]/35 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--text-primary)]">{ana.title}</div>
                      <div className="text-[11.5px] text-[var(--text-muted)]">
                        {formatRelativeTime(ana.createdAt)} · Simulated Demo
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-[var(--text-secondary)]">
                      v{ana.previousVersion} → v{ana.newVersion}
                    </td>
                    <td className="px-4 py-3 capitalize text-[var(--text-secondary)]">{ana.scope}</td>
                    <td className="px-4 py-3 tabular-nums">{ana.findings.length}</td>
                    <td className="px-4 py-3">
                      <span className={SEVERITY_META.critical.badgeClass + ' px-2 py-0.5 rounded text-[11px] font-medium tabular-nums'}>
                        {criticalCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/impact/${ana.id}`}
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent-primary)] hover:underline"
                      >
                        Inspect
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
