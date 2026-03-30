import { dbPool } from "../db/client";
import { AUTHORITY_LEVELS_DESC, type AuthorityLevel } from "../types/governance";
import type {
  ContextChunk,
  RetrieveContextInput,
  RetrievalMetadataFilters,
  RetrieveContextResult,
} from "../types/retrieval";
import { embedOne } from "./embeddings.service";
import { getEligibleSources } from "./governance.service";

/** One row from global vector similarity search (no governance filter). */
export type VectorSearchHit = {
  chunk_id: string;
  document_id: string;
  text: string;
  score: number;
};

function assertQueryText(queryText: string): string {
  const t = queryText?.trim();
  if (!t) {
    throw new Error("retrieveContext: query_text is required");
  }
  return t;
}

function normalizeLimit(limit: number | undefined): number {
  const n = limit ?? 5;
  if (!Number.isInteger(n) || n < 1) {
    throw new Error("retrieveContext: limit must be a positive integer");
  }
  return n;
}

function normalizeMinAuthority(raw: string | undefined): AuthorityLevel | undefined {
  if (raw == null || raw.trim() === "") {
    return undefined;
  }
  const t = raw.trim();
  if (!(AUTHORITY_LEVELS_DESC as readonly string[]).includes(t)) {
    throw new Error(`retrieveContext: invalid minimum_authority "${raw}"`);
  }
  return t as AuthorityLevel;
}

