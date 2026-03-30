# DW-SME AI Knowledge Platform — Project Memory

This document is the **living project memory**: product intent, architecture, major UI work, file locations, and operational notes. Update it when behavior or structure changes meaningfully.

---

## 1. What this project is

- **Name (package):** `dw-sme-ai-platform`
- **Purpose:** A **governed RAG-based medical education** prototype — not a casual chatbot. It presents as a **medical AI command deck / mission control**: sources, ingestion, governed queries, audit logs, governance policies, exam intelligence, MCQ verification, guideline monitoring.
- **Data (UI):** Largely **mock / client-side session state** via `PlatformDataProvider`. The **`backend/`** package is a separate **Express + PostgreSQL** API (real schema, services, Phase 3 routes); the Next app does not consume it by default yet (optional `next.config` rewrites can proxy selected paths when both servers run).

---

## 2. Tech stack

| Layer | Choice |
|--------|--------|
| Framework | **Next.js 15.1** (App Router) |
| UI | **React 19** |
| Styling | **Tailwind CSS 3.4** + `globals.css` design tokens |
| Components | shadcn-style primitives (`src/components/ui/`), **CVA**, **clsx** / **tailwind-merge** |
| Icons | **lucide-react** |
| API (separate) | **`backend/`** — **Express**, **pg**, **TypeScript**; default **`PORT=3001`**, **`SUPABASE_DB_URL`** in `backend/.env` |

**Frontend scripts:** `npm run dev` · `npm run build` · `npm run start` · `npm run lint`

**Backend scripts** (from `backend/`): `npm run dev` (nodemon + ts-node) · `npm run build` · `npm start` (compiled `dist/`) · `npm run db:init` · service smoke tests e.g. `npm run test:logging`

---

## 3. Repository layout (high level)

```
src/
  app/                    # App Router: layout, globals.css, route groups
    layout.tsx            # Root layout, html class "dark", metadata (incl. icons)
    (dashboard)/          # All main app pages under shared dashboard layout
  components/
    command-deck/         # Command deck UI (mission bar, agents, briefing, ambient)
    dashboard/            # Dashboard home, metric cards, activity, governance, queries
    layout/               # dashboard-shell, sidebar, header, page-header, nav
    ui/                   # Card, Button, etc.
  config/navigation.ts    # Sidebar nav + titles for current path
  context/platform-data-context.tsx   # Global mock session state
  data/mocks/             # Mock KPIs, activity, alerts, logs, etc.
  lib/                    # governed-query, governance, module-ui tokens, utils
public/                   # Static assets; favicon lives here

backend/                  # DW-SME API (separate Node app)
  src/
    index.ts              # Express app, CORS, JSON, route mounts, error handler
    config/env.ts         # PORT, SUPABASE_DB_URL, etc.
    db/                   # client.ts, schema.sql, init
    routes/               # health, sources, governance, query-logs, ingestion, query
    services/             # source, governance, logging, ingestion, retrieval (+ tests)
    types/                # domain types per area
```

---

## 3.1 Backend API (Phase 3 — reference)

Mounted on **`http://localhost:<PORT>`** (default **3001**). JSON only; no auth in prototype.

| Method | Path | Role |
|--------|------|------|
| GET | `/health` | Liveness |
| GET | `/sources` | List sources |
| PATCH | `/sources/:id` | authority_level, priority, status |
| GET | `/governance` | Config (defaults if empty) |
| PATCH | `/governance` | Upsert authority_weights, retrieval_policy, category_rules |
| GET | `/query-logs` | Newest first |
| POST | `/ingestion` | Text ingestion (name, category, authority_level, priority, file_content) |
| GET | `/ingestion-jobs` | Jobs newest first |
| POST | `/query` | createQuery → retrieveContext (ILIKE) → createQueryLog; returns citations + context |

**Also on backend:** duplicate mount **`/api/sources`** (same router as `/sources`). **`next.config.ts`** may rewrite **`/sources`** and **`/api/sources`** to **`BACKEND_URL`** (default `http://127.0.0.1:3001`) for dev — both Next and backend must be running for that to work.

