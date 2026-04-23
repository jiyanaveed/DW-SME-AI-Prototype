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

const ACRONYM_EXPANSIONS: Record<string, string> = {
  HFREF: "heart failure with reduced ejection fraction",
  HTN: "hypertension",
  AF: "atrial fibrillation",
  AFIB: "atrial fibrillation",
  CKD: "chronic kidney disease",
  COPD: "chronic obstructive pulmonary disease",
};

const KEYWORD_STOPWORDS = new Set([
  "the",
  "a",
  "an",
  "of",
  "for",
  "to",
  "in",
  "on",
  "with",
  "and",
  "or",
  "is",
  "are",
  "what",
  "which",
  "how",
  "first",
  "line",
  "initial",
  "management",
  "therapy",
  "treatment",
  "adult",
  "patient",
]);

type QueryVariantBundle = {
  original: string;
  normalized: string;
  expanded: string;
  normalizedExpanded: string;
  keywordTerms: string[];
  keywordQuery: string | null;
  variants: string[];
  acronymExpansionApplied: boolean;
  shortOrAcronymHeavy: boolean;
};

type ScoredContextChunk = ContextChunk & {
  similarity: number;
  score: number;
  signal_hits: number;
  keyword_hits: number;
};

type GovernedVectorRow = ContextChunk & { similarity?: string | number | null };

function normalizeFreeText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u2018\u2019']/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function expandMedicalShorthand(raw: string): { text: string; applied: boolean } {
  const tokens = raw.split(/\s+/).filter(Boolean);
  let applied = false;
  const out = tokens.flatMap((token) => {
    const cleaned = token.replace(/[^a-z0-9]/gi, "");
    const key = cleaned.toUpperCase();
    const expanded = ACRONYM_EXPANSIONS[key];
    if (!expanded) return [token];
    applied = true;
    // Keep the original token and add expansion so we preserve user intent cues.
    return [token, expanded];
  });
  return { text: out.join(" ").replace(/\s+/g, " ").trim(), applied };
}

function keywordTermsFromText(raw: string): string[] {
  const tokens = normalizeFreeText(raw).split(" ").filter(Boolean);
  const out: string[] = [];
  for (const t of tokens) {
    if (KEYWORD_STOPWORDS.has(t)) continue;
    if (t.length < 3) continue;
    if (!out.includes(t)) out.push(t);
    if (out.length >= 10) break;
  }
  return out;
}

function buildQueryVariantBundle(query: string): QueryVariantBundle {
  const original = query.trim();
  const normalized = normalizeFreeText(original);
  const expandedData = expandMedicalShorthand(original);
  const expanded = expandedData.text;
  const normalizedExpanded = normalizeFreeText(expanded);
  const keywordTerms = keywordTermsFromText(`${expanded} ${original}`);
  const keywordQuery = keywordTerms.length > 0 ? keywordTerms.slice(0, 6).join(" ") : null;
  const variants = [original];
  if (normalizedExpanded && normalizedExpanded !== normalizeFreeText(original)) {
    variants.push(normalizedExpanded);
  }
  if (keywordQuery && !variants.includes(keywordQuery)) {
    variants.push(keywordQuery);
  }
  const tokenCount = normalized.split(" ").filter(Boolean).length;
  const shortOrAcronymHeavy =
    tokenCount <= 4 ||
    expandedData.applied ||
    /(^|[^a-z])(hfr?ef|htn|afib?|ckd|copd)([^a-z]|$)/i.test(original);
  return {
    original,
    normalized,
    expanded,
    normalizedExpanded,
    keywordTerms,
    keywordQuery,
    variants,
    acronymExpansionApplied: expandedData.applied,
    shortOrAcronymHeavy,
  };
}

function scoreChunk(
  row: ContextChunk & { similarity: number; signal_hits?: number; keyword_hits?: number },
  filters: RetrievalMetadataFilters
): number {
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
  const charCount = typeof meta.chunk_char_count === "number" ? meta.chunk_char_count : Number(meta.chunk_char_count ?? NaN);
  if (Number.isFinite(charCount)) {
    if (charCount >= 250 && charCount <= 2400) boost += 0.01;
    else if (charCount < 120) boost -= 0.01;
  }
  if (typeof meta.section_title === "string" || typeof meta.section_heading === "string") {
    boost += 0.004;
  }
  if (typeof row.signal_hits === "number") {
    boost += Math.min(0.03, row.signal_hits * 0.01);
  }
  if (typeof row.keyword_hits === "number" && row.keyword_hits > 0) {
    boost += Math.min(0.02, row.keyword_hits * 0.007);
  }
  return row.similarity + boost;
}

