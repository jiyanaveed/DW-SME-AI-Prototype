Here is a code-derived backend contract. Findings are from the repo under src/ (and root package.json patterns only where relevant).
1. API ENDPOINTS REQUIRED
Used in code: none.
There is no fetch, no axios, no string /api/ usage under src/ (searched).
There is no src/app/api/ route directory (no Next.js Route Handlers in this codebase).
The UI does not reference HTTP methods or URL paths anywhere.
Implied operations (not HTTP): all server-shaped behavior is expressed as React context methods on PlatformDataProvider (src/context/platform-data-context.tsx) and synchronous/static mock imports. There is no canonical REST path or method defined in the repository.
Logical operation (from code)	Defined as	Primary consumers
Read/update platform snapshot	usePlatformData() state + seed mocks	Dashboard, registry, upload, console, logs, governance
Run governed RAG	runGovernedQuery(input)	ai-knowledge-console-view.tsx
Submit ingestion	addIngestionSubmission(payload)	upload-ingestion-view.tsx
Patch source row	updateSource(id, patch)	source-registry-view.tsx
Toggle source active	toggleSourceActive(id)	source-registry-view.tsx, source-activation-panel.tsx
Patch governance	setGovernance(patch), resetGovernance()	governance-settings-view.tsx, governance-status-card.tsx (read-only card uses governance only)
2. REQUEST STRUCTURES
All of the following are exact TypeScript shapes from the code that would need a backend equivalent if persistence/network were added.
2.1 GovernedQueryInput → runGovernedQuery
Source: src/lib/governed-query.ts (export type GovernedQueryInput)
Where built: src/components/ai-knowledge/ai-knowledge-console-view.tsx — handleRun passes these fields from form state. Filter option lists come from mockFilterOptions in src/data/mocks/ai-console.ts (string values, not IDs).
2.2 IngestionSubmissionPayload → addIngestionSubmission
Source: src/lib/map-ingestion-submission.ts
Where built: src/components/upload-ingestion/upload-ingestion-view.tsx → handleQueueSubmit.
Not sent to context (local state only): adminNotes, specialHandling in the same file are not included in IngestionSubmissionPayload.
2.3 Partial<MockSourceRow> → updateSource
Source: src/components/source-registry/source-registry-view.tsx — only these patches are used:
{ authorityLevel: AuthorityLevel } where AuthorityLevel is "Highest" | "High" | "Medium" | "Low" (src/data/mocks/sources.ts)
{ retrievalPriority: number } — from select options 1..5
2.4 string (source id) → toggleSourceActive
No body; id only.
2.5 Partial<GovernanceState> → setGovernance
Source: src/data/mocks/governance.ts — GovernanceState:
setGovernance in platform-data-context.tsx merges nested objects (categoryRetrievalEnabled, authorityWeights replaced as full array when provided, retrievalPolicy shallow merge).
Where used: src/components/governance/governance-settings-view.tsx (reads/writes via context).
3. RESPONSE STRUCTURES
3.1 runGovernedQuery → Promise<MockAiConsoleOutput>
Source: src/data/mocks/ai-console.ts — MockAiConsoleOutput:
Produced by: finalizeGovernedConsoleOutput in src/lib/governed-query.ts after generateMockRagOutput(input).
3.2 Side effect: new query log row
Not returned to caller; appended to queryLogs in context via buildQueryLogFromRun (src/lib/governed-query.ts) → MockQueryLog (src/data/mocks/query-logs.ts):
3.3 addIngestionSubmission — UI expects new list items
Context prepends:
MockSourceRow from buildSourceFromSubmission (src/lib/map-ingestion-submission.ts)
MockIngestionJob from buildJobFromSubmission
MockSourceRow fields (src/data/mocks/sources.ts): id, name, category, authorityLevel, retrievalPriority, status, version, examTags, ingestionStatus (new rows get ingestionStatus: "queued").
MockIngestionJob fields (src/data/mocks/ingestion-jobs.ts): id, fileName, category, authority, status, progress, updatedAt (new jobs: status: "queued", progress: 0).
3.4 Dashboard KPIs (derived in memory)
Source: computeDashboardKpis in platform-data-context.tsx returns MockDashboardKpi[] (src/data/mocks/dashboard.ts): { id, label, value, hint, delta } with ids activeSources | queriesToday | pendingIngestion | verificationQueue | guidelineAlerts.
4. DATA MODELS (UI VIEW)
Types below are what components and context actually use.
Note: src/lib/types/entities.ts defines SourceRecord, DocumentRecord, QueryRecord, LogRecord — these are not imported anywhere else in src/; the running UI is built on Mock* types and governance mocks.
Entity (UI)	Type / file	Fields (as in code)
Source (registry / RAG)	MockSourceRow — sources.ts	id, name, category, authorityLevel, retrievalPriority, status, version, examTags, ingestionStatus
Ingestion job	MockIngestionJob — ingestion-jobs.ts	id, fileName, category, authority, status, progress, updatedAt
Query log	MockQueryLog — query-logs.ts	top-level + detail.* as in §3.2
Activity feed	MockActivity — dashboard.ts	id, timeLabel, title, detail?, type
Dashboard KPI	MockDashboardKpi — dashboard.ts	id, label, value, hint, delta
Governance	GovernanceState — governance.ts	see §2.5; includes MockAuthorityWeight, MockRetrievalPolicy
AI console output	MockAiConsoleOutput — ai-console.ts	see §3.1
Citation	GovernedCitation — ai-console.ts	id, text, tier
Exam intelligence (module)	multiple exports — exam-intelligence.ts	metrics, series {label,value}, topic {area,pct}, datasets MockExamDataset, etc.
MCQ verification	MockMcqVerificationItem — mcq-verification.ts	includes nested detail with fullQuestion, keys, evidenceSources[], suggestedCorrection, reviewNotes
Guideline monitoring	MockGuidelineRecord — guidelines.ts	includes feed and impact nested objects per file
Alert (briefing / mission)	MockAlert — dashboard.ts	id, severity, title, detail
Ingestion pipeline steps	MockIngestionStep — dashboard.ts	id, label, state
Analytics stat	inline in analytics/page.tsx	label, value, hint, delta
Chunks / documents: no dedicated Chunk or Document type is used in UI components; logs use scalar chunksRetrieved and sourcesUsed metadata only.
5. MOCK / HARDCODED DATA
Asset	File	Used by (examples)	Backend replacement
mockSources	data/mocks/sources.ts	PlatformDataProvider seed	Persistent source catalog
mockIngestionJobs	data/mocks/ingestion-jobs.ts	context seed, upload panel	Job queue service
mockQueryLogs	data/mocks/query-logs.ts	context seed	Audit / query API
mockActivity, mockDashboardKpis, mockAlerts, mockIngestionPipeline	data/mocks/dashboard.ts	dashboard, briefing, mission bar	Activity + KPI + alerting services
mockFilterOptions, mockDefaultQuestion	data/mocks/ai-console.ts	AI console	Config / metadata API
cloneDefaultGovernance / defaults	data/mocks/governance.ts	context	Governance config store
mockHierarchyTiers, mockMinTierOptions	governance.ts	governance settings view	Policy metadata (partially static OK)
Upload form enums	data/mocks/upload-ingestion.ts	upload view	Same, or server-driven enums
Exam intelligence mocks	data/mocks/exam-intelligence.ts	exam intelligence views + charts	Analytics service
MCQ mocks	data/mocks/mcq-verification.ts	MCQ views	Editorial workflow API
Guideline mocks	data/mocks/guidelines.ts	guideline monitoring	Monitor / diff service
Analytics array	app/(dashboard)/analytics/page.tsx	analytics page	Real aggregates
Role copy, briefing, mission metrics	lib/app-ui-config.ts	dashboard shell components	Optional CMS; currently static
BASE_QUERIES_TODAY, mock RAG text	lib/governed-query.ts	KPI + console	Real usage + LLM pipeline
Session-only behavior (no persistence in code): PlatformDataProvider holds React state; refresh loses changes except what is re-seeded from mocks.
6. STATE DEPENDENCIES
Dashboard (dashboard-home.tsx + children)
usePlatformData(): dashboardKpis, activity, queryLogs
useAppUi(): role → copy via getRoleDashboardCopy, agent order via getAgentOrderForRole
Static: mockAlerts in ai-briefing-panel.tsx, mission-status-bar.tsx; mission metrics from getMissionMetricsForRole in app-ui-config.ts
AI console (ai-knowledge-console-view.tsx)
runGovernedQuery, governance from usePlatformData()
Static defaults: mockFilterOptions, mockDefaultQuestion from ai-console.ts
Source registry (source-registry-view.tsx)
sources, governance, toggleSourceActive, updateSource from usePlatformData()
Static: sourceCategories, sourceStatusesFilter from sources.ts
Query logs (query-logs-view.tsx)
queryLogs from usePlatformData()
Also tied to same context:
Upload / ingestion: addIngestionSubmission, ingestionJobs
Governance settings: governance, setGovernance, resetGovernance
Governance status card / source activation panel: governance, sources, toggleSourceActive
Not using PlatformDataProvider (mock import only):
Exam intelligence — exam-intelligence-view.tsx + charts import exam-intelligence.ts directly
MCQ verification — mcq-verification-view.tsx imports mcq-verification.ts
Guideline monitoring — guideline-monitoring-view.tsx imports guidelines.ts
Analytics — inline mock in analytics/page.tsx
7. MISSING BACKEND PIECES
To make the current UI fully backed by services (without changing UX), a backend would need to implement everything now simulated:
Source registry — list sources; update authorityLevel, retrievalPriority; toggle active/inactive; (UI has non-functional Edit / Reindex / View buttons with no handlers — no contract in code beyond labels)
Ingestion — accept submission equivalent to IngestionSubmissionPayload (+ optional file/blob storage for real uploads); expose job list with fields of MockIngestionJob; drive ingestionStatus on sources
Governed RAG — accept GovernedQueryInput; return structure equivalent to MockAiConsoleOutput; enforce governance rules as in governance-retrieval.ts / finalizeGovernedConsoleOutput
Query audit logs — persist and list MockQueryLog rows; append on each run (as buildQueryLogFromRun does)
Governance configuration — load/save GovernanceState (or equivalent) across sessions
Dashboard KPIs — compute activeSources, pendingIngestion, queriesToday (+ static KPIs verificationQueue, guidelineAlerts still mock-derived in mockDashboardKpis except the three overridden in context)
Activity stream — MockActivity[] (context prepends on ingest + query; seed is mock)
Alerts / briefing — mockAlerts and briefing content are hardcoded (dashboard.ts, app-ui-config.ts)
Exam intelligence — all charts/tables from exam-intelligence.ts
MCQ verification — queue + filters from mcq-verification.ts
Guideline monitoring — records + filters from guidelines.ts
Analytics page — three hardcoded stats in analytics/page.tsx
Auth / users: not modeled; SimulatedRole and ThemeId are client-only (app-ui-context.tsx).
Bottom line: The frontend does not define any HTTP API. The contract is entirely in-memory TypeScript: PlatformDataContextValue, GovernedQueryInput, MockAiConsoleOutput, IngestionSubmissionPayload, GovernanceState, and the various Mock* record types under src/data/mocks/. Any REST/GraphQL mapping is outside what this repository specifies.