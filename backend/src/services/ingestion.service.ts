import { dbPool } from "../db/client";
import { env } from "../config/env";
import type {
  ChunkRecord,
  CreateIngestionInput,
  CreateIngestionResult,
  DocumentRecord,
  IngestionJobRecord,
  ParsedIngestionPayload,
  StructuredIngestionChunk,
} from "../types/ingestion";
import type { SourceRecord } from "../types/source";
import { embedBatch } from "./embeddings.service";
import { IngestionResolutionError } from "./ingestion-errors";

export { IngestionResolutionError } from "./ingestion-errors";

/**
 * Maps validated universal payloads to plain text for createIngestion (text + legacy only).
 *
 * PDF and URL are handled in route-level pipelines with structured chunks.
 */
export async function resolveIngestionPlainText(payload: ParsedIngestionPayload): Promise<string> {
  switch (payload.type) {
    case "text":
      return normalizeAndValidateTextPayload(payload.text);
    case "url":
      throw new IngestionResolutionError(
        "INGESTION_URL_USE_ROUTE",
        "URL payloads must be processed via the URL extraction ingestion path.",
        500
      );
    case "pdf":
      throw new IngestionResolutionError(
        "INGESTION_PDF_USE_ROUTE",
        "PDF payloads must be processed via multipart/form-data (field pdf_file) or the JSON pdf_base64 route handler.",
        500
      );
    default: {
      const _exhaustive: never = payload;
      return _exhaustive;
    }
  }
}

const SOURCE_RETURN =
  "id, name, category, authority_level, priority, status, version, tags, ingestion_status, created_at";
const JOB_RETURN =
  "id, source_id, source_name, source_type, file_name, category, authority, status, progress, error_message, metadata_summary, started_at, completed_at, created_at, updated_at";
const DOC_RETURN = "id, source_id, file_url, content_text, ingestion_status, created_at";
const CHUNK_RETURN = `id, document_id, "text", embedding, metadata, created_at`;

/** Rough chars per token for local splitting (no tokenizer). */
const MAX_CHUNK_CHARS = 500 * 4;
const MIN_TEXT_CHUNK_CHARS = 260;
/** Controlled bulk insert size to keep Postgres stable on textbook-scale PDFs. */
const CHUNK_INSERT_BATCH_SIZE = 50;

