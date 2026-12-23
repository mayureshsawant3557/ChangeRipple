import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckSquare,
  FileDiff,
  GitBranch,
  Moon,
  Network,
  Play,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useAppStore } from '../store/useAppStore';

interface HeroNode {
  id: string;
  label: string;
  sub: string;
  x: number;
  y: number;
  wave: number;
  color: string;
}

const HERO_NODES: HeroNode[] = [
  { id: 'src', label: 'Policy v3.0', sub: 'Source Change', x: 75, y: 170, wave: 0, color: '#22D3EE' },
  { id: 'req', label: 'Requirements', sub: 'REQ-105 / 106', x: 265, y: 92, wave: 1, color: '#8B5CF6' },
  { id: 'cmp', label: 'Compliance', sub: '7-yr Retention', x: 265, y: 248, wave: 1, color: '#F59E0B' },
  { id: 'api', label: 'Upload API', sub: '10 MB + PNG', x: 465, y: 58, wave: 2, color: '#EF4444' },
  { id: 'ocr', label: 'OCR Service', sub: 'ID Expiry Check', x: 465, y: 170, wave: 2, color: '#EF4444' },
  { id: 'ai', label: 'AI Knowledge', sub: 'Stale Index', x: 465, y: 282, wave: 2, color: '#8B5CF6' },
  { id: 'db', label: 'DB Schema', sub: 'PII Columns', x: 655, y: 112, wave: 3, color: '#EF4444' },
  { id: 'qa', label: 'QA Suite', sub: 'Action Items', x: 655, y: 232, wave: 3, color: '#22C55E' },
];

const HERO_EDGES: Array<{ id: string; from: string; to: string; wave: number; d: string; color: string }> = [
  { id: 'e1', from: 'src', to: 'req', wave: 1, d: 'M140 162 C 185 155, 190 98, 210 92', color: '#22D3EE' },
  { id: 'e2', from: 'src', to: 'cmp', wave: 1, d: 'M140 178 C 185 186, 190 242, 210 248', color: '#22D3EE' },
  { id: 'e3', from: 'req', to: 'api', wave: 2, d: 'M325 84 C 370 72, 385 60, 405 58', color: '#8B5CF6' },
  { id: 'e4', from: 'req', to: 'ocr', wave: 2, d: 'M325 100 C 370 116, 382 162, 405 170', color: '#EF4444' },
  { id: 'e5', from: 'cmp', to: 'ai', wave: 2, d: 'M325 252 C 370 264, 382 278, 405 282', color: '#F59E0B' },
  { id: 'e6', from: 'api', to: 'db', wave: 3, d: 'M525 62 C 570 68, 582 104, 598 112', color: '#EF4444' },
  { id: 'e7', from: 'ocr', to: 'db', wave: 3, d: 'M525 162 C 565 148, 578 122, 598 116', color: '#EF4444' },
  { id: 'e8', from: 'ocr', to: 'qa', wave: 3, d: 'M525 180 C 565 198, 578 224, 598 232', color: '#22C55E' },
  { id: 'e9', from: 'ai', to: 'qa', wave: 3, d: 'M525 278 C 565 268, 578 242, 598 236', color: '#8B5CF6' },
];

const WORKFLOW_STEPS = [
  'Upload Versions',
  'Detect Changes',
  'Identify Dependencies',
  'Propagate Impact',
  'Generate Actions',
  'Review Report',
];

const FEATURES = [
  {
    icon: Network,
    title: 'Animated Impact Explorer',
    description:
      'Watch change signals travel along real curved dependency paths to reveal downstream services, databases, and teams.',
  },
  {
    icon: FileDiff,
    title: 'Client-Side Diff Review',
    description:
      'Compare Markdown, TXT, JSON, and CSV versions side-by-side or inline, then jump straight to affected graph nodes.',
  },
  {
    icon: GitBranch,
    title: 'Editable Component Registry',
    description:
      'Model your own policies, APIs, databases, AI assistants, and teams. Registry changes update the live graph immediately.',
  },
  {
    icon: CheckSquare,
    title: 'Traceable Action Items',
    description:
      'Turn findings into Kanban or table tasks linked back to exact requirements, evidence quality, and owning teams.',
  },
];