/** Escape `%`, `_`, `\` for use in ILIKE … ESCAPE '\\'. */
export function escapeIlikePattern(raw: string): string {
  return raw.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

function buildContainsIlikePattern(trimmedQuery: string): string {
  return `%${escapeIlikePattern(trimmedQuery)}%`;
}

function authorityRank(level: string): number {
  switch (level) {
    case "Highest":
      return 4;
    case "High":
      return 3;
    case "Medium":
      return 2;
    case "Low":
      return 1;
    default:
      return 0;
  }
}

function normalizeMetadataFilters(raw: RetrievalMetadataFilters | undefined): RetrievalMetadataFilters {
  if (!raw) return {};
  return {
    ...raw,
    source_domain: raw.source_domain?.trim().toLowerCase(),
    tags_any: raw.tags_any?.map((t) => t.trim()).filter(Boolean),
    section_query: raw.section_query?.trim(),
  };
}

function buildMetadataSql(filters: RetrievalMetadataFilters): {
  clause: string;
  params: unknown[];
  applied: string[];
} {
  const clauses: string[] = [];
  const params: unknown[] = [];
  const applied: string[] = [];
  const add = (sql: string, value: unknown, label: string): void => {
    params.push(value);
    clauses.push(sql.replace(/\$(\d+)/g, () => `$${params.length}`));
    applied.push(label);
  };

  if (filters.source_type) add(`(c.metadata->>'source_type') = $1`, filters.source_type, "source_type");
  if (filters.authority_level) add(`s.authority_level = $1`, filters.authority_level, "authority_level");
  if (filters.source_domain) {
    add(`(lower(c.metadata->>'source_host') = $1 OR lower(c.metadata->>'source_domain') = $1)`, filters.source_domain, "source_domain");
  }
  if (filters.source_ids && filters.source_ids.length > 0) add(`s.id = ANY($1::uuid[])`, filters.source_ids, "source_ids");
  if (filters.document_ids && filters.document_ids.length > 0) add(`d.id = ANY($1::uuid[])`, filters.document_ids, "document_ids");
  if (filters.priority_min !== undefined) add(`(s.priority >= $1)`, filters.priority_min, "priority_min");
  if (filters.priority_max !== undefined) add(`(s.priority <= $1)`, filters.priority_max, "priority_max");
  if (filters.tags_any && filters.tags_any.length > 0) {
    add(
      `EXISTS (SELECT 1 FROM jsonb_array_elements_text(coalesce(c.metadata->'tags', '[]'::jsonb)) AS tag WHERE lower(tag) = ANY($1::text[]))`,
      filters.tags_any.map((t) => t.toLowerCase()),
      "tags_any"
    );
  }
  if (filters.ingested_after) add(`(c.metadata->>'ingestion_timestamp')::timestamptz >= $1::timestamptz`, filters.ingested_after, "ingested_after");
  if (filters.ingested_before) add(`(c.metadata->>'ingestion_timestamp')::timestamptz <= $1::timestamptz`, filters.ingested_before, "ingested_before");
  if (filters.page_start !== undefined) {
    add(`coalesce((c.metadata->>'page_end')::int, (c.metadata->>'page_number')::int, 0) >= $1`, filters.page_start, "page_start");
  }
  if (filters.page_end !== undefined) {
    add(`coalesce((c.metadata->>'page_start')::int, (c.metadata->>'page_number')::int, 0) <= $1`, filters.page_end, "page_end");
  }
  if (filters.section_query) {
    add(
      `(coalesce(c.metadata->>'section_title', c.metadata->>'section_heading', '') ILIKE $1 ESCAPE '\\')`,
      buildContainsIlikePattern(filters.section_query),
      "section_query"
    );
  }

  return {
    clause: clauses.length > 0 ? ` AND ${clauses.join(" AND ")}` : "",
    params,
    applied,
  };
}

function shiftClausePlaceholders(clause: string, offset: number): string {
  if (!clause) return clause;
  return clause.replace(/\$(\d+)/g, (_m, n: string) => `$${Number(n) + offset}`);
}

type ScoredContextChunk = ContextChunk & { similarity: number; score: number };

function scoreChunk(row: ContextChunk & { similarity: number }, filters: RetrievalMetadataFilters): number {
  const meta = (row.metadata && typeof row.metadata === "object" ? row.metadata : {}) as Record<string, unknown>;
  let boost = 0;
  boost += authorityRank(row.authority_level) * 0.015;
  const pr = typeof meta.priority === "number" ? meta.priority : Number(meta.priority ?? NaN);
  if (Number.isFinite(pr)) {
    const p = Math.max(1, Math.min(10, Number(pr)));
    boost += ((10 - p) / 10) * 0.02;
  }
  if (filters.source_type && meta.source_type === filters.source_type) boost += 0.02;
  if (filters.source_domain) {
    const host = typeof meta.source_host === "string" ? meta.source_host.toLowerCase() : "";
    const dom = typeof meta.source_domain === "string" ? meta.source_domain.toLowerCase() : "";
    if (host === filters.source_domain || dom === filters.source_domain) boost += 0.02;
  }
  return row.similarity + boost;
}

function rerank(rows: (ContextChunk & { similarity: number })[], limit: number, filters: RetrievalMetadataFilters): ContextChunk[] {
  const scored: ScoredContextChunk[] = rows.map((r) => ({
    ...r,
    score: scoreChunk(r, filters),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((r) => ({
    source_id: r.source_id,
    source_name: r.source_name,
    authority_level: r.authority_level,
    document_id: r.document_id,
    chunk_id: r.chunk_id,
    chunk_text: r.chunk_text,
    metadata: r.metadata,
  }));
}

/** Replace with vector / hybrid search; keep signature (source filter + limit + ranking). */
async function matchChunksByText(
  sourceIds: string[],
  ilikePattern: string,
  limit: number,
  metadataFilters: RetrievalMetadataFilters
): Promise<ContextChunk[]> {
  const m = buildMetadataSql(metadataFilters);
  const shiftedClause = shiftClausePlaceholders(m.clause, 2);
  const params: unknown[] = [sourceIds, ilikePattern, ...m.params, limit];
  const limIdx = params.length;
  const { rows } = await dbPool.query<ContextChunk>(
    `SELECT
       s.id AS source_id,
       s.name AS source_name,
       s.authority_level,
       d.id AS document_id,
       c.id AS chunk_id,
       c."text" AS chunk_text,
       c.metadata
     FROM chunks c
     INNER JOIN documents d ON d.id = c.document_id
     INNER JOIN sources s ON s.id = d.source_id
     WHERE s.id = ANY($1::uuid[])
       AND c."text" ILIKE $2 ESCAPE '\\'
       ${shiftedClause}
     ORDER BY
       CASE s.authority_level
         WHEN 'Highest' THEN 4
         WHEN 'High' THEN 3
         WHEN 'Medium' THEN 2
         WHEN 'Low' THEN 1
         ELSE 0
       END DESC,
       s.name ASC,
       c.id ASC
     LIMIT $${limIdx}`,
    params
  );
  return rows;
}

/**
 * Governed retrieval: vector-first over eligible sources, then ILIKE fallback.
 * Vector path: cosine distance among chunks with non-null embeddings in `sourceIds`.
 * Fallback: same sources, keyword ILIKE (authority tie-break order unchanged there).
 */
export async function retrieveContext(input: RetrieveContextInput): Promise<RetrieveContextResult> {
  const q = assertQueryText(input.query_text);
  const limit = normalizeLimit(input.limit);
  const minAuth = normalizeMinAuthority(input.minimum_authority);
  const metadataFilters = normalizeMetadataFilters(input.metadata_filters);
  const strictMetadata = input.strict_metadata === true;

  const eligible = await getEligibleSources({
    category: input.category,
    minAuthorityLevel: minAuth,
  });

  if (eligible.length === 0) {
    return {
      chunks: [],
      summary: {
        mode: "vector-first",
        requested_limit: limit,
        candidate_limit: limit,
        metadata_filters_applied: [],
        metadata_widened: false,
        top_similarity: null,
      },
    };
  }

  const sourceIds = eligible.map((s) => s.id);
  const pattern = buildContainsIlikePattern(q);
  const candidateLimit = Math.max(limit * 4, 20);
  const metadataSql = buildMetadataSql(metadataFilters);
  const metadataClauseForVector = shiftClausePlaceholders(metadataSql.clause, 2);

  try {
    const queryEmbedding = await embedOne(q);
    const vectorParam = `[${queryEmbedding.join(",")}]`;

    type GovernedVectorRow = ContextChunk & { similarity?: string | number | null };
    const vectorParams: unknown[] = [sourceIds, vectorParam, ...metadataSql.params, candidateLimit];
    const vectorLimitIdx = vectorParams.length;
    const { rows } = await dbPool.query<GovernedVectorRow>(
      `SELECT
         s.id AS source_id,
         s.name AS source_name,
         s.authority_level,
         d.id AS document_id,
         c.id AS chunk_id,
         c."text" AS chunk_text,
         c.metadata,
         1 - (c.embedding <=> $2::vector) AS similarity
       FROM chunks c
       INNER JOIN documents d ON d.id = c.document_id
       INNER JOIN sources s ON s.id = d.source_id
       WHERE s.id = ANY($1::uuid[])
         AND c.embedding IS NOT NULL
         ${metadataClauseForVector}
       ORDER BY c.embedding <=> $2::vector
       LIMIT $${vectorLimitIdx}`,
      vectorParams
    );

    if (rows.length > 0) {
      const topSimilarityRaw = rows[0]?.similarity;
      const topSimilarity =
        topSimilarityRaw == null
          ? null
          : typeof topSimilarityRaw === "number"
            ? topSimilarityRaw
            : Number(topSimilarityRaw);
      const mapped = rows.map((r) => ({
        source_id: r.source_id,
        source_name: r.source_name,
        authority_level: r.authority_level,
        document_id: r.document_id,
        chunk_id: r.chunk_id,
        chunk_text: r.chunk_text,
        metadata: r.metadata,
        similarity:
          r.similarity == null ? 0 : typeof r.similarity === "number" ? r.similarity : Number(r.similarity),
      }));
      const reranked = rerank(mapped, limit, metadataFilters);
      if (!strictMetadata && metadataSql.applied.length > 0 && reranked.length < Math.max(2, Math.ceil(limit / 2))) {
        const relaxedRows = await dbPool.query<GovernedVectorRow>(
          `SELECT
             s.id AS source_id,
             s.name AS source_name,
             s.authority_level,
             d.id AS document_id,
             c.id AS chunk_id,
             c."text" AS chunk_text,
             c.metadata,
             1 - (c.embedding <=> $2::vector) AS similarity
           FROM chunks c
           INNER JOIN documents d ON d.id = c.document_id
           INNER JOIN sources s ON s.id = d.source_id
           WHERE s.id = ANY($1::uuid[])
             AND c.embedding IS NOT NULL
           ORDER BY c.embedding <=> $2::vector
           LIMIT $3`,
          [sourceIds, vectorParam, candidateLimit]
        );
        const relaxedMapped = relaxedRows.rows.map((r) => ({
          source_id: r.source_id,
          source_name: r.source_name,
          authority_level: r.authority_level,
          document_id: r.document_id,
          chunk_id: r.chunk_id,
          chunk_text: r.chunk_text,
          metadata: r.metadata,
          similarity:
            r.similarity == null ? 0 : typeof r.similarity === "number" ? r.similarity : Number(r.similarity),
        }));
        return {
          chunks: rerank(relaxedMapped, limit, metadataFilters),
          summary: {
            mode: "vector-first",
            requested_limit: limit,
            candidate_limit: candidateLimit,
            metadata_filters_applied: metadataSql.applied,
            metadata_widened: true,
            top_similarity: Number.isFinite(topSimilarity) ? topSimilarity : null,
          },
        };
      }
      return {
        chunks: reranked,
        summary: {
          mode: "vector-first",
          requested_limit: limit,
          candidate_limit: candidateLimit,
          metadata_filters_applied: metadataSql.applied,
          metadata_widened: false,
          top_similarity: Number.isFinite(topSimilarity) ? topSimilarity : null,
        },
      };
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown";
    console.error("[retrieveContext] vector path failed:", msg);
  }

  const fallback = await matchChunksByText(sourceIds, pattern, limit, metadataFilters);
  if (!strictMetadata && metadataSql.applied.length > 0 && fallback.length < Math.max(2, Math.ceil(limit / 2))) {
    const widened = await matchChunksByText(sourceIds, pattern, limit, {});
    return {
      chunks: widened,
      summary: {
        mode: "vector-first",
        requested_limit: limit,
        candidate_limit: candidateLimit,
        metadata_filters_applied: metadataSql.applied,
        metadata_widened: true,
        top_similarity: null,
      },
    };
  }

  return {
    chunks: fallback,
    summary: {
      mode: "vector-first",
      requested_limit: limit,
      candidate_limit: candidateLimit,
      metadata_filters_applied: metadataSql.applied,
      metadata_widened: false,
      top_similarity: null,
    },
  };
}

type VectorSearchRow = {
  id: string;
  document_id: string;
  text: string;
  score: string | number | null;
};

/**
 * Cosine-distance KNN over all chunks with non-null embeddings.
 * Does not replace {@link retrieveContext} / ILIKE governance path.
 */
export async function vectorSearch(query: string, limit = 5): Promise<VectorSearchHit[]> {
  const q = query?.trim();
  if (!q) {
    throw new Error("vectorSearch: query must not be empty");
  }
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error("vectorSearch: limit must be a positive integer");
  }

  const queryEmbedding = await embedOne(q);
  const vectorParam = `[${queryEmbedding.join(",")}]`;

  const { rows } = await dbPool.query<VectorSearchRow>(
    `SELECT
       c.id,
       c.document_id,
       c."text" AS text,
       1 - (c.embedding <=> $1::vector) AS score
     FROM chunks c
     WHERE c.embedding IS NOT NULL
     ORDER BY c.embedding <=> $1::vector
     LIMIT $2`,
    [vectorParam, limit]
  );

  return rows.map((row) => {
    const score =
      row.score === null || row.score === undefined
        ? NaN
        : typeof row.score === "number"
          ? row.score
          : Number(row.score);
    return {
      chunk_id: row.id,
      document_id: row.document_id,
      text: row.text,
      score,
    };
  });
}