function normalizeTextForIngestion(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeTextLineWise(raw: string): string {
  return normalizeTextForIngestion(
    raw
      .split("\n")
      .map((line) => line.trim())
      .join("\n")
  );
}

function normalizeAndValidateTextPayload(raw: string): string {
  const normalized = normalizeTextLineWise(raw);
  if (!normalized) {
    throw new IngestionResolutionError(
      "INGESTION_TEXT_EMPTY",
      "Text ingestion payload is empty after normalization.",
      422
    );
  }
  if (normalized.length < env.textMinChars) {
    throw new IngestionResolutionError(
      "INGESTION_TEXT_TOO_SHORT",
      `Text ingestion payload is too short after normalization (min ${env.textMinChars} characters).`,
      422
    );
  }
  if (normalized.length > env.textMaxChars) {
    throw new IngestionResolutionError(
      "INGESTION_TEXT_TOO_LARGE",
      `Text ingestion payload exceeds ${env.textMaxChars} characters (TEXT_MAX_CHARS).`,
      413
    );
  }
  return normalized;
}

function splitLongParagraph(paragraph: string): string[] {
  if (paragraph.length <= MAX_CHUNK_CHARS) return [paragraph];
  const parts = paragraph.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
  if (parts.length <= 1) {
    const hard: string[] = [];
    for (let i = 0; i < paragraph.length; i += MAX_CHUNK_CHARS) {
      hard.push(paragraph.slice(i, i + MAX_CHUNK_CHARS).trim());
    }
    return hard.filter(Boolean);
  }
  const out: string[] = [];
  let buf = "";
  for (const sentence of parts) {
    const trial = buf ? `${buf} ${sentence}` : sentence;
    if (trial.length > MAX_CHUNK_CHARS && buf) {
      out.push(buf);
      buf = sentence;
    } else {
      buf = trial;
    }
  }
  if (buf) out.push(buf);
  return out;
}

function assertNonEmpty(field: string, label: string): string {
  const v = field?.trim();
  if (!v) {
    throw new Error(`createIngestion: ${label} is required`);
  }
  return v;
}

function assertCreateIngestionInput(input: CreateIngestionInput): void {
  assertNonEmpty(input.name, "name");
  assertNonEmpty(input.category, "category");
  assertNonEmpty(input.authority_level, "authority_level");
  if (!Number.isInteger(input.priority)) {
    throw new Error("createIngestion: priority must be an integer");
  }
  if (typeof input.file_content !== "string") {
    throw new Error("createIngestion: file_content must be a string");
  }
}

let ingestionJobColumnsEnsured = false;
let ingestionJobColumnsEnsuring: Promise<void> | null = null;

async function ensureIngestionJobColumns(): Promise<void> {
  if (ingestionJobColumnsEnsured) return;
  if (!ingestionJobColumnsEnsuring) {
    ingestionJobColumnsEnsuring = (async () => {
      const client = await dbPool.connect();
      try {
        await client.query("BEGIN");
        await client.query("SET LOCAL statement_timeout = 0");
        // Prevent startup from hanging indefinitely if another session is holding locks.
        await client.query("SET LOCAL lock_timeout TO 30000");
        await client.query(`ALTER TABLE ingestion_jobs ADD COLUMN IF NOT EXISTS source_name TEXT`);
        await client.query(`ALTER TABLE ingestion_jobs ADD COLUMN IF NOT EXISTS source_type TEXT`);
        await client.query(`ALTER TABLE ingestion_jobs ADD COLUMN IF NOT EXISTS error_message TEXT`);
        await client.query(
          `ALTER TABLE ingestion_jobs ADD COLUMN IF NOT EXISTS metadata_summary JSONB NOT NULL DEFAULT '{}'::jsonb`
        );
        await client.query(`ALTER TABLE ingestion_jobs ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ`);
        await client.query(`ALTER TABLE ingestion_jobs ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ`);
        await client.query("COMMIT");
        ingestionJobColumnsEnsured = true;
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    })().finally(() => {
      ingestionJobColumnsEnsuring = null;
    });
  }
  await ingestionJobColumnsEnsuring;
}

/** Startup-only schema compatibility ensure (must NOT run in hot request paths). */
export async function initializeIngestionSchema(): Promise<void> {
  try {
    await ensureIngestionJobColumns();
  } catch (e) {
    // If DDL can't run due to lock contention, allow the server to boot.
    // Ingestion endpoints may fail until the schema is eventually fixed.
    console.error("[startup] ingestion schema ensure failed", {
      error: e instanceof Error ? e.message : String(e),
    });
  }
}

/**
 * Split by blank-line paragraphs, then subdivide oversized blocks (~≤500 token chars).
 */
export function chunkTextForIngestion(fullText: string): string[] {
  const normalized = normalizeTextLineWise(fullText);
  if (!normalized) {
    return [];
  }
  const paragraphs = normalized
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const seeded: string[] = [];
  for (const p of paragraphs) {
    const pieces = splitLongParagraph(p);
    for (const piece of pieces) {
      if (piece) seeded.push(piece);
    }
  }

  const merged: string[] = [];
  for (const chunk of seeded) {
    if (merged.length === 0) {
      merged.push(chunk);
      continue;
    }
    const prev = merged[merged.length - 1]!;
    if (prev.length < MIN_TEXT_CHUNK_CHARS && `${prev}\n\n${chunk}`.length <= MAX_CHUNK_CHARS + 300) {
      merged[merged.length - 1] = `${prev}\n\n${chunk}`;
    } else {
      merged.push(chunk);
    }
  }
  return merged.filter((c) => c.trim().length >= 40);
}

function buildStructuredChunks(input: CreateIngestionInput): StructuredIngestionChunk[] {
  if (input.structured_chunks && input.structured_chunks.length > 0) {
    return input.structured_chunks.map((c) => ({
      text: c.text,
      metadata: c.metadata && typeof c.metadata === "object" ? { ...c.metadata } : {},
    }));
  }
  const texts = chunkTextForIngestion(input.file_content);
  return texts.map((text) => ({
    text,
    metadata: {
      source_kind: "text",
      source_input_mode: "pasted_text",
      text_normalization: "trim+whitespace+line_cleanup",
      chunking: "paragraph_blankline_split+sentence_overflow+small_chunk_merge",
    },
  }));
}

function enrichChunkMetadata(
  rawMeta: Record<string, unknown>,
  ctx: {
    sourceId: string;
    documentId: string;
    sourceName: string;
    sourceType: "text" | "url" | "pdf";
    sourceUrl: string | null;
    category: string;
    authorityLevel: string;
    priority: number;
    sourceTags: unknown[];
    ingestionTimestamp: string;
    chunkIndex: number;
    chunkText: string;
  }
): Record<string, unknown> {
  const sourceTitle =
    (typeof rawMeta.page_title === "string" && rawMeta.page_title) ||
    (typeof rawMeta.source_display_name === "string" && rawMeta.source_display_name) ||
    ctx.sourceName;
  const sectionTitle =
    (typeof rawMeta.section_title === "string" && rawMeta.section_title) ||
    (typeof rawMeta.section_heading === "string" && rawMeta.section_heading) ||
    null;
  const host =
    (typeof rawMeta.source_host === "string" && rawMeta.source_host) ||
    (() => {
      if (!ctx.sourceUrl) return null;
      try {
        return new URL(ctx.sourceUrl).hostname.toLowerCase();
      } catch {
        return null;
      }
    })();
  const pageStart = typeof rawMeta.page_start === "number" ? rawMeta.page_start : null;
  const pageEnd = typeof rawMeta.page_end === "number" ? rawMeta.page_end : null;
  const pageSpan = typeof rawMeta.page_span === "number" ? rawMeta.page_span : null;
  const pageNumber =
    typeof rawMeta.page_number === "number" ? rawMeta.page_number : pageStart && pageEnd && pageStart === pageEnd ? pageStart : null;
  const chunkingStrategy =
    (typeof rawMeta.chunking_strategy === "string" && rawMeta.chunking_strategy) ||
    (typeof rawMeta.chunking === "string" && rawMeta.chunking) ||
    null;

  return {
    metadata_schema_version: "v1",
    ...rawMeta,
    source_type: ctx.sourceType,
    source_name: ctx.sourceName,
    source_url: ctx.sourceUrl,
    source_host: host,
    source_title: sourceTitle,
    section_title: sectionTitle,
    page_number: pageNumber,
    page_start: pageStart,
    page_end: pageEnd,
    page_span: pageSpan,
    source_id: ctx.sourceId,
    document_id: ctx.documentId,
    category: ctx.category,
    authority_level: ctx.authorityLevel,
    priority: ctx.priority,
    tags: Array.isArray(ctx.sourceTags) ? ctx.sourceTags : [],
    ingestion_timestamp: ctx.ingestionTimestamp,
    chunk_index: ctx.chunkIndex,
    chunk_char_count: ctx.chunkText.length,
    chunking_strategy: chunkingStrategy,
  };
}

export async function createIngestion(input: CreateIngestionInput): Promise<CreateIngestionResult> {
  assertCreateIngestionInput(input);

  // Build chunks + embeddings before opening a DB transaction.
  // This avoids holding a transaction open while waiting on OpenAI embedding latency.
  const pieces = buildStructuredChunks(input);
  const pieceTexts = pieces.map((p) => p.text);
  console.info("[ingestion:create] chunks_prepared", {
    source_name: input.name,
    source_type: input.source_ingestion_type ?? "text",
    chunk_count: pieceTexts.length,
  });
  let embeddings: number[][] = [];
  if (pieceTexts.length > 0) {
    console.info("[ingestion:create] embedding_started", { chunk_count: pieceTexts.length });
    embeddings = await embedBatch(pieceTexts);
    console.info("[ingestion:create] embedding_completed", { vectors: embeddings.length });
    if (embeddings.length !== pieceTexts.length) {
      throw new Error("createIngestion: embeddings count does not match chunk count");
    }
  }

  const client = await dbPool.connect();
  const chunkBatchSize = Math.max(1, env.ingestionChunkInsertBatchSize);
  try {
    await client.query("BEGIN");
    const txTimeoutMs = Math.max(1, Math.floor(Number(env.ingestionTxStatementTimeoutMs)) || 900_000);
    // SET does not use parameterized placeholders reliably across drivers; value is server-controlled int (ms).
    await client.query(`SET LOCAL statement_timeout TO ${txTimeoutMs}`);

    const { rows: sourceRows } = await client.query<SourceRecord>(
      `INSERT INTO sources (name, category, authority_level, priority, status, version, tags, ingestion_status)
       VALUES ($1, $2, $3, $4, 'active', '', '[]'::jsonb, 'pending')
       RETURNING ${SOURCE_RETURN}`,
      [input.name.trim(), input.category.trim(), input.authority_level.trim(), input.priority]
    );
    const source = sourceRows[0];
    if (!source) {
      throw new Error("createIngestion: source insert returned no row");
    }

    const jobFileLabel = (input.job_file_name ?? input.name).trim();

    const { rows: jobRows } = await client.query<IngestionJobRecord>(
      `INSERT INTO ingestion_jobs (source_id, source_name, source_type, file_name, category, authority, status, progress, error_message, metadata_summary, started_at)
       VALUES ($1::uuid, $2, $3, $4, $5, $6, 'processing', 10, NULL, '{}'::jsonb, now())
       RETURNING ${JOB_RETURN}`,
      [
        source.id,
        source.name,
        input.source_ingestion_type ?? "text",
        jobFileLabel,
        input.category.trim(),
        input.authority_level.trim(),
      ]
    );
    const job = jobRows[0];
    if (!job) {
      throw new Error("createIngestion: ingestion_job insert returned no row");
    }
    console.info("[ingestion:create] job_row_created", { job_id: job.id, source_id: source.id });

    const docUrl = input.document_file_url?.trim() ?? "";

    const { rows: docRows } = await client.query<DocumentRecord>(
      `INSERT INTO documents (source_id, file_url, content_text, ingestion_status)
       VALUES ($1::uuid, $2, $3, 'completed')
       RETURNING ${DOC_RETURN}`,
      [source.id, docUrl, input.file_content]
    );
    const document = docRows[0];
    if (!document) {
      throw new Error("createIngestion: document insert returned no row");
    }

    const chunks: ChunkRecord[] = [];
    const ingestTs =
      document.created_at instanceof Date ? document.created_at.toISOString() : new Date().toISOString();

    const inferredSourceType = input.source_ingestion_type ?? "text";
    const normalizedDocUrl = input.document_file_url?.trim() ?? "";
    const sourceUrl = normalizedDocUrl !== "" ? normalizedDocUrl : null;
    const category = input.category.trim();
    const authorityLevel = input.authority_level.trim();
    const priority = input.priority;
    const sourceTags = Array.isArray(source.tags) ? (source.tags as unknown[]) : [];

    for (let start = 0; start < pieceTexts.length; start += chunkBatchSize) {
      const endExclusive = Math.min(pieceTexts.length, start + chunkBatchSize);
      const batchLen = endExclusive - start;

      const params: unknown[] = [document.id];
      const valuesSql: string[] = [];

      for (let j = 0; j < batchLen; j++) {
        const i = start + j;
        const chunkText = pieceTexts[i]!;
        const embedding = embeddings[i]!;
        const vectorParam = `[${embedding.join(",")}]`;

        const metaJson = JSON.stringify(
          enrichChunkMetadata(pieces[i]?.metadata ?? {}, {
            sourceId: source.id,
            documentId: document.id,
            sourceName: source.name,
            sourceType: inferredSourceType,
            sourceUrl,
            category,
            authorityLevel,
            priority,
            sourceTags,
            ingestionTimestamp: ingestTs,
            chunkIndex: i + 1,
            chunkText,
          })
        );

        // Placeholders: ($1::uuid, $2/$3/$4 for first row, then $5/$6/$7 for second row, ...)
        const textParamIdx = 2 + j * 3;
        const vectorParamIdx = 3 + j * 3;
        const metaParamIdx = 4 + j * 3;
        valuesSql.push(
          `($1::uuid, $${textParamIdx}::text, $${vectorParamIdx}::vector, $${metaParamIdx}::jsonb)`
        );

        params.push(chunkText, vectorParam, metaJson);
      }

      const insertSql = `INSERT INTO chunks (document_id, "text", embedding, metadata)
        VALUES ${valuesSql.join(", ")}
        RETURNING ${CHUNK_RETURN}`;

      const { rows: chunkRows } = await client.query<ChunkRecord>(insertSql, params);
      chunks.push(...chunkRows);

      const progressPct = pieceTexts.length > 0 ? Math.round((endExclusive / pieceTexts.length) * 90 + 10) : 100;
      console.info("[ingestion:create] db_batch_insert_progress", {
        job_id: job.id,
        inserted_chunks: endExclusive,
        total_chunks: pieceTexts.length,
        progress: progressPct,
      });
      await client.query(
        `UPDATE ingestion_jobs SET progress = $1, updated_at = now() WHERE id = $2::uuid`,
        [progressPct, job.id]
      );
    }

    const { rows: updatedJobRows } = await client.query<IngestionJobRecord>(
      `UPDATE ingestion_jobs
       SET status = 'completed', progress = 100, error_message = NULL, completed_at = now(), updated_at = now()
       WHERE id = $1::uuid
       RETURNING ${JOB_RETURN}`,
      [job.id]
    );
    const completedJob = updatedJobRows[0];
    if (!completedJob) {
      throw new Error("createIngestion: job completion update returned no row");
    }
    console.info("[ingestion:create] job_status_updated", {
      job_id: job.id,
      status: completedJob.status,
      progress: completedJob.progress,
    });

    await client.query("COMMIT");
    console.info("[ingestion:create] completion", {
      job_id: job.id,
      document_id: document.id,
      chunk_count: chunks.length,
    });

    return {
      source,
      job: completedJob,
      document,
      chunks,
    };
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("[ingestion:create] failure", {
      source_name: input.name,
      error: e instanceof Error ? e.message : String(e),
    });
    throw e;
  } finally {
    client.release();
  }
}

export async function listIngestionJobs(): Promise<IngestionJobRecord[]> {
  const { rows } = await dbPool.query<IngestionJobRecord>(
    `SELECT ${JOB_RETURN} FROM ingestion_jobs ORDER BY created_at DESC`
  );
  return rows;
}

export async function createFailedIngestionJob(input: {
  source_name: string;
  source_type: "pdf" | "url" | "text";
  file_name: string;
  category: string;
  authority: string;
  error_message: string;
  metadata_summary?: Record<string, unknown>;
}): Promise<IngestionJobRecord> {
  const { rows } = await dbPool.query<IngestionJobRecord>(
    `INSERT INTO ingestion_jobs
     (source_id, source_name, source_type, file_name, category, authority, status, progress, error_message, metadata_summary, started_at, completed_at, updated_at)
     VALUES
     (NULL, $1, $2, $3, $4, $5, 'failed', 100, $6, $7::jsonb, now(), now(), now())
     RETURNING ${JOB_RETURN}`,
    [
      input.source_name,
      input.source_type,
      input.file_name,
      input.category,
      input.authority,
      input.error_message.slice(0, 2000),
      JSON.stringify(input.metadata_summary ?? {}),
    ]
  );
  const row = rows[0];
  if (!row) {
    throw new Error("createFailedIngestionJob: insert returned no row");
  }
  return row;
}