export function LandingPage() {
  const settings = useAppStore((s) => s.settings);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const [activeWave, setActiveWave] = useState(0);

  useEffect(() => {
    if (!settings.animationsEnabled) {
      setActiveWave(3);
      return;
    }
    const timer = window.setInterval(() => {
      setActiveWave((prev) => (prev + 1) % 5);
    }, 1350);
    return () => window.clearInterval(timer);
  }, [settings.animationsEnabled]);

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] bg-grid">
      {/* Minimal header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]/85 backdrop-blur">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <BrandMark />
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              to="/impact"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Explore Demo
            </Link>
            <Link
              to="/overview"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent-primary)] text-white text-[13px] font-medium hover:opacity-92 transition-opacity"
            >
              Open Workspace
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-5 pt-16 pb-12 lg:pt-20">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11.5px] font-mono text-[var(--accent-flow)] mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-flow)]" />
            INTERACTIVE FRONTEND DEMO · ACME EDUCATION SERVICES
          </div>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="text-4xl sm:text-5xl lg:text-[54px] font-semibold tracking-tight leading-[1.08] text-[var(--text-primary)]"
          >
            See the impact before it happens.
          </motion.h1>
          <p className="mt-4 text-[16px] sm:text-[17px] text-[var(--text-secondary)] leading-relaxed max-w-xl">
            Understand how a single change can affect your documents, systems, workflows, and teams.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to="/impact"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent-primary)] text-white text-[14px] font-medium hover:opacity-92 transition-opacity"
            >
              <Play className="w-4 h-4 fill-current" />
              Explore Demo
            </Link>
            <Link
              to="/overview"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-[14px] font-medium hover:bg-[var(--bg-elevated)] transition-colors"
            >
              Open Workspace
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Hero animated propagation SVG graph */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="mt-12 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden shadow-2xl"
        >
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60">
            <div className="flex items-center gap-2 text-[12px] font-mono text-[var(--text-secondary)]">
              <span className="w-2 h-2 rounded-full bg-[var(--accent-flow)]" />
              policy-v3-propagation.graph
            </div>
            <div className="flex items-center gap-3 text-[11px] font-mono text-[var(--text-muted)]">
              <span>Wave {Math.min(activeWave, 3)} / 3</span>
              <span className="hidden sm:inline">Simulated demo flow</span>
            </div>
          </div>
          <div className="p-2 sm:p-4 overflow-x-auto">
            <svg
              viewBox="0 0 740 340"
              className="w-full min-w-[600px] h-auto block"
              role="img"
              aria-label="Animated change propagation graph from Policy v3.0 to downstream systems"
            >
              {HERO_EDGES.map((edge) => {
                const isActive = activeWave === edge.wave;
                const isCompleted = activeWave > edge.wave;
                return (
                  <g key={edge.id}>
                    <path id={`hero-${edge.id}`} d={edge.d} fill="none" stroke="none" />
                    <path
                      d={edge.d}
                      fill="none"
                      stroke={isActive ? '#22D3EE' : isCompleted ? edge.color : 'var(--border-subtle)'}
                      strokeWidth={isActive ? 2.6 : isCompleted ? 2 : 1.5}
                      strokeOpacity={isActive ? 1 : isCompleted ? 0.85 : 0.6}
                      style={{ transition: 'stroke 240ms ease, stroke-width 240ms ease' }}
                    />
                    {settings.animationsEnabled && isActive && (
                      <>
                        <circle r="4.5" fill="#22D3EE">
                          <animateMotion dur="1.1s" repeatCount="indefinite">
                            <mpath href={`#hero-${edge.id}`} />
                          </animateMotion>
                        </circle>
                        <circle r="8" fill="#22D3EE" opacity="0.24">
                          <animateMotion dur="1.1s" repeatCount="indefinite">
                            <mpath href={`#hero-${edge.id}`} />
                          </animateMotion>
                        </circle>
                      </>
                    )}
                  </g>
                );
              })}

              {HERO_NODES.map((node) => {
                const reached = activeWave >= node.wave;
                const current = activeWave === node.wave;
                return (
                  <g key={node.id} transform={`translate(${node.x - 58}, ${node.y - 24})`}>
                    <rect
                      width="116"
                      height="48"
                      rx="10"
                      fill="var(--bg-elevated)"
                      stroke={current ? '#22D3EE' : reached ? node.color : 'var(--border-subtle)'}
                      strokeWidth={current ? 2 : 1.3}
                      style={{ transition: 'stroke 240ms ease' }}
                    />
                    <rect
                      x="0"
                      y="0"
                      width="116"
                      height="3"
                      rx="1.5"
                      fill={reached ? node.color : 'var(--border-subtle)'}
                    />
                    <text
                      x="12"
                      y="21"
                      fontSize="11.5"
                      fontWeight="600"
                      fill="var(--text-primary)"
                    >
                      {node.label}
                    </text>
                    <text
                      x="12"
                      y="37"
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                      fill="var(--text-secondary)"
                    >
                      {node.sub}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </motion.div>
      </section>

      {/* Workflow strip */}
      <section className="max-w-6xl mx-auto px-5 py-8">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4">
          <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] mb-3">
            Core Workflow
          </p>
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            {WORKFLOW_STEPS.map((step, idx) => (
              <div key={step} className="flex items-center gap-2">
                <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium">
                  <span className="font-mono text-[11px] text-[var(--accent-primary)]">
                    0{idx + 1}
                  </span>
                  {step}
                </span>
                {idx < WORKFLOW_STEPS.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] hidden sm:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature previews */}
      <section className="max-w-6xl mx-auto px-5 pt-4 pb-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 hover:border-[var(--border-strong)] transition-colors"
            >
              <span className="inline-flex w-9 h-9 items-center justify-center rounded-lg bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] mb-3.5">
                <Icon className="w-4 h-4" />
              </span>
              <h2 className="text-[14.5px] font-semibold text-[var(--text-primary)]">{title}</h2>
              <p className="text-[13px] text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                {description}
              </p>
            </div>
          ))}
        </div>

        <footer className="mt-12 pt-6 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[12px] text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[var(--accent-flow)]" />
            <span>
              Frontend demonstration using fictional Acme Education Services data. Simulated analysis is explicitly labeled.
            </span>
          </div>
          <Link to="/settings" className="hover:text-[var(--text-primary)]">
            Preferences & Data Reset
          </Link>
        </footer>
      </section>
    </div>
  );
}
