/**
 * Normalized ingestion job row for admin UI (maps backend GET /ingestion-jobs + POST /ingestion responses).
 */

export type IngestionJobDisplayStatus = "queued" | "processing" | "complete" | "failed";

export type IngestionJobDisplay = {
  id: string;
  sourceName: string;
  sourceType: "pdf" | "url" | "text" | "unknown";
  fileName: string;
  category: string;
  authority: string;
  status: IngestionJobDisplayStatus;
  progress: number;
  errorMessage: string | null;
  metadataSummary: Record<string, unknown> | null;
  createdAt: string;
  completedAt: string | null;
  updatedAt: string;
};

function mapBackendStatus(raw: string): IngestionJobDisplayStatus {
  if (raw === "completed") return "complete";
  if (raw === "queued" || raw === "processing" || raw === "failed" || raw === "complete") {
    return raw;
  }
  return "queued";
}

function pickUpdatedAt(raw: Record<string, unknown>): string {
  const v = raw.updated_at ?? raw.updatedAt;
  if (typeof v === "string" && v) return v;
  if (v instanceof Date) return v.toISOString();
  return new Date().toISOString();
}

function pickIso(raw: unknown): string | null {
  if (typeof raw === "string" && raw) return raw;
  if (raw instanceof Date) return raw.toISOString();
  return null;
}

function mapSourceType(raw: unknown): IngestionJobDisplay["sourceType"] {
  if (raw === "pdf" || raw === "url" || raw === "text") return raw;
  return "unknown";
}

/** Normalize a row from the Express/pg JSON payload (snake_case fields). */
export function normalizeIngestionJobFromApi(raw: Record<string, unknown>): IngestionJobDisplay {
  const id = typeof raw.id === "string" ? raw.id : String(raw.id ?? "");
  const fileName =
    typeof raw.file_name === "string"
      ? raw.file_name
      : typeof raw.fileName === "string"
        ? raw.fileName
        : "—";
  const category = typeof raw.category === "string" ? raw.category : "";
  const authority = typeof raw.authority === "string" ? raw.authority : "";
  const progress = typeof raw.progress === "number" && Number.isFinite(raw.progress) ? raw.progress : 0;
  const status = mapBackendStatus(typeof raw.status === "string" ? raw.status : "queued");
  const sourceName =
    typeof raw.source_name === "string"
      ? raw.source_name
      : typeof raw.sourceName === "string"
        ? raw.sourceName
        : "";
  const sourceType = mapSourceType(raw.source_type ?? raw.sourceType);
  const createdAt = pickIso(raw.created_at ?? raw.createdAt) ?? new Date().toISOString();
  const completedAt = pickIso(raw.completed_at ?? raw.completedAt);
  const errorMessage =
    typeof raw.error_message === "string"
      ? raw.error_message
      : typeof raw.errorMessage === "string"
        ? raw.errorMessage
        : null;
  const metadataSummary =
    raw.metadata_summary && typeof raw.metadata_summary === "object" && !Array.isArray(raw.metadata_summary)
      ? (raw.metadata_summary as Record<string, unknown>)
      : raw.metadataSummary && typeof raw.metadataSummary === "object" && !Array.isArray(raw.metadataSummary)
        ? (raw.metadataSummary as Record<string, unknown>)
        : null;
  return {
    id,
    sourceName,
    sourceType,
    fileName,
    category,
    authority,
    status,
    progress,
    errorMessage,
    metadataSummary,
    createdAt,
    completedAt,
    updatedAt: pickUpdatedAt(raw),
  };
}
