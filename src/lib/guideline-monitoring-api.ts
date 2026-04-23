import type { GuidelineUpdateRecord, MonitoredGuidelineSource } from "@/data/mocks/guidelines";

const BASE = process.env.NEXT_PUBLIC_BACKEND_URL?.trim() || "http://localhost:3001";

function url(path: string) {
  return `${BASE}/guideline-monitoring${path}`;
}

/** Turn infra/pg errors into actionable copy for local dev. */
function humanizeApiError(raw: string): string {
  const msg = raw.trim() || "Request failed";
  const lower = msg.toLowerCase();
  if (
    lower.includes("circuit breaker") ||
    lower.includes("database credentials") ||
    lower.includes("password authentication failed") ||
    lower.includes("econnrefused") ||
    lower.includes("connection refused") ||
    lower.includes("getaddrinfo") ||
    lower.includes("timeout") ||
    lower.includes("could not connect") ||
    lower.includes("self signed certificate")
  ) {
    return [
      "The API could not reach PostgreSQL (Supabase/Postgres).",
      "Fix: set a valid SUPABASE_DB_URL in backend/.env (Project Settings → Database → connection string),",
      "restart the backend (e.g. npm run dev in /backend), and ensure the DB project is not paused.",
      `Details: ${msg}`,
    ].join(" ");
  }
  return msg;
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url(path), { ...init, cache: "no-store" });
  const text = await res.text();
  if (!res.ok) {
    let msg = text;
    try {
      const j = JSON.parse(text) as { error?: string };
      if (typeof j.error === "string" && j.error) msg = j.error;
    } catch {
      /* use raw text */
    }
    throw new Error(humanizeApiError(msg));
  }
  if (!text) return {} as T;
  return JSON.parse(text) as T;
}

export type ApiMonitoredSource = {
  id: string;
  source_name: string;
  organization: string;
  source_url: string;
  specialty_tags: string[];
  refresh_schedule: string;
  timezone: string;
  auto_ingest_on_change: boolean;
  active: boolean;
  last_checked_at: string | null;
  next_refresh_at: string | null;
};

export function mapApiSourceToView(s: ApiMonitoredSource): MonitoredGuidelineSource {
  const monitoring_status = s.active ? ("active" as const) : ("paused" as const);
  const last = s.last_checked_at ? new Date(s.last_checked_at).toISOString() : new Date().toISOString();
  const next = s.next_refresh_at ? new Date(s.next_refresh_at).toISOString() : new Date().toISOString();
  return {
    id: s.id,
    source_name: s.source_name,
    organization: s.organization,
    source_url: s.source_url,
    specialty_tags: Array.isArray(s.specialty_tags) ? s.specialty_tags : [],
    monitoring_status,
    refresh_schedule_label: `${s.refresh_schedule} (${s.timezone})`,
    last_checked_at: last,
    next_scheduled_refresh_at: next,
    auto_ingest_on_change: s.auto_ingest_on_change,
    refresh_schedule: s.refresh_schedule,
    timezone: s.timezone,
    active: s.active,
  } satisfies MonitoredGuidelineSource;
}

export type ApiGuidelineUpdate = Record<string, unknown>;

function asBundle(v: unknown): { summary: string; items: string[] } {
  if (v && typeof v === "object" && "summary" in v && "items" in v) {
    const o = v as { summary?: string; items?: unknown };
    return {
      summary: String(o.summary ?? ""),
      items: Array.isArray(o.items) ? o.items.map(String) : [],
    };
  }
  return { summary: "", items: [] };
}

