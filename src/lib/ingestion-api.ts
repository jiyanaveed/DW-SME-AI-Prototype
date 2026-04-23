/**
 * Client for backend ingestion (Phase 5A).
 * Uses direct backend URL so submit + refresh always hit the same origin.
 */
import { normalizeIngestionJobFromApi, type IngestionJobDisplay } from "@/lib/ingestion-job-display";

const INGESTION_PATH = "/ingestion";
const INGESTION_JOBS_PATH = "/ingestion-jobs";
const DIRECT_BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL?.trim() || "http://localhost:3001";

function backendUrl(path: string): string {
  return `${DIRECT_BACKEND_URL}${path}`;
}

export type IngestionApiFailure = {
  status: number;
  message: string;
  code?: string;
  ingestion_type?: string;
};

export type IngestionSubmitSuccess = {
  chunkCount: number;
  ingestionType: string;
  requestContract: string;
  job: IngestionJobDisplay;
};

type IngestionBody = Record<string, unknown>;

export async function fetchIngestionJobs(): Promise<IngestionJobDisplay[]> {
  let res: Response;
  try {
    res = await fetch(backendUrl(INGESTION_JOBS_PATH), { cache: "no-store" });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(`Failed to fetch ingestion jobs from ${backendUrl(INGESTION_JOBS_PATH)}: ${msg}`);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = typeof (body as { error?: string }).error === "string" ? (body as { error: string }).error : `HTTP ${res.status}`;
    throw new Error(`GET ${backendUrl(INGESTION_JOBS_PATH)} failed: ${msg}`);
  }
  const data = (await res.json()) as unknown;
  if (!Array.isArray(data)) {
    return [];
  }
  return data.map((row) => normalizeIngestionJobFromApi(row as Record<string, unknown>));
}

function mapSubmitResponse(data: Record<string, unknown>): IngestionSubmitSuccess {
  const jobRaw = data.job;
  const job =
    jobRaw && typeof jobRaw === "object" && !Array.isArray(jobRaw)
      ? normalizeIngestionJobFromApi(jobRaw as Record<string, unknown>)
      : ({
          id: "—",
          sourceName: "",
          sourceType: "unknown",
          fileName: "—",
          category: "",
          authority: "",
          status: "complete",
          progress: 100,
          errorMessage: null,
          metadataSummary: null,
          createdAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        } satisfies IngestionJobDisplay);

  return {
    chunkCount: typeof data.chunk_count === "number" ? data.chunk_count : 0,
    ingestionType: typeof data.ingestion_type === "string" ? data.ingestion_type : "",
    requestContract: typeof data.request_contract === "string" ? data.request_contract : "",
    job,
  };
}

function asIngestionApiFailure(res: Response, data: Record<string, unknown>): IngestionApiFailure {
  return {
    status: res.status,
    message: typeof data.error === "string" ? data.error : `Request failed (${res.status})`,
    code: typeof data.code === "string" ? data.code : undefined,
    ingestion_type: typeof data.ingestion_type === "string" ? data.ingestion_type : undefined,
  };
}

export async function submitIngestion(body: IngestionBody): Promise<IngestionSubmitSuccess> {
  const res = await fetch(backendUrl(INGESTION_PATH), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    throw asIngestionApiFailure(res, data);
  }

  return mapSubmitResponse(data);
}

/**
 * PDF only: multipart/form-data to Express (bypasses Next.js). Field names must match
 * `uploadPdf.single("pdf_file")` — required parts include `type=pdf`, `name`, `category`,
 * `authority_level`, `priority`, and file field `pdf_file`.
 */
export async function submitPdfIngestion(formData: FormData): Promise<IngestionSubmitSuccess> {
  const res = await fetch(backendUrl(INGESTION_PATH), {
    method: "POST",
    body: formData,
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw asIngestionApiFailure(res, data);
  }
  return mapSubmitResponse(data);
}

export function isValidGovernedUrl(input: string): boolean {
  const s = input.trim();
  if (!s) return false;
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}