**Retrieval (Phase 2.5):** Text match via **`ILIKE`** on chunk text, not vector search yet. **Ingestion:** chunks with **`embedding = null`** until Phase 4.

---

## 4. Routes (unchanged by design)

All routes live under `src/app/(dashboard)/` with **`DashboardShell`** + **`PlatformDataProvider`** in the dashboard layout.

| Path | Purpose |
|------|---------|
| `/` | Dashboard (command deck home) |
| `/source-registry` | Knowledge sources CMS |
| `/upload-ingestion` | Controlled intake / pipeline |
| `/ai-knowledge-console` | Governed RAG console |
| `/query-logs` | Query audit trail |
| `/governance-settings` | Policy / governance UI |
| `/exam-intelligence` | Exam analytics scaffold |
| `/mcq-verification` | MCQ review queue |
| `/guideline-monitoring` | Guideline surveillance |
| `/analytics` | Placeholder |
| `/future/*` | Placeholders |

**Constraint:** UI redesigns should **not** change routes or core data flows unless explicitly required.

---

## 5. Command deck UI redesign (visual / UX)

**Goal:** Replace the feel of a generic SaaS dashboard with a **premium medical mission control**: deep navy/obsidian, glass panels, surgical white text, **cyan** primary + **gold** accents, **minimal** neon, subtle motion, status lights.

### 5.1 Global theme

- **`src/app/globals.css`**, **`:root` / `.dark`:** Shared OKLCH tokens for background, foreground, card (semi-transparent), primary (cyan), ring (gold-ish), sidebar, **deck** variables (`--deck-gold`, `--deck-cyan`, `--deck-glass`).
- Utilities: `.deck-bg-grid`, `.deck-panel`, `.deck-panel-hover` (hover uses **plain CSS** — see §7).
- **`src/app/layout.tsx`:** `className="dark"` on `<html>` for consistent dark-mode utilities.
- **`tailwind.config.ts`:** `deck` color keys; `deck-pulse` / `deck-glow` animations.

### 5.2 Shell & chrome

- **`dashboard-shell.tsx`:** Renders **`CommandDeckAmbient`** (fixed grid + soft gradients, performance-light).
- **`app-header.tsx`**, **`app-sidebar.tsx`**, **`sidebar-nav.tsx`:** Glassy borders, active nav with cyan/gold emphasis.
- **`page-header.tsx`:** Eyebrow “DW-SME · Command deck”, left gold accent border.

### 5.3 Shared module styling

- **`src/lib/module-ui.ts`:** `moduleCardClass`, filter bar, table header, mock banners — aligned to glass panels.

### 5.4 Dashboard (`dashboard-home.tsx`)

- **Mission status bar** (`mission-status-bar.tsx`): Mock streak, mastery, focus exam, alerts count, system health, operator profile.
- **Five agent stations** (`agent-station-card.tsx` + `status-light.tsx`):  
  Clinical Tutor → `/ai-knowledge-console` · Evidence Analyst → `/source-registry` · Exam Strategist → `/exam-intelligence` · Verification Guardian → `/mcq-verification` · Guideline Sentinel → `/guideline-monitoring`.  
  Status (idle/active/alert) derived from **existing `dashboardKpis`** where applicable.
- **AI Briefing** (`ai-briefing-panel.tsx`): Guideline alerts, weak areas, recommended actions (mock + `mockAlerts`).
- **Bottom insights** (`command-deck-bottom-insights.tsx`): Topic mastery bars, trend placeholder, suggested actions (mock).
- **Telemetry:** Existing **`ActivityPanel`** + **`RecentQueriesCard`** + **`GovernanceStatusCard`** retained (same data).

### 5.5 Primitives

- **`card.tsx`:** Glass-style card defaults (`bg-card`, blur, shadow).
- **`dashboard-metric-card.tsx`:** Deck styling for module pages that still use KPI tiles.

---

## 6. Data & state (reference)

