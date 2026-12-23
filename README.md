# ChangeRipple

**See the impact before it happens.**

ChangeRipple is an interactive change impact analysis platform frontend built with React, TypeScript, Vite, Tailwind CSS, Motion, React Flow (`@xyflow/react`), Zustand, Recharts, and React Router.

It helps teams understand how changes to policies, documents, requirements, APIs, configs, and software components ripple across connected systems, workflows, and owners.

## Demo Scenario

The app ships with a fictional demonstration workspace (**Acme Education Services**) modeling a student registration policy update (`v2.4 → v3.0`) across 13 connected components covering all 12 node types:

- Source Document, Business Policy, Requirement
- Frontend Application, Backend Service, API Endpoint, Database
- AI Assistant, Infrastructure
- Department, Team, Action Item

All analysis runs, document extraction placeholders (for binary PDF/DOCX), and integration statuses are clearly labeled as demonstration data. TXT, Markdown, JSON, and CSV comparisons perform real client-side line-by-line diffing.

## Routes

| Route | View |
| --- | --- |
| `/` | Product landing page with animated SVG propagation graph |
| `/overview` | Workspace dashboard with live KPIs, charts, and compact graph preview |
| `/analysis` | Change analysis wizard with drag-and-drop upload & 6-stage simulated pipeline |
| `/impact` | Interactive React Flow Impact Explorer with animated Bézier edge particles |
| `/compare` | Side-by-side (synchronized scroll) & unified document diff |
| `/documents` | Document library with list/grid views, version history, and preview |
| `/registry` | Editable component registry and visual relationship editor |
| `/actions` | Drag-and-drop Kanban board and table view synced with dashboard counts |
| `/reports` | Printable executive summary with real JSON & CSV exports |
| `/integrations` | Planned connector catalog (no fake credentials or connected accounts) |
| `/settings` | Theme, motion preferences, layout defaults, and local demo data reset |

## Local Development

```bash
npm install
npm run dev
```

## Verification

```bash
npx tsc -b --noEmit
npm run lint
npm run build
node scripts/self-check.mjs
```

## Backend Readiness

Domain models live in `src/types/domain.ts` and API configuration lives in `src/services/apiConfig.ts` (`VITE_API_BASE_URL`, `VITE_DATA_MODE=demo|api`) so a future FastAPI backend can replace `src/services/mockService.ts` without rewriting the UI.
