/**
 * Guideline Monitoring — shared types and client-side helpers.
 * Monitored sources and update rows are loaded from the backend (`/guideline-monitoring/*`).
 *
 * Dual-knowledge: `show_dual_knowledge_until` = effective_date + 1 year (see `src/lib/guideline-dual-knowledge.ts`).
 */

export type GuidelineSeverity = "low" | "medium" | "high" | "critical";

/** Admin workflow — matches SECTION 7 */
export type GuidelineWorkflowStatus =
  | "new"
  | "under_review"
  | "acknowledged"
  | "sent_content_review"
  | "ready_ingestion"
  | "ingested"
  | "archived";

export type GuidelineChangeType =
  | "major_revision"
  | "clinical_target_change"
  | "minor_update"
  | "editorial"
  | "no_material_change";

export type MonitoredSourceMonitoringStatus = "active" | "paused" | "error";

/** Watched URL / organization — not generic bulk ingestion. */
export type MonitoredGuidelineSource = {
  id: string;
  source_name: string;
  organization: string;
  source_url: string;
  specialty_tags: string[];
  monitoring_status: MonitoredSourceMonitoringStatus;
  /** e.g. "Daily 4:00 AM (Europe/London)" — conceptual schedule */
  refresh_schedule_label: string;
  last_checked_at: string;
  next_scheduled_refresh_at: string;
  auto_ingest_on_change: boolean;
  /** Raw fields from API (optional — used in add/edit form) */
  refresh_schedule?: string;
  timezone?: string;
  active?: boolean;
};

export type ImpactedContentBundle = {
  summary: string;
  items: string[];
};

/**
 * Single detected guideline change record (feed row + review payload).
 * Field names align with implementation checklist (SECTION 4).
 */
export type GuidelineUpdateRecord = {
  id: string;
  monitoring_source_id: string;
  source_name: string;
  organization: string;
  source_url: string;
  specialty_tags: string[];
  title: string;
  change_type: GuidelineChangeType;
  severity: GuidelineSeverity;
  effective_date: string;
  detected_at: string;
  status: GuidelineWorkflowStatus;
  summary: string;
  old_recommendation_summary: string;
  new_recommendation_summary: string;
  show_dual_knowledge_until: string;
  /** Stored flag; UI also verifies against dates */
  recent_update_active: boolean;
  impacted_topics: string[];
  impacted_mcqs: ImpactedContentBundle;
  impacted_explanations: ImpactedContentBundle;
  impacted_courses: ImpactedContentBundle;
  reviewer_notes: string;
  review_owner: string | null;
  auto_ingest_on_change: boolean;
  ingested_to_knowledge_base: boolean;
  /** Topics/cards where AI Assistant should surface dual-guidance when window active */
  ai_dual_guidance_topics: string[];
};

function bundleCount(b: ImpactedContentBundle): number {
  return b.items.length;
}

export function totalImpactedContentCount(r: GuidelineUpdateRecord): number {
  return (
    bundleCount(r.impacted_mcqs) +
    bundleCount(r.impacted_explanations) +
    bundleCount(r.impacted_courses)
  );
}

/** @deprecated Empty — data comes from API */
export const mockGuidelineUpdateRecords: GuidelineUpdateRecord[] = [];

/** @deprecated Empty — data comes from API */
export const mockGuidelineRecords = mockGuidelineUpdateRecords;

export const guidelineMonitoringFilterOptions = {
  specialties: [
    { value: "all", label: "All specialties / topics" },
    { value: "cardio", label: "Cardiovascular" },
    { value: "htn", label: "Hypertension" },
    { value: "diabetes", label: "Diabetes & metabolic" },
    { value: "global", label: "Global / WHO" },
  ],
  severities: [
    { value: "all", label: "All severities" },
    { value: "critical", label: "Critical" },
    { value: "high", label: "High" },
    { value: "medium", label: "Medium" },
    { value: "low", label: "Low" },
  ],
  workflowStatuses: [
    { value: "all", label: "All workflow statuses" },
    { value: "new", label: "New" },
    { value: "under_review", label: "Under review" },
    { value: "acknowledged", label: "Acknowledged" },
    { value: "sent_content_review", label: "Sent for content review" },
    { value: "ready_ingestion", label: "Ready for ingestion" },
    { value: "ingested", label: "Ingested" },
    { value: "archived", label: "Archived" },
  ],
  changeTypes: [
    { value: "all", label: "All change types" },
    { value: "major_revision", label: "Major revision" },
    { value: "clinical_target_change", label: "Clinical / target change" },
    { value: "minor_update", label: "Minor update" },
    { value: "editorial", label: "Editorial / wording" },
    { value: "no_material_change", label: "No material change" },
  ],
  dateRanges: [
    { value: "7d", label: "Detected — last 7 days" },
    { value: "30d", label: "Detected — last 30 days" },
    { value: "90d", label: "Detected — last 90 days" },
    { value: "ytd", label: "Detected — year to date" },
    { value: "all", label: "All dates" },
  ],
  dualWindow: [
    { value: "all", label: "Dual-guidance window" },
    { value: "active", label: "Active (within 1 year)" },
    { value: "ended", label: "Ended (>1 year)" },
  ],
} as const;

export function guidelineUpdateRecordInDateRange(
  record: GuidelineUpdateRecord,
  range: "7d" | "30d" | "90d" | "ytd" | "all"
): boolean {
  if (range === "all") return true;
  const raw = record.detected_at;
  const u = new Date(raw);
  if (Number.isNaN(u.getTime())) return true;
  const now = new Date();
  const ms = now.getTime() - u.getTime();
  const days = ms / (86400 * 1000);
  switch (range) {
    case "7d":
      return days <= 7;
    case "30d":
      return days <= 30;
    case "90d":
      return days <= 90;
    case "ytd":
      return u.getUTCFullYear() === now.getUTCFullYear();
    default:
      return true;
  }
}

export function changeTypeLabel(t: GuidelineChangeType): string {
  const map: Record<GuidelineChangeType, string> = {
    major_revision: "Major revision",
    clinical_target_change: "Clinical / target change",
    minor_update: "Minor update",
    editorial: "Editorial / wording",
    no_material_change: "No material change",
  };
  return map[t] ?? t;
}

export function workflowStatusLabel(s: GuidelineWorkflowStatus): string {
  const map: Record<GuidelineWorkflowStatus, string> = {
    new: "New",
    under_review: "Under review",
    acknowledged: "Acknowledged",
    sent_content_review: "Sent for content review",
    ready_ingestion: "Ready for ingestion",
    ingested: "Ingested",
    archived: "Archived",
  };
  return map[s] ?? s;
}

export function severityLabel(s: GuidelineSeverity): string {
  switch (s) {
    case "critical":
      return "Critical";
    case "high":
      return "High";
    case "medium":
      return "Medium";
    case "low":
      return "Low";
    default:
      return s;
  }
}

/** @deprecated Use GuidelineUpdateRecord */
export type MockGuidelineRecord = GuidelineUpdateRecord;