export function mapApiUpdateToView(row: ApiGuidelineUpdate): GuidelineUpdateRecord {
  const topics = Array.isArray(row.impacted_topics) ? (row.impacted_topics as string[]) : [];
  const tags = Array.isArray(row.specialty_tags) ? (row.specialty_tags as string[]) : [];
  const ai = Array.isArray(row.ai_dual_guidance_topics) ? (row.ai_dual_guidance_topics as string[]) : [];
  const eff = row.effective_date ? String(row.effective_date).slice(0, 10) : "";
  const det = row.detected_at ? new Date(String(row.detected_at)).toISOString() : new Date().toISOString();
  const dual = row.show_dual_knowledge_until ? String(row.show_dual_knowledge_until).slice(0, 10) : eff;
  const monitoredName = row.monitored_source_name != null ? String(row.monitored_source_name) : "";

  return {
    id: String(row.id),
    monitoring_source_id: row.monitored_source_id != null ? String(row.monitored_source_id) : "",
    source_name: monitoredName || String(row.organization ?? ""),
    organization: String(row.organization ?? ""),
    source_url: String(row.source_url ?? ""),
    specialty_tags: tags,
    title: String(row.title ?? ""),
    change_type: String(row.change_type ?? "minor_update") as GuidelineUpdateRecord["change_type"],
    severity: (row.severity as GuidelineUpdateRecord["severity"]) ?? "medium",
    effective_date: eff,
    detected_at: det,
    status: (row.status as GuidelineUpdateRecord["status"]) ?? "new",
    summary: String(row.summary ?? ""),
    old_recommendation_summary: String(row.old_recommendation_summary ?? ""),
    new_recommendation_summary: String(row.new_recommendation_summary ?? ""),
    show_dual_knowledge_until: dual,
    recent_update_active: Boolean(row.recent_update_active),
    impacted_topics: topics,
    impacted_mcqs: asBundle(row.impacted_mcqs),
    impacted_explanations: asBundle(row.impacted_explanations),
    impacted_courses: asBundle(row.impacted_courses),
    reviewer_notes: String(row.reviewer_notes ?? ""),
    review_owner: row.review_owner != null ? String(row.review_owner) : null,
    auto_ingest_on_change: Boolean(row.auto_ingest_on_change),
    ingested_to_knowledge_base: Boolean(row.ingested_to_knowledge_base),
    ai_dual_guidance_topics: ai,
  };
}

export async function fetchMonitoredSources(): Promise<MonitoredGuidelineSource[]> {
  const data = await apiJson<{ sources: ApiMonitoredSource[] }>("/sources");
  return (data.sources ?? []).map(mapApiSourceToView);
}

export async function fetchGuidelineUpdates(): Promise<GuidelineUpdateRecord[]> {
  const data = await apiJson<{ updates: ApiGuidelineUpdate[] }>("/updates");
  return (data.updates ?? []).map(mapApiUpdateToView);
}

export async function postMonitoredSource(body: {
  source_name: string;
  organization: string;
  source_url: string;
  specialty_tags: string[];
  refresh_schedule: string;
  timezone: string;
  auto_ingest_on_change: boolean;
  active: boolean;
}): Promise<MonitoredGuidelineSource> {
  const data = await apiJson<{ source: ApiMonitoredSource }>("/sources", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return mapApiSourceToView(data.source);
}

export async function patchMonitoredSource(
  id: string,
  body: Partial<{
    source_name: string;
    organization: string;
    source_url: string;
    specialty_tags: string[];
    refresh_schedule: string;
    timezone: string;
    auto_ingest_on_change: boolean;
    active: boolean;
  }>
): Promise<MonitoredGuidelineSource> {
  const data = await apiJson<{ source: ApiMonitoredSource }>(`/sources/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return mapApiSourceToView(data.source);
}

export async function deleteMonitoredSource(id: string): Promise<void> {
  await apiJson<{ ok?: boolean }>(`/sources/${encodeURIComponent(id)}`, { method: "DELETE" });
}

function mapUpdatePatchToApi(patch: Partial<GuidelineUpdateRecord>): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if (patch.status !== undefined) body.status = patch.status;
  if (patch.summary !== undefined) body.summary = patch.summary;
  if (patch.reviewer_notes !== undefined) body.reviewer_notes = patch.reviewer_notes;
  if (patch.review_owner !== undefined) body.review_owner = patch.review_owner;
  if (patch.ingested_to_knowledge_base !== undefined) body.ingested_to_knowledge_base = patch.ingested_to_knowledge_base;
  if (patch.recent_update_active !== undefined) body.recent_update_active = patch.recent_update_active;
  if (patch.old_recommendation_summary !== undefined) body.old_recommendation_summary = patch.old_recommendation_summary;
  if (patch.new_recommendation_summary !== undefined) body.new_recommendation_summary = patch.new_recommendation_summary;
  return body;
}

export async function patchGuidelineUpdateApi(
  id: string,
  patch: Partial<GuidelineUpdateRecord>
): Promise<GuidelineUpdateRecord> {
  const data = await apiJson<{ update: ApiGuidelineUpdate }>(`/updates/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mapUpdatePatchToApi(patch)),
  });
  return mapApiUpdateToView(data.update);
}
