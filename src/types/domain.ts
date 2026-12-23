export type ThemeMode = 'dark' | 'light';

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'cleared';

export type EvidenceQuality =
  | 'Direct match'
  | 'Schema reference'
  | 'Dependency link'
  | 'Heuristic review';

export type ComponentType =
  | 'source_document'
  | 'business_policy'
  | 'requirement'
  | 'frontend_app'
  | 'backend_service'
  | 'api_endpoint'
  | 'database'
  | 'ai_assistant'
  | 'infrastructure'
  | 'department'
  | 'team'
  | 'action_item';

export type DocumentFileType = 'pdf' | 'docx' | 'txt' | 'json' | 'md' | 'csv';

export type ChangeType = 'added' | 'removed' | 'modified';

export type ActionStatus = 'open' | 'in_progress' | 'under_review' | 'resolved';

export type IntegrationId =
  | 'github'
  | 'gitlab'
  | 'jira'
  | 'google_drive'
  | 'microsoft_teams'
  | 'mcp';

export type GraphLayout = 'horizontal' | 'vertical';

export interface Workspace {
  id: string;
  name: string;
  organization: string;
  description: string;
  isDemo: boolean;
  createdAt: string;
}

export interface DocumentVersion {
  id: string;
  version: string;
  createdAt: string;
  author: string;
  sizeBytes: number;
  summary: string;
  content?: string;
}

export interface DocumentRecord {
  id: string;
  workspaceId: string;
  name: string;
  fileType: DocumentFileType;
  currentVersion: string;
  previousVersion?: string;
  sizeBytes: number;
  updatedAt: string;
  tags: string[];
  linkedComponentIds: string[];
  archived: boolean;
  isDemo: boolean;
  description: string;
  versions: DocumentVersion[];
}

export interface ChangeRecord {
  id: string;
  analysisId: string;
  documentId: string;
  type: ChangeType;
  section: string;
  lineNumber: number;
  title: string;
  beforeText: string;
  afterText: string;
  severity: Severity;
  affectedComponentIds: string[];
}

export interface ComponentNode {
  id: string;
  workspaceId: string;
  name: string;
  type: ComponentType;
  owner: string;
  team: string;
  description: string;
  documentRefs: string[];
  defaultStatus: string;
  position?: { x: number; y: number };
}

export interface Dependency {
  id: string;
  workspaceId: string;
  sourceId: string;
  targetId: string;
  label: string;
  description: string;
  relationshipType: 'governs' | 'implements' | 'validates' | 'persists' | 'informs' | 'depends_on' | 'triggers';
}

export interface ImpactFinding {
  id: string;
  componentId: string;
  severity: Severity;
  reason: string;
  changedRequirement: string;
  dependencyPath: string[];
  evidenceQuality: EvidenceQuality;
  recommendedAction: string;
  relatedDocumentIds: string[];
  reviewStatus: 'pending' | 'reviewed' | 'cleared';
  wave: number;
}

export interface PropagationStep {
  stepIndex: number;
  wave: number;
  edgeId: string | null;
  sourceId: string | null;
  targetId: string;
  severity: Severity;
  reason: string;
  evidenceQuality: EvidenceQuality;
  path: string[];
  timestampOffsetMs: number;
}

export interface AnalysisStageLog {
  stage: number;
  label: string;
  status: 'pending' | 'active' | 'done' | 'error';
  message: string;
  timestamp: string;
}

export interface Analysis {
  id: string;
  workspaceId: string;
  title: string;
  sourceDocumentId: string;
  previousVersion: string;
  newVersion: string;
  sourceComponentId: string;
  scope: 'full' | 'technical' | 'operational' | 'custom';
  status: 'completed' | 'running' | 'cancelled' | 'failed';
  createdAt: string;
  durationMs: number;
  isDemo: boolean;
  summary: string;
  findings: ImpactFinding[];
  changes: ChangeRecord[];
  propagationSteps: PropagationStep[];
  limitations: string[];
}

export interface ActionItem {
  id: string;
  workspaceId: string;
  title: string;
  description: string;
  componentId: string;
  analysisId: string;
  changeId?: string;
  severity: Exclude<Severity, 'cleared'>;
  owner: string;
  dueDate: string;
  evidence: string;
  status: ActionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Report {
  id: string;
  workspaceId: string;
  analysisId: string;
  title: string;
  generatedAt: string;
  executiveSummary: string;
  reviewStatus: 'draft' | 'in_review' | 'approved';
  isDemo: boolean;
  limitations: string[];
}

export interface Integration {
  id: IntegrationId;
  name: string;
  category: 'Source Control' | 'Issue Tracking' | 'Documents' | 'Messaging' | 'Agent Protocol';
  purpose: string;
  status: 'not_connected' | 'planned';
  capabilities: string[];
  docsNote: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  createdAt: string;
  read: boolean;
  href?: string;
}

export interface AppSettings {
  theme: ThemeMode;
  animationsEnabled: boolean;
  animationSpeed: 0.5 | 1 | 1.5 | 2;
  defaultLayout: GraphLayout;
  emailAlerts: boolean;
  criticalOnlyAlerts: boolean;
  sidebarCollapsed: boolean;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}
