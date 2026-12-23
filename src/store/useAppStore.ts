import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ActionItem,
  ActionStatus,
  Analysis,
  AppSettings,
  ComponentNode,
  Dependency,
  DocumentRecord,
  Integration,
  NotificationItem,
  Report,
  ToastItem,
  Workspace,
} from '../types/domain';
import {
  DEMO_WORKSPACE_ID,
  seedActionItems,
  seedAnalyses,
  seedComponents,
  seedDependencies,
  seedDocuments,
  seedIntegrations,
  seedNotifications,
  seedReports,
  seedSettings,
  seedWorkspaces,
} from '../data/demoSeed';
import { buildPropagation } from '../services/propagationEngine';

interface AppState {
  workspaces: Workspace[];
  activeWorkspaceId: string;
  documents: DocumentRecord[];
  components: ComponentNode[];
  dependencies: Dependency[];
  analyses: Analysis[];
  activeAnalysisId: string;
  selectedChangeId: string | null;
  highlightedNodeId: string | null;
  actionItems: ActionItem[];
  reports: Report[];
  integrations: Integration[];
  notifications: NotificationItem[];
  settings: AppSettings;
  commandPaletteOpen: boolean;
  toasts: ToastItem[];

  // Workspace & navigation helpers
  setActiveWorkspace: (id: string) => void;
  updateWorkspaceName: (name: string) => void;
  setActiveAnalysis: (id: string) => void;
  setSelectedChangeId: (id: string | null) => void;
  setHighlightedNodeId: (id: string | null) => void;
  setCommandPaletteOpen: (open: boolean) => void;

  // Settings & theme
  updateSettings: (partial: Partial<AppSettings>) => void;
  toggleTheme: () => void;

  // Toasts & notifications
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Documents
  addDocument: (doc: DocumentRecord) => void;
  renameDocument: (id: string, name: string) => void;
  toggleArchiveDocument: (id: string) => void;
  deleteDocument: (id: string) => void;

  // Component Registry & Dependencies
  addComponent: (component: Omit<ComponentNode, 'id'>) => string;
  updateComponent: (id: string, partial: Partial<Omit<ComponentNode, 'id'>>) => void;
  deleteComponent: (id: string) => void;
  addDependency: (dep: Omit<Dependency, 'id'>) => void;
  removeDependency: (id: string) => void;
  updateComponentPosition: (id: string, position: { x: number; y: number }) => void;

  // Analyses & findings
  recordAnalysis: (analysis: Analysis, report: Report, autoCreateActions: boolean) => void;
  updateFindingStatus: (analysisId: string, componentId: string, status: 'pending' | 'reviewed' | 'cleared') => void;

