/** Dashboard mock data — UI only, aligned with 03_FRONTEND_STRUCTURE.md (metrics, activity, ingestion, alerts). */

export type DashboardKpiId =
  | "activeSources"
  | "queriesToday"
  | "pendingIngestion"
  | "verificationQueue"
  | "guidelineAlerts";

export type MockDashboardKpi = {
  id: DashboardKpiId;
  label: string;
  value: string;
  hint: string;
  delta: string;
};

export const mockDashboardKpis: MockDashboardKpi[] = [
  {
    id: "activeSources",
    label: "Active Sources",
    value: "12",
    hint: "Approved for governed retrieval",
    delta: "+2 vs prior month",
  },
  {
    id: "queriesToday",
    label: "Queries Today",
    value: "38",
    hint: "UTC day · governed RAG usage",
    delta: "↑ 12% vs yesterday (mock)",
  },
  {
    id: "pendingIngestion",
    label: "Pending Ingestion Jobs",
    value: "3",
    hint: "Queued or processing",
    delta: "Oldest waiting 41 min",
  },
  {
    id: "verificationQueue",
    label: "Verification Queue",
    value: "7",
    hint: "MCQ items · SME review",
    delta: "3 marked high priority",
  },
  {
    id: "guidelineAlerts",
    label: "Guideline Alerts",
    value: "2",
    hint: "Monitored sources with deltas",
    delta: "1 requires action",
  },
];

export type MockActivity = {
  id: string;
  timeLabel: string;
  title: string;
  detail?: string;
  type: "query" | "ingest" | "governance" | "verification" | "guideline";
};

export const mockActivity: MockActivity[] = [
  {
    id: "a1",
    timeLabel: "09:42",
    title: "Query logged with filters",
    detail: "Hypertension first-line therapy — cardiology board context; citations from Guideline + Fact tiers.",
    type: "query",
  },
  {
    id: "a2",
    timeLabel: "08:14",
    title: "Governed retrieval completed",
    detail: "T2DM management overview; 4 sources retrieved, authority ranking applied.",
    type: "query",
  },
  {
    id: "a3",
    timeLabel: "07:01",
    title: "Ingestion job finished",
    detail: "internal_case_vignettes.docx → chunked, embedded, indexed (Internal DW-SME).",
    type: "ingest",
  },
  {
    id: "a4",
    timeLabel: "Yesterday",
    title: "MCQ item assigned for review",
    detail: "Verification queue — citation mismatch flagged against Harrison's Ch. 288.",
    type: "verification",
  },
  {
    id: "a5",
    timeLabel: "Yesterday",
    title: "Guideline monitor detected diff",
    detail: "Society clinical practice guideline §4.2 — compare with ingested snapshot.",
    type: "guideline",
  },
  {
    id: "a6",
    timeLabel: "Mar 20",
    title: "Governance rule updated",
    detail: "Priority tier for Guideline sources adjusted; audit entry created.",
    type: "governance",
  },
];

export type MockIngestionStep = { id: string; label: string; state: "done" | "running" | "idle" };

export const mockIngestionPipeline: MockIngestionStep[] = [
  { id: "s1", label: "Extract & classify", state: "done" },
  { id: "s2", label: "Chunk & embed", state: "running" },
  { id: "s3", label: "Vector store commit", state: "idle" },
];

export type MockAlert = { id: string; severity: "info" | "warning"; title: string; detail: string };

export const mockAlerts: MockAlert[] = [
  {
    id: "al1",
    severity: "warning",
    title: "Guideline diff pending review",
    detail: "Society clinical practice guideline — section 4.2 changed vs ingested copy.",
  },
  {
    id: "al2",
    severity: "info",
    title: "MCQ verification backlog",
    detail: "3 items awaiting SME sign-off in MCQ Verification queue.",
  },
];
