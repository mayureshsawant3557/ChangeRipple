/**
 * Centralized API configuration for future FastAPI integration.
 * Today the app runs strictly in local demonstration mode.
 */
export const API_CONFIG = {
  baseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:8000/api/v1',
  mode: ((import.meta.env.VITE_DATA_MODE as string | undefined) === 'api' ? 'api' : 'demo') as 'demo' | 'api',
  timeoutMs: 15_000,
  endpoints: {
    workspaces: '/workspaces',
    documents: '/documents',
    components: '/components',
    dependencies: '/dependencies',
    analyses: '/analyses',
    actionItems: '/action-items',
    reports: '/reports',
    integrations: '/integrations',
  },
} as const;

export function isDemoMode(): boolean {
  return API_CONFIG.mode === 'demo';
}
