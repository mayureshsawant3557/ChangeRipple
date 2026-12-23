import { useMemo, useState } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertCircle, Download, FileSpreadsheet, Printer } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { CompactGraphPreview } from '../components/graph/CompactGraphPreview';
import {
  downloadTextFile,
  escapeCsvCell,
  formatDate,
  SEVERITY_META,
} from '../utils/format';
import type { Report } from '../types/domain';

export function ReportsPage() {
  const reports = useAppStore((s) => s.reports);
  const analyses = useAppStore((s) => s.analyses);
  const components = useAppStore((s) => s.components);
  const actionItems = useAppStore((s) => s.actionItems);
  const updateReportStatus = useAppStore((s) => s.updateReportStatus);
  const pushToast = useAppStore((s) => s.pushToast);

  const [selectedReportId, setSelectedReportId] = useState(reports[0]?.id ?? '');
  const report = reports.find((r) => r.id === selectedReportId) ?? reports[0];
  const analysis = analyses.find((a) => a.id === report?.analysisId) ?? analyses[0];

  const linkedActions = useMemo(
    () => actionItems.filter((a) => a.analysisId === analysis?.id),
    [actionItems, analysis]
  );

  const severityData = useMemo(() => {
    const counts = { critical: 0, high: 0, medium: 0, low: 0, cleared: 0 };
    (analysis?.findings ?? []).forEach((f) => {
      counts[f.reviewStatus === 'cleared' ? 'cleared' : f.severity]++;
    });
    return [
      { name: 'Critical', count: counts.critical, color: SEVERITY_META.critical.color },
      { name: 'High', count: counts.high, color: SEVERITY_META.high.color },
      { name: 'Medium', count: counts.medium, color: SEVERITY_META.medium.color },
      { name: 'Low', count: counts.low, color: SEVERITY_META.low.color },
      { name: 'Cleared', count: counts.cleared, color: SEVERITY_META.cleared.color },
    ];
  }, [analysis]);

  const handleExportJson = () => {
    if (!report || !analysis) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      demonstrationData: true,
      report,
      analysis: {
        id: analysis.id,
        title: analysis.title,
        previousVersion: analysis.previousVersion,
        newVersion: analysis.newVersion,
        scope: analysis.scope,
        summary: analysis.summary,
        changes: analysis.changes,
        findings: analysis.findings.map((f) => ({
          ...f,
          componentName: components.find((c) => c.id === f.componentId)?.name ?? f.componentId,
          dependencyPathNames: f.dependencyPath.map(
            (id) => components.find((c) => c.id === id)?.name ?? id
          ),
        })),
        limitations: analysis.limitations,
      },
      actionItems: linkedActions,
    };
    downloadTextFile(
      `changeripple-report-${analysis.id}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    pushToast({ title: 'JSON report downloaded', tone: 'success' });
  };

  const handleExportCsv = () => {
    if (!analysis) return;
    const headers = [
      'Component',
      'Severity',
      'Review Status',
      'Evidence Quality',
      'Wave',
      'Reason',
      'Recommended Action',
      'Dependency Path',
    ];
    const rows = analysis.findings.map((f) => {
      const name = components.find((c) => c.id === f.componentId)?.name ?? f.componentId;
      const path = f.dependencyPath
        .map((id) => components.find((c) => c.id === id)?.name ?? id)
        .join(' -> ');
      return [
        name,
        f.severity,
        f.reviewStatus,
        f.evidenceQuality,
        f.wave,
        f.reason,
        f.recommendedAction,
        path,
      ]
        .map(escapeCsvCell)
        .join(',');
    });
    downloadTextFile(
      `changeripple-findings-${analysis.id}.csv`,
      [headers.join(','), ...rows].join('\n'),
      'text/csv;charset=utf-8'
    );
    pushToast({ title: 'CSV findings downloaded', tone: 'success' });
  };

  if (!report || !analysis) {
    return (
      <div className="py-16 text-center text-[var(--text-muted)]">
        No impact reports yet. Run a Change Analysis to generate one.
      </div>
    );
  }

  return (
    <div className="space-y-5 print-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Reports</h1>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            Download real JSON/CSV artifacts or print a clean stakeholder summary.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select report"
            value={selectedReportId}
            onChange={(e) => setSelectedReportId(e.target.value)}
            className="h-9 max-w-[230px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-[12.5px]"
          >
            {reports.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[12.5px] font-medium hover:bg-[var(--bg-elevated)]"
          >
            <Download className="w-3.5 h-3.5" />
            JSON
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[12.5px] font-medium hover:bg-[var(--bg-elevated)]"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[var(--accent-primary)] text-white text-[12.5px] font-medium hover:opacity-92"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Report paper */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-6 print-card">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/12 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[10.5px] font-mono mb-2">
              <AlertCircle className="w-3 h-3" />
              GENERATED FROM DEMONSTRATION DATA
            </div>
            <h2 className="text-[20px] font-semibold tracking-tight">{report.title}</h2>
            <p className="text-[12px] font-mono text-[var(--text-muted)] mt-1">
              Generated {formatDate(report.generatedAt)} · Version v{analysis.previousVersion} → v{analysis.newVersion} · Scope: {analysis.scope}
            </p>
          </div>
          <label className="text-[12px] no-print">
            <span className="text-[var(--text-muted)] block mb-1">Review Status</span>
            <select
              value={report.reviewStatus}
              onChange={(e) => {
                updateReportStatus(report.id, e.target.value as Report['reviewStatus']);
                pushToast({ title: 'Report review status updated', tone: 'info' });
              }}
              className="h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 capitalize"
            >
              <option value="draft">Draft</option>
              <option value="in_review">In Review</option>
              <option value="approved">Approved</option>
            </select>
          </label>
        </div>

        {/* Executive summary */}
        <section>
          <h3 className="text-[13px] font-mono uppercase tracking-wider text-[var(--text-muted)] mb-2">
            Executive Summary
          </h3>
          <p className="text-[14px] leading-relaxed text-[var(--text-primary)]">
            {report.executiveSummary}
          </p>
        </section>

        {/* Chart + graph preview */}
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 p-4 print-card">
            <h3 className="text-[13px] font-semibold mb-2">Severity Distribution</h3>
            <div className="h-[210px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={severityData} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11.5 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11.5 }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[5, 5, 0, 0]} maxBarSize={42}>
                    {severityData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 p-4 print-card no-print">
            <h3 className="text-[13px] font-semibold mb-2">Impact Graph Snapshot</h3>
            <CompactGraphPreview analysisId={analysis.id} heightClass="h-[210px]" interactive />
          </div>
        </div>

        {/* Affected systems & dependency paths */}
        <section className="space-y-2.5">
          <h3 className="text-[13px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
            Affected Systems & Dependency Paths ({analysis.findings.length})
          </h3>
          <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
            <table className="w-full text-left text-[12.5px]">
              <thead className="bg-[var(--bg-elevated)]/60 text-[10.5px] font-mono uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-3.5 py-2">Component</th>
                  <th className="px-3.5 py-2">Severity</th>
                  <th className="px-3.5 py-2">Evidence</th>
                  <th className="px-3.5 py-2">Path</th>
                  <th className="px-3.5 py-2">Recommended Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {analysis.findings.map((f) => {
                  const name = components.find((c) => c.id === f.componentId)?.name ?? f.componentId;
                  const path = f.dependencyPath
                    .map((id) => components.find((c) => c.id === id)?.name.split(' ')[0] ?? id)
                    .join(' → ');
                  const sev = f.reviewStatus === 'cleared' ? 'cleared' : f.severity;
                  return (
                    <tr key={f.id}>
                      <td className="px-3.5 py-2.5 font-medium">{name}</td>
                      <td className="px-3.5 py-2.5">
                        <span className={`px-1.5 py-0.5 rounded text-[10.5px] ${SEVERITY_META[sev].badgeClass}`}>
                          {SEVERITY_META[sev].label}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-[var(--text-secondary)]">{f.evidenceQuality}</td>
                      <td className="px-3.5 py-2.5 font-mono text-[11px] text-[var(--text-muted)]">{path}</td>
                      <td className="px-3.5 py-2.5 text-[var(--text-secondary)]">{f.recommendedAction}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Limitations */}
        <section className="rounded-lg border border-amber-500/30 bg-amber-500/8 p-4">
          <h3 className="text-[12px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1.5">
            Analysis Limitations
          </h3>
          <ul className="list-disc list-inside space-y-1 text-[12.5px] text-[var(--text-secondary)]">
            {report.limitations.map((lim, i) => (
              <li key={i}>{lim}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