  // Action items
  addActionItem: (item: Omit<ActionItem, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateActionItem: (id: string, partial: Partial<Omit<ActionItem, 'id' | 'createdAt'>>) => void;
  moveActionItemStatus: (id: string, status: ActionStatus) => void;
  deleteActionItem: (id: string) => void;

  // Reports
  updateReportStatus: (id: string, status: Report['reviewStatus']) => void;

  // Demo data management
  resetDemoData: () => void;
}

function rebuildAnalysisSteps(
  analyses: Analysis[],
  components: ComponentNode[],
  dependencies: Dependency[]
): Analysis[] {
  return analyses.map((ana) => ({
    ...ana,
    propagationSteps: buildPropagation(ana.sourceComponentId, components, dependencies, ana.findings),
  }));
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      workspaces: seedWorkspaces,
      activeWorkspaceId: DEMO_WORKSPACE_ID,
      documents: seedDocuments,
      components: seedComponents,
      dependencies: seedDependencies,
      analyses: seedAnalyses,
      activeAnalysisId: seedAnalyses[0].id,
      selectedChangeId: null,
      highlightedNodeId: null,
      actionItems: seedActionItems,
      reports: seedReports,
      integrations: seedIntegrations,
      notifications: seedNotifications,
      settings: seedSettings,
      commandPaletteOpen: false,
      toasts: [],

      setActiveWorkspace: (id) => set({ activeWorkspaceId: id }),
      updateWorkspaceName: (name) =>
        set((state) => ({
          workspaces: state.workspaces.map((ws) =>
            ws.id === state.activeWorkspaceId ? { ...ws, name } : ws
          ),
        })),
      setActiveAnalysis: (id) => set({ activeAnalysisId: id }),
      setSelectedChangeId: (id) => set({ selectedChangeId: id }),
      setHighlightedNodeId: (id) => set({ highlightedNodeId: id }),
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

      updateSettings: (partial) =>
        set((state) => ({ settings: { ...state.settings, ...partial } })),
      toggleTheme: () =>
        set((state) => ({
          settings: {
            ...state.settings,
            theme: state.settings.theme === 'dark' ? 'light' : 'dark',
          },
        })),

      pushToast: (toast) => {
        const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        set((state) => ({ toasts: [...state.toasts.slice(-3), { ...toast, id }] }));
        window.setTimeout(() => {
          get().dismissToast(id);
        }, 4200);
      },
      dismissToast: (id) =>
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),
      markAllNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
        })),

      addDocument: (doc) =>
        set((state) => ({ documents: [doc, ...state.documents] })),
      renameDocument: (id, name) =>
        set((state) => ({
          documents: state.documents.map((d) =>
            d.id === id ? { ...d, name: name.trim() || d.name, updatedAt: new Date().toISOString() } : d
          ),
        })),
      toggleArchiveDocument: (id) =>
        set((state) => ({
          documents: state.documents.map((d) =>
            d.id === id ? { ...d, archived: !d.archived, updatedAt: new Date().toISOString() } : d
          ),
        })),
      deleteDocument: (id) =>
        set((state) => ({ documents: state.documents.filter((d) => d.id !== id) })),

      addComponent: (component) => {
        const id = `cmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        set((state) => {
          const components = [...state.components, { ...component, id }];
          return {
            components,
            analyses: rebuildAnalysisSteps(state.analyses, components, state.dependencies),
          };
        });
        return id;
      },
      updateComponent: (id, partial) =>
        set((state) => ({
          components: state.components.map((c) => (c.id === id ? { ...c, ...partial } : c)),
        })),
      deleteComponent: (id) =>
        set((state) => {
          const components = state.components.filter((c) => c.id !== id);
          const dependencies = state.dependencies.filter(
            (d) => d.sourceId !== id && d.targetId !== id
          );
          return {
            components,
            dependencies,
            analyses: rebuildAnalysisSteps(state.analyses, components, dependencies),
          };
        }),
      addDependency: (dep) => {
        const id = `dep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        set((state) => {
          const exists = state.dependencies.some(
            (d) => d.sourceId === dep.sourceId && d.targetId === dep.targetId
          );
          if (exists || dep.sourceId === dep.targetId) return state;
          const dependencies = [...state.dependencies, { ...dep, id }];
          return {
            dependencies,
            analyses: rebuildAnalysisSteps(state.analyses, state.components, dependencies),
          };
        });
      },
      removeDependency: (id) =>
        set((state) => {
          const dependencies = state.dependencies.filter((d) => d.id !== id);
          return {
            dependencies,
            analyses: rebuildAnalysisSteps(state.analyses, state.components, dependencies),
          };
        }),
      updateComponentPosition: (id, position) =>
        set((state) => ({
          components: state.components.map((c) => (c.id === id ? { ...c, position } : c)),
        })),

      recordAnalysis: (analysis, report, autoCreateActions) =>
        set((state) => {
          const generatedActions: ActionItem[] = autoCreateActions
            ? analysis.findings
                .filter((f) => f.wave > 0 && (f.severity === 'critical' || f.severity === 'high'))
                .slice(0, 4)
                .map((finding, idx) => {
                  const comp = state.components.find((c) => c.id === finding.componentId);
                  return {
                    id: `act-auto-${Date.now()}-${idx}`,
                    workspaceId: analysis.workspaceId,
                    title: `Review impact on ${comp?.name ?? finding.componentId}`,
                    description: finding.reason,
                    componentId: finding.componentId,
                    analysisId: analysis.id,
                    severity: finding.severity === 'cleared' ? 'low' : finding.severity,
                    owner: comp?.owner ?? 'Unassigned',
                    dueDate: new Date(Date.now() + (7 + idx * 2) * 86_400_000)
                      .toISOString()
                      .slice(0, 10),
                    evidence: finding.changedRequirement,
                    status: 'open' as const,
                    createdAt: analysis.createdAt,
                    updatedAt: analysis.createdAt,
                  };
                })
            : [];

          const newNotif: NotificationItem = {
            id: `notif-${Date.now()}`,
            title: `Demo analysis completed: ${analysis.title}`,
            description: analysis.summary,
            severity: analysis.findings.some((f) => f.severity === 'critical') ? 'critical' : 'medium',
            createdAt: analysis.createdAt,
            read: false,
            href: `/impact/${analysis.id}`,
          };

          return {
            analyses: [analysis, ...state.analyses],
            activeAnalysisId: analysis.id,
            reports: [report, ...state.reports],
            actionItems: [...generatedActions, ...state.actionItems],
            notifications: [newNotif, ...state.notifications],
          };
        }),

      updateFindingStatus: (analysisId, componentId, status) =>
        set((state) => ({
          analyses: state.analyses.map((ana) =>
            ana.id === analysisId
              ? {
                  ...ana,
                  findings: ana.findings.map((f) =>
                    f.componentId === componentId ? { ...f, reviewStatus: status } : f
                  ),
                }
              : ana
          ),
        })),

      addActionItem: (item) =>
        set((state) => {
          const now = new Date().toISOString();
          return {
            actionItems: [
              {
                ...item,
                id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                createdAt: now,
                updatedAt: now,
              },
              ...state.actionItems,
            ],
          };
        }),
      updateActionItem: (id, partial) =>
        set((state) => ({
          actionItems: state.actionItems.map((item) =>
            item.id === id
              ? { ...item, ...partial, updatedAt: new Date().toISOString() }
              : item
          ),
        })),
      moveActionItemStatus: (id, status) =>
        set((state) => ({
          actionItems: state.actionItems.map((item) =>
            item.id === id
              ? { ...item, status, updatedAt: new Date().toISOString() }
              : item
          ),
        })),
      deleteActionItem: (id) =>
        set((state) => ({
          actionItems: state.actionItems.filter((item) => item.id !== id),
        })),

      updateReportStatus: (id, status) =>
        set((state) => ({
          reports: state.reports.map((r) =>
            r.id === id ? { ...r, reviewStatus: status } : r
          ),
        })),

      resetDemoData: () =>
        set({
          workspaces: seedWorkspaces,
          activeWorkspaceId: DEMO_WORKSPACE_ID,
          documents: seedDocuments,
          components: seedComponents,
          dependencies: seedDependencies,
          analyses: seedAnalyses,
          activeAnalysisId: seedAnalyses[0].id,
          selectedChangeId: null,
          highlightedNodeId: null,
          actionItems: seedActionItems,
          reports: seedReports,
          integrations: seedIntegrations,
          notifications: seedNotifications,
        }),
    }),
    {
      name: 'changeripple_state_v1',
      partialize: (state) => ({
        workspaces: state.workspaces,
        activeWorkspaceId: state.activeWorkspaceId,
        documents: state.documents,
        components: state.components,
        dependencies: state.dependencies,
        analyses: state.analyses,
        activeAnalysisId: state.activeAnalysisId,
        actionItems: state.actionItems,
        reports: state.reports,
        notifications: state.notifications,
        settings: state.settings,
      }),
    }
  )
);