- **`PlatformDataProvider`** exposes: sources, ingestion jobs, query logs, activity, governance, **`dashboardKpis`**, `runGovernedQuery`, etc.
- **KPI computation** (`computeDashboardKpis` in context): Updates active sources, pending ingestion, queries today from session; other KPIs follow mock seeds until extended.

---

## 7. Build / CSS gotchas (documented)

1. **Tailwind `@apply`:** Do **not** use opacity modifiers on CSS-variable colors in `@apply` (e.g. `bg-card/90`, `hover:border-primary/25`) — PostCSS will error. Use `bg-card` (token already includes alpha) or raw CSS for hover.
2. **`.deck-panel-hover`:** Implemented with **plain CSS** `:hover` for transform and border color to avoid `@apply` limitations.
3. **Stale `.next`:** If you see **`Cannot find module './NNN.js'`** or random 500s on routes, stop dev, run **`rm -rf .next`**, then **`npm run dev`** or **`npm run build`**.

---

## 8. Favicon (important)

- **Use a single source:** **`public/favicon.ico`** for `/favicon.ico`.
- **Do not** add **`src/app/favicon.ico`** alongside it — in App Router, `app/favicon.ico` is a **special metadata route** (webpack-processed) and can conflict with `public/` and cause **500** + missing chunk errors in dev.
- **`layout.tsx`** `metadata.icons.icon` points to `"/favicon.ico"`.
- Replace `public/favicon.ico` with a branded asset when ready; keep the filename or update metadata.

---

## 9. Optional follow-ups

- Per-page **PageHeader** copy tuned to command-deck language (e.g. “Knowledge assets control panel” for Source Registry). Shared eyebrow already says “Command deck.”
- Barrel export `command-deck/index.ts` (not required; imports are direct today).
- Replace placeholder favicon with DW-SME–branded icon.

---

## 9.1 Recent implementation updates

- **Upload & Ingestion (real submit path):** `src/components/upload-ingestion/upload-ingestion-view.tsx` now sends real PDF payload bytes as `pdf_base64` (awaited before POST), alongside existing metadata for `type: "pdf"`. Text and URL flows remain intact.
- **Ingestion status panel copy cleanup:** `src/components/upload-ingestion/ingestion-status-panel.tsx` no longer presents mock/session wording for queue source messaging on the live upload screen path.
- **Query confidence gate (backend):**
  - `backend/src/routes/query.routes.ts` adds similarity gating constants and logic.
  - If top similarity `< 0.72`, API refuses with low-confidence structured response and skips LLM generation.
  - If top similarity is `>= 0.72` and `< 0.80`, response answer appends a moderate-relevance disclaimer.
  - Query audit logging now includes top similarity and refusal status.
- **Retrieval summary enrichment:** `backend/src/types/retrieval.ts` and `backend/src/services/retrieval.service.ts` now expose `top_similarity` in retrieval summary for downstream gating/logging.
- **AI Console real citation rendering path:** `src/context/platform-data-context.tsx` now maps real backend citation fields (`source`, `chapter`, `page`) into display text, carries `confidence`/`refused`, and removes fabricated answer/citation fallback mapping.
- **AI Console rendering behavior:** `src/components/ai-knowledge/ai-knowledge-console-view.tsx` renders refused answers as muted warning style, hides citation block when refused, and shows a disclaimer when confidence is `"moderate"`.

---

## 10. Quick checklist for new contributors

1. **Frontend:** `npm install` → `npm run dev` → http://localhost:3000
2. **Backend:** `cd backend && npm install` → copy/configure **`backend/.env`** (`SUPABASE_DB_URL`, optional `PORT`) → `npm run dev` → API on http://localhost:3001 (or `PORT`)
3. If odd webpack errors: `rm -rf .next` and retry
4. UI tokens: prefer **`globals.css`** + **`module-ui.ts`** + **`deck-*`** utilities for consistency

---

*Last updated: 2026-03-30 — added real PDF submit wiring (`pdf_base64`), backend similarity confidence gate, and AI Console citation mapping/rendering updates.*
