import path from "path";

import dotenv from "dotenv";

/** Always load backend/.env (not cwd), so `npm` from repo root still picks up DB settings. */
const BACKEND_ENV_PATH = path.resolve(__dirname, "../../.env");
dotenv.config({ path: BACKEND_ENV_PATH, override: true });

const mb = (n: number) => n * 1024 * 1024;

/**
 * Trim + Supabase pooler fixes. Do not append sslmode= here (conflicts with Pool `ssl` in `db/client.ts`).
 * Transaction pooler (port 6543) requires `pgbouncer=true` for node-pg / PgBouncer compatibility.
 */
function normalizeDatabaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase();
    const port = u.port || (u.protocol === "postgresql:" ? "5432" : "");
    if (host.includes("pooler.supabase.com") && port === "6543" && !u.searchParams.has("pgbouncer")) {
      u.searchParams.set("pgbouncer", "true");
    }
    return u.toString();
  } catch {
    return trimmed;
  }
}

function resolveDatabaseUrl(): { url: string; source: string } {
  const a = process.env.SUPABASE_DB_URL?.trim();
  if (a) return { url: normalizeDatabaseUrl(a), source: "SUPABASE_DB_URL" };
  const b = process.env.SUPABASE_DATABASE_URL?.trim();
  if (b) return { url: normalizeDatabaseUrl(b), source: "SUPABASE_DATABASE_URL" };
  const c = process.env.DATABASE_URL?.trim();
  if (c) return { url: normalizeDatabaseUrl(c), source: "DATABASE_URL" };
  return { url: "", source: "none" };
}

const resolvedDb = resolveDatabaseUrl();

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number.parseInt(process.env.PORT ?? "3001", 10),
  /** Effective Postgres URL (SUPABASE_DB_URL → SUPABASE_DATABASE_URL → DATABASE_URL). */
  supabaseDbUrl: resolvedDb.url,
  /** Which env key provided the URL (for logs only). */
  databaseUrlSource: resolvedDb.source,
  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  /** Max decoded PDF bytes for `pdf_base64` ingestion (default 100 MiB). */
  pdfMaxBytes: Number.parseInt(process.env.PDF_MAX_BYTES ?? String(mb(100)), 10),
  /** Max accepted chars for text ingestion payload (default 1,000,000 chars). */
  textMaxChars: Number.parseInt(process.env.TEXT_MAX_CHARS ?? "1000000", 10),
  /** Minimum normalized chars for meaningful text ingestion (default 40 chars). */
  textMinChars: Number.parseInt(process.env.TEXT_MIN_CHARS ?? "40", 10),
  /** pg Pool max connections (default 15; tune for ingestion + query concurrency). */
  pgPoolMax: Number.parseInt(process.env.PG_POOL_MAX ?? "15", 10),
  /** Initial connection timeout for pg Pool (ms). Remote Supabase often needs >10s on slow networks. */
  pgConnectionTimeoutMs: Number.parseInt(process.env.PG_CONNECTION_TIMEOUT_MS ?? "20000", 10),
  /** Rows per INSERT batch for chunk persistence (default 50). */
  ingestionChunkInsertBatchSize: Number.parseInt(process.env.INGESTION_CHUNK_INSERT_BATCH_SIZE ?? "50", 10),
  /** OpenAI embeddings API: inputs per request (default 100; max model-dependent). */
  embeddingApiBatchSize: Number.parseInt(process.env.EMBEDDING_API_BATCH_SIZE ?? "100", 10),
  /**
   * Per-transaction statement timeout for ingestion chunk writes (ms).
   * Large textbooks need headroom; tune via DB server if still hitting limits.
   */
  ingestionTxStatementTimeoutMs: Number.parseInt(
    process.env.INGESTION_TX_STATEMENT_TIMEOUT_MS ?? "900000",
    10
  ),
} as const;