function rerankDetailed(
  rows: (ContextChunk & { similarity: number; signal_hits?: number; keyword_hits?: number })[],
  limit: number,
  filters: RetrievalMetadataFilters
): ScoredContextChunk[] {
  const scored: ScoredContextChunk[] = rows.map((r) => ({
    ...r,
    signal_hits: r.signal_hits ?? 1,
    keyword_hits: r.keyword_hits ?? 0,
    score: scoreChunk(r, filters),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

function stripScores(rows: ScoredContextChunk[]): ContextChunk[] {
  return rows.map((r) => ({
    source_id: r.source_id,
    source_name: r.source_name,
    authority_level: r.authority_level,
    document_id: r.document_id,
    chunk_id: r.chunk_id,
    chunk_text: r.chunk_text,
    metadata: r.metadata,
  }));
}

function similarityNumber(v: string | number | null | undefined): number {
  if (v == null) return 0;
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

async function queryVectorRows(
  sourceIds: string[],
  vectorParam: string,
  metadataClauseForVector: string,
  metadataParams: unknown[],
  limit: number
): Promise<GovernedVectorRow[]> {
  const vectorParams: unknown[] = [sourceIds, vectorParam, ...metadataParams, limit];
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
  return rows;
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

async function matchChunksByKeywordTerms(
  sourceIds: string[],
  terms: string[],
  limit: number,
  metadataFilters: RetrievalMetadataFilters
): Promise<(ContextChunk & { term_matches: number })[]> {
  if (terms.length === 0) return [];
  const m = buildMetadataSql(metadataFilters);
  const shiftedClause = shiftClausePlaceholders(m.clause, 2);
  const params: unknown[] = [sourceIds, terms, ...m.params, limit];
  const limIdx = params.length;
  const { rows } = await dbPool.query<ContextChunk & { term_matches: number }>(
    `SELECT
       s.id AS source_id,
       s.name AS source_name,
       s.authority_level,
       d.id AS document_id,
       c.id AS chunk_id,
       c."text" AS chunk_text,
       c.metadata,
       (
         SELECT COUNT(*)::int
         FROM unnest($2::text[]) AS t
         WHERE c."text" ILIKE ('%' || t || '%') ESCAPE '\\'
       ) AS term_matches
     FROM chunks c
     INNER JOIN documents d ON d.id = c.document_id
     INNER JOIN sources s ON s.id = d.source_id
     WHERE s.id = ANY($1::uuid[])
       AND EXISTS (
         SELECT 1
         FROM unnest($2::text[]) AS t
         WHERE c."text" ILIKE ('%' || t || '%') ESCAPE '\\'
       )
       ${shiftedClause}
     ORDER BY
       term_matches DESC,
       CASE s.authority_level
         WHEN 'Highest' THEN 4
         WHEN 'High' THEN 3
         WHEN 'Medium' THEN 2
         WHEN 'Low' THEN 1
         ELSE 0
       END DESC,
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
  const queryBundle = buildQueryVariantBundle(q);
  console.info("[retrieveContext] request_received", {
    query_text: q,
    query_normalized: queryBundle.normalized,
    query_expanded: queryBundle.expanded,
    query_variants: queryBundle.variants,
    acronym_expansion_applied: queryBundle.acronymExpansionApplied,
    keyword_query: queryBundle.keywordQuery,
    category: input.category ?? null,
    minimum_authority: minAuth ?? null,
    limit,
    strict_metadata: strictMetadata,
    metadata_filters: metadataFilters,
  });

  const eligible = await getEligibleSources({
    category: input.category,
    minAuthorityLevel: minAuth,
  });
  const eligibleSourceIds = eligible.map((s) => s.id);
  const eligibleSourceNames = eligible.map((s) => s.name);
  const cmdtSource = eligible.find((s) => s.name.toLowerCase().includes("cmdt")) ?? null;
  const cmdtSourceId = cmdtSource?.id ?? null;
  console.info("[retrieveContext] eligible_sources", {
    count: eligible.length,
    source_ids: eligibleSourceIds,
    source_names: eligibleSourceNames,
    cmdt_source_included: Boolean(cmdtSourceId),
    cmdt_source_id: cmdtSourceId,
    cmdt_source_name: cmdtSource?.name ?? null,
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
  const candidateLimit = queryBundle.shortOrAcronymHeavy ? Math.max(limit * 6, 30) : Math.max(limit * 4, 20);
  const metadataSql = buildMetadataSql(metadataFilters);
  const metadataClauseForVector = shiftClausePlaceholders(metadataSql.clause, 2);

  if (cmdtSourceId) {
    try {
      const { rows: latestDocRows } = await dbPool.query<{ id: string }>(
        `SELECT id FROM documents WHERE source_id = $1::uuid ORDER BY created_at DESC LIMIT 1`,
        [cmdtSourceId]
      );
      const latestDocId = latestDocRows[0]?.id ?? null;
      const { rows: linkageRows } = await dbPool.query<{
        source_exists: string;
        source_document_count: string;
        source_chunk_count: string;
        source_chunk_embeddings_count: string;
        latest_document_id: string | null;
        latest_document_chunk_count: string;
        latest_document_chunk_embeddings_count: string;
      }>(
        `SELECT
           (SELECT COUNT(*)::text FROM sources WHERE id = $1::uuid) AS source_exists,
           (SELECT COUNT(*)::text FROM documents WHERE source_id = $1::uuid) AS source_document_count,
           (SELECT COUNT(*)::text
              FROM chunks c
              INNER JOIN documents d ON d.id = c.document_id
             WHERE d.source_id = $1::uuid) AS source_chunk_count,
           (SELECT COUNT(*)::text
              FROM chunks c
              INNER JOIN documents d ON d.id = c.document_id
             WHERE d.source_id = $1::uuid
               AND c.embedding IS NOT NULL) AS source_chunk_embeddings_count,
           $2::uuid AS latest_document_id,
           (SELECT COUNT(*)::text FROM chunks WHERE document_id = $2::uuid) AS latest_document_chunk_count,
           (SELECT COUNT(*)::text FROM chunks WHERE document_id = $2::uuid AND embedding IS NOT NULL) AS latest_document_chunk_embeddings_count`,
        [cmdtSourceId, latestDocId]
      );
      const linkage = linkageRows[0];
      console.info("[retrieveContext] linkage_integrity", linkage ?? null);
    } catch (e) {
      console.error("[retrieveContext] linkage_integrity_failed", {
        error: e instanceof Error ? e.message : String(e),
      });
    }
  } else {
    console.info("[retrieveContext] linkage_integrity_skipped", {
      reason: "no CMDT source in eligible set",
    });
  }

  let topSimilarity: number | null = null;
  let metadataWidened = false;
  const variantQueries = queryBundle.shortOrAcronymHeavy ? queryBundle.variants : queryBundle.variants.slice(0, 2);
  const candidateByChunk = new Map<string, ContextChunk & { similarity: number; signal_hits: number; keyword_hits: number }>();

  try {
    for (const variant of variantQueries) {
      const queryEmbedding = await embedOne(variant);
      const vectorParam = `[${queryEmbedding.join(",")}]`;
      const rows = await queryVectorRows(sourceIds, vectorParam, metadataClauseForVector, metadataSql.params, candidateLimit);
      for (const row of rows) {
        const sim = similarityNumber(row.similarity);
        topSimilarity = topSimilarity == null ? sim : Math.max(topSimilarity, sim);
        const existing = candidateByChunk.get(row.chunk_id);
        if (!existing) {
          candidateByChunk.set(row.chunk_id, {
            source_id: row.source_id,
            source_name: row.source_name,
            authority_level: row.authority_level,
            document_id: row.document_id,
            chunk_id: row.chunk_id,
            chunk_text: row.chunk_text,
            metadata: row.metadata,
            similarity: sim,
            signal_hits: 1,
            keyword_hits: 0,
          });
        } else {
          existing.similarity = Math.max(existing.similarity, sim);
          existing.signal_hits += 1;
        }
      }
      console.info("[retrieveContext] vector_retrieval_variant", {
        variant,
        retrieved_count: rows.length,
        cmdt_hits: cmdtSourceId ? rows.filter((r) => r.source_id === cmdtSourceId).length : 0,
        top_similarity: rows.length > 0 ? similarityNumber(rows[0]?.similarity) : null,
      });
    }

    if (!strictMetadata && metadataSql.applied.length > 0 && candidateByChunk.size < Math.max(2, Math.ceil(limit / 2))) {
      metadataWidened = true;
      for (const variant of variantQueries) {
        const queryEmbedding = await embedOne(variant);
        const vectorParam = `[${queryEmbedding.join(",")}]`;
        const rows = await queryVectorRows(sourceIds, vectorParam, "", [], candidateLimit);
        for (const row of rows) {
          const sim = similarityNumber(row.similarity);
          topSimilarity = topSimilarity == null ? sim : Math.max(topSimilarity, sim);
          const existing = candidateByChunk.get(row.chunk_id);
          if (!existing) {
            candidateByChunk.set(row.chunk_id, {
              source_id: row.source_id,
              source_name: row.source_name,
              authority_level: row.authority_level,
              document_id: row.document_id,
              chunk_id: row.chunk_id,
              chunk_text: row.chunk_text,
              metadata: row.metadata,
              similarity: sim,
              signal_hits: 1,
              keyword_hits: 0,
            });
          } else {
            existing.similarity = Math.max(existing.similarity, sim);
            existing.signal_hits += 1;
          }
        }
      }
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown";
    console.error("[retrieveContext] vector path failed:", msg);
  }

  const fallback = await matchChunksByText(sourceIds, pattern, candidateLimit, metadataFilters);
  console.info("[retrieveContext] ilike_fallback", {
    retrieved_count: fallback.length,
    metadata_filters_applied: metadataSql.applied,
    cmdt_hits: cmdtSourceId ? fallback.filter((r) => r.source_id === cmdtSourceId).length : 0,
  });
  for (const row of fallback) {
    const existing = candidateByChunk.get(row.chunk_id);
    if (!existing) {
      candidateByChunk.set(row.chunk_id, {
        ...row,
        similarity: 0.53 + authorityRank(row.authority_level) * 0.01,
        signal_hits: 0,
        keyword_hits: 1,
      });
    } else {
      existing.keyword_hits += 1;
    }
  }

  if (queryBundle.shortOrAcronymHeavy && queryBundle.keywordTerms.length > 0) {
    const keywordRows = await matchChunksByKeywordTerms(sourceIds, queryBundle.keywordTerms, candidateLimit, metadataFilters);
    console.info("[retrieveContext] keyword_term_fallback", {
      term_count: queryBundle.keywordTerms.length,
      retrieved_count: keywordRows.length,
      terms: queryBundle.keywordTerms,
    });
    for (const row of keywordRows) {
      const existing = candidateByChunk.get(row.chunk_id);
      const keywordSimilarity = 0.52 + Math.min(0.08, (row.term_matches || 0) * 0.02) + authorityRank(row.authority_level) * 0.005;
      if (!existing) {
        candidateByChunk.set(row.chunk_id, {
          source_id: row.source_id,
          source_name: row.source_name,
          authority_level: row.authority_level,
          document_id: row.document_id,
          chunk_id: row.chunk_id,
          chunk_text: row.chunk_text,
          metadata: row.metadata,
          similarity: keywordSimilarity,
          signal_hits: 0,
          keyword_hits: Math.max(1, row.term_matches || 0),
        });
      } else {
        existing.keyword_hits += Math.max(1, row.term_matches || 0);
        existing.similarity = Math.max(existing.similarity, keywordSimilarity);
      }
    }
  }

  if (!strictMetadata && metadataSql.applied.length > 0 && candidateByChunk.size < Math.max(2, Math.ceil(limit / 2))) {
    metadataWidened = true;
    const widened = await matchChunksByText(sourceIds, pattern, candidateLimit, {});
    console.info("[retrieveContext] ilike_fallback_widened", {
      retrieved_count: widened.length,
      cmdt_hits: cmdtSourceId ? widened.filter((r) => r.source_id === cmdtSourceId).length : 0,
    });
    for (const row of widened) {
      const existing = candidateByChunk.get(row.chunk_id);
      if (!existing) {
        candidateByChunk.set(row.chunk_id, {
          ...row,
          similarity: 0.52 + authorityRank(row.authority_level) * 0.01,
          signal_hits: 0,
          keyword_hits: 1,
        });
      } else {
        existing.keyword_hits += 1;
      }
    }
  }

  const mergedCandidates = [...candidateByChunk.values()];
  const rerankedDetailed = rerankDetailed(mergedCandidates, limit, metadataFilters);
  const chunks = stripScores(rerankedDetailed);
  const top = rerankedDetailed[0] ?? null;
  const supportFloor = 0.56;
  const supportingChunks = rerankedDetailed.filter((r) => r.similarity >= supportFloor).length;
  const topSourceSupportCount = top ? rerankedDetailed.filter((r) => r.source_id === top.source_id).length : 0;
  const topCombinedScore = top ? top.score : null;
  console.info("[retrieveContext] merged_retrieval", {
    merged_candidates: mergedCandidates.length,
    returned_chunks: chunks.length,
    top_similarity: topSimilarity,
    top_source_support_count: topSourceSupportCount,
    supporting_chunks_above_floor: supportingChunks,
    query_variants_used: variantQueries,
    cmdt_hits: cmdtSourceId ? mergedCandidates.filter((r) => r.source_id === cmdtSourceId).length : 0,
  });

  return {
    chunks,
    summary: {
      mode: "vector-first",
      requested_limit: limit,
      candidate_limit: candidateLimit,
      metadata_filters_applied: metadataSql.applied,
      metadata_widened: metadataWidened,
      top_similarity: topSimilarity,
      query_variants_used: variantQueries,
      acronym_expansion_applied: queryBundle.acronymExpansionApplied,
      keyword_query: queryBundle.keywordQuery,
      supporting_chunks_above_floor: supportingChunks,
      top_source_support_count: topSourceSupportCount,
      top_source_authority: top?.authority_level ?? null,
      top_combined_score: topCombinedScore,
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
