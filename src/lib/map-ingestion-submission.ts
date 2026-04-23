import type { MockIngestionJob } from "@/data/mocks/ingestion-jobs";
import { sourceCategoryOptions } from "@/data/mocks/upload-ingestion";
import type { AuthorityLevel, MockSourceRow, SourceCategory } from "@/data/mocks/sources";

/** Payload from Upload & Ingestion form — plain data for mapping & tests. */
export type IngestionSubmissionPayload = {
  sourceName: string;
  categoryValue: string;
  authority: string;
  priority: string;
  version: string;
  pubDate: string;
  active: boolean;
  examTags: string[];
  courseTags: string[];
  topicTags: string[];
  specialtyLabel: string;
  uploadMethod: "file" | "external";
  fileLabel: string | null;
  externalUrl: string;
  externalDesc: string;
};

function categoryValueToSourceCategory(value: string): SourceCategory {
  const map: Record<string, SourceCategory> = {
    fact_textbook: "Fact",
    guideline: "Guideline",
    internal_dw_sme: "Internal DW-SME",
    behaviour_training: "Behaviour",
  };
  return map[value] ?? "Fact";
}

export function getCategoryLabelForJob(categoryValue: string): string {
  return sourceCategoryOptions.find((o) => o.value === categoryValue)?.label ?? categoryValue;
}

function isAuthorityLevel(v: string): v is AuthorityLevel {
  return v === "Highest" || v === "High" || v === "Medium" || v === "Low";
}

export function buildSourceFromSubmission(payload: IngestionSubmissionPayload, id: string): MockSourceRow {
  const name = payload.sourceName.trim() || "Untitled source";
  const tags = [...payload.examTags, ...payload.courseTags, ...payload.topicTags];
  if (payload.specialtyLabel) tags.push(payload.specialtyLabel);
  const authority: AuthorityLevel = isAuthorityLevel(payload.authority) ? payload.authority : "Medium";
  const pr = Number.parseInt(payload.priority, 10);
  const retrievalPriority = Number.isFinite(pr) && pr >= 1 && pr <= 5 ? pr : 3;

  return {
    id,
    name,
    category: categoryValueToSourceCategory(payload.categoryValue),
    authorityLevel: authority,
    retrievalPriority,
    status: payload.active ? "active" : "inactive",
    version: payload.version.trim() || "—",
    examTags: tags.length > 0 ? tags : ["unspecified"],
    ingestionStatus: "queued",
  };
}

export function buildJobFromSubmission(
  payload: IngestionSubmissionPayload,
  jobId: string,
  updatedAt: string
): MockIngestionJob {
  const categoryLabel = getCategoryLabelForJob(payload.categoryValue);
  let fileName: string;
  if (payload.uploadMethod === "file") {
    fileName = payload.fileLabel?.trim() || "document.pdf";
  } else {
    const url = payload.externalUrl.trim();
    fileName = url ? `External: ${url.length > 48 ? `${url.slice(0, 45)}…` : url}` : "External source (no URL)";
  }

  return {
    id: jobId,
    sourceName: payload.sourceName.trim() || fileName,
    sourceType: payload.uploadMethod === "external" ? "url" : "pdf",
    fileName,
    category: categoryLabel,
    authority: payload.authority,
    status: "queued",
    progress: 0,
    errorMessage: null,
    metadataSummary: null,
    createdAt: updatedAt,
    completedAt: null,
    updatedAt,
  };
}

export function newClientId(prefix: string): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
