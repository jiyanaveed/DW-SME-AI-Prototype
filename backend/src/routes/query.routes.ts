/**
 * Query API — full RAG: retrieval → assemble → grounded LLM answer.
 *
 *   curl -s -X POST http://localhost:3001/query -H "Content-Type: application/json" \
 *     -d '{"query_text":"hypertension","limit":5}' | jq .
 */
import { Router } from "express";

import { generateGroundedAnswer } from "../services/answer-generation.service";
import { assembleContext } from "../services/context-assembly.service";
import { createQuery, createQueryLog } from "../services/logging.service";
import { retrieveContext } from "../services/retrieval.service";
import type { ContextChunk, RetrievalMetadataFilters } from "../types/retrieval";
import { AUTHORITY_LEVELS_DESC } from "../types/governance";
import type { QueryLogStatus } from "../types/logging";

export const queryRouter = Router();
const LLM_REFUSAL_SIMILARITY_THRESHOLD = 0.58;
const MODERATE_RELEVANCE_SIMILARITY_THRESHOLD = 0.8;
const LOW_CONFIDENCE_REFUSAL_ANSWER =
  "I don't have a verified source in the knowledge base to answer this question confidently. Please consult a qualified medical reference.";
const MODERATE_RELEVANCE_NOTE =
  " — Retrieved evidence is moderately relevant; verify with the cited source text.";

function likelyCurrentEventsQuery(queryText: string): boolean {
  const q = queryText.toLowerCase();
  return /(latest|this week|newest|updated?|current|2026|2027|breaking|recent)/.test(q);
}

function isAllToken(value: string): boolean {
  const t = value.trim().toLowerCase();
  return t === "all" || t === "any" || t === "*";
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

type ParsedBody = {
  query_text: string;
  category?: string;
  minimum_authority?: string;
  limit?: number;
  metadata_filters?: RetrievalMetadataFilters;
  strict_metadata?: boolean;
};

function isIsoDateString(v: string): boolean {
  return !Number.isNaN(Date.parse(v));
}

function parseMetadataFilters(raw: unknown): { ok: true; value: RetrievalMetadataFilters } | { ok: false; message: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, message: "metadata_filters must be an object when provided" };
  }
  const o = raw;
  const f: RetrievalMetadataFilters = {};

  if (o.source_type !== undefined) {
    if (typeof o.source_type !== "string") {
      return { ok: false, message: "metadata_filters.source_type must be one of: pdf, url, text" };
    }
    if (!isAllToken(o.source_type)) {
      if (!["pdf", "url", "text"].includes(o.source_type)) {
        return { ok: false, message: "metadata_filters.source_type must be one of: pdf, url, text" };
      }
      f.source_type = o.source_type as "pdf" | "url" | "text";
    }
  }
  if (o.authority_level !== undefined) {
    if (typeof o.authority_level !== "string") {
      return { ok: false, message: `metadata_filters.authority_level must be one of: ${AUTHORITY_LEVELS_DESC.join(", ")}` };
    }
    if (!isAllToken(o.authority_level)) {
      if (!(AUTHORITY_LEVELS_DESC as readonly string[]).includes(o.authority_level)) {
        return { ok: false, message: `metadata_filters.authority_level must be one of: ${AUTHORITY_LEVELS_DESC.join(", ")}` };
      }
      f.authority_level = o.authority_level as (typeof AUTHORITY_LEVELS_DESC)[number];
    }
  }
  if (o.source_domain !== undefined) {
    if (typeof o.source_domain !== "string" || !o.source_domain.trim()) {
      return { ok: false, message: "metadata_filters.source_domain must be a non-empty string" };
    }
    f.source_domain = o.source_domain.trim().toLowerCase();
  }
  if (o.source_ids !== undefined) {
    if (!Array.isArray(o.source_ids) || o.source_ids.some((x) => typeof x !== "string" || !x.trim())) {
      return { ok: false, message: "metadata_filters.source_ids must be an array of non-empty strings" };
    }
    f.source_ids = o.source_ids.map((x) => x.trim());
  }
  if (o.document_ids !== undefined) {
    if (!Array.isArray(o.document_ids) || o.document_ids.some((x) => typeof x !== "string" || !x.trim())) {
      return { ok: false, message: "metadata_filters.document_ids must be an array of non-empty strings" };
    }
    f.document_ids = o.document_ids.map((x) => x.trim());
  }
  if (o.priority_min !== undefined) {
    if (typeof o.priority_min !== "number" || !Number.isInteger(o.priority_min)) {
      return { ok: false, message: "metadata_filters.priority_min must be an integer" };
    }
    f.priority_min = o.priority_min;
  }
  if (o.priority_max !== undefined) {
    if (typeof o.priority_max !== "number" || !Number.isInteger(o.priority_max)) {
      return { ok: false, message: "metadata_filters.priority_max must be an integer" };
    }
    f.priority_max = o.priority_max;
  }
  if (f.priority_min !== undefined && f.priority_max !== undefined && f.priority_min > f.priority_max) {
    return { ok: false, message: "metadata_filters.priority_min must be <= priority_max" };
  }
  if (o.tags_any !== undefined) {
    if (!Array.isArray(o.tags_any) || o.tags_any.some((x) => typeof x !== "string" || !x.trim())) {
      return { ok: false, message: "metadata_filters.tags_any must be an array of non-empty strings" };
    }
    const tags = o.tags_any.map((x) => x.trim()).filter((x) => !isAllToken(x));
    if (tags.length > 0) {
      f.tags_any = tags;
    }
  }
  if (o.ingested_after !== undefined) {
    if (typeof o.ingested_after !== "string" || !isIsoDateString(o.ingested_after)) {
      return { ok: false, message: "metadata_filters.ingested_after must be an ISO date string" };
    }
    f.ingested_after = o.ingested_after;
  }
  if (o.ingested_before !== undefined) {
    if (typeof o.ingested_before !== "string" || !isIsoDateString(o.ingested_before)) {
      return { ok: false, message: "metadata_filters.ingested_before must be an ISO date string" };
    }
    f.ingested_before = o.ingested_before;
  }
  if (o.page_start !== undefined) {
    if (typeof o.page_start !== "number" || !Number.isInteger(o.page_start) || o.page_start < 1) {
      return { ok: false, message: "metadata_filters.page_start must be a positive integer" };
    }
    f.page_start = o.page_start;
  }
  if (o.page_end !== undefined) {
    if (typeof o.page_end !== "number" || !Number.isInteger(o.page_end) || o.page_end < 1) {
      return { ok: false, message: "metadata_filters.page_end must be a positive integer" };
    }
    f.page_end = o.page_end;
  }
  if (f.page_start !== undefined && f.page_end !== undefined && f.page_start > f.page_end) {
    return { ok: false, message: "metadata_filters.page_start must be <= page_end" };
  }
  if (o.section_query !== undefined) {
    if (typeof o.section_query !== "string" || !o.section_query.trim()) {
      return { ok: false, message: "metadata_filters.section_query must be a non-empty string" };
    }
    f.section_query = o.section_query.trim();
  }

  return { ok: true, value: f };
}

function parseBody(body: unknown): { ok: true; data: ParsedBody } | { ok: false; message: string } {
  if (!isPlainObject(body)) {
    return { ok: false, message: "Request body must be a JSON object" };
  }
  const b = body;

  if (typeof b.query_text !== "string" || !b.query_text.trim()) {
    return { ok: false, message: "query_text is required" };
  }

  const data: ParsedBody = { query_text: b.query_text.trim() };

  if (b.category !== undefined) {
    if (typeof b.category !== "string" || !b.category.trim()) {
      return { ok: false, message: "category must be a non-empty string when provided" };
    }
    const category = b.category.trim();
    if (!isAllToken(category)) {
      data.category = category;
    }
  }

  if (b.minimum_authority !== undefined) {
    if (typeof b.minimum_authority !== "string" || !b.minimum_authority.trim()) {
      return { ok: false, message: "minimum_authority must be a non-empty string when provided" };
    }
    const ma = b.minimum_authority.trim();
    if (isAllToken(ma)) {
      // no-op: "all" means no minimum authority filter
    } else if (!(AUTHORITY_LEVELS_DESC as readonly string[]).includes(ma)) {
      return {
        ok: false,
        message: `minimum_authority must be one of: ${AUTHORITY_LEVELS_DESC.join(", ")}`,
      };
    } else {
      data.minimum_authority = ma;
    }
  }

  if (b.limit !== undefined) {
    if (typeof b.limit !== "number" || !Number.isInteger(b.limit) || b.limit < 1) {
      return { ok: false, message: "limit must be a positive integer when provided" };
    }
    data.limit = b.limit;
  }
  if (b.metadata_filters !== undefined) {
    const parsedFilters = parseMetadataFilters(b.metadata_filters);
    if (!parsedFilters.ok) return parsedFilters;
    data.metadata_filters = parsedFilters.value;
  }
  if (b.strict_metadata !== undefined) {
    if (typeof b.strict_metadata !== "boolean") {
      return { ok: false, message: "strict_metadata must be a boolean when provided" };
    }
    data.strict_metadata = b.strict_metadata;
  }

  return { ok: true, data };
}

function filtersForQuery(data: ParsedBody): Record<string, unknown> {
  const f: Record<string, unknown> = {};
  if (data.category !== undefined) f.category = data.category;
  if (data.minimum_authority !== undefined) f.minimum_authority = data.minimum_authority;
  if (data.limit !== undefined) f.limit = data.limit;
  if (data.metadata_filters !== undefined) f.metadata_filters = data.metadata_filters;
  if (data.strict_metadata !== undefined) f.strict_metadata = data.strict_metadata;
  return f;
}

function uniqueSourcesUsed(context: ContextChunk[]): { source_id: string; source_name: string; authority_level: string }[] {
  const seen = new Set<string>();
  const out: { source_id: string; source_name: string; authority_level: string }[] = [];
  for (const c of context) {
    if (seen.has(c.source_id)) continue;
    seen.add(c.source_id);
    out.push({
      source_id: c.source_id,
      source_name: c.source_name,
      authority_level: c.authority_level,
    });
  }
  return out;
}

queryRouter.post("/", async (req, res, next) => {
  console.log("[query] hit");
  const parsed = parseBody(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.message });
    return;
  }
  const { data } = parsed;
  const filters = filtersForQuery(data);
  console.info("[query] payload_normalized", {
    query_text: data.query_text,
    category: data.category ?? null,
    minimum_authority: data.minimum_authority ?? null,
    limit: data.limit ?? null,
    metadata_filters: data.metadata_filters ?? null,
    strict_metadata: data.strict_metadata ?? false,
  });

  let queryRow;
  try {
    queryRow = await createQuery(data.query_text, filters);
  } catch (e) {
    next(e);
    return;
  }

  try {
    const retrieval = await retrieveContext({
      query_text: data.query_text,
      category: data.category,
      minimum_authority: data.minimum_authority,
      limit: data.limit,
      metadata_filters: data.metadata_filters,
      strict_metadata: data.strict_metadata,
    });
    const chunks = retrieval.chunks;
    const topSimilarity = retrieval.summary.top_similarity;
    const refusalThreshold = LLM_REFUSAL_SIMILARITY_THRESHOLD;
    const topSourceAuthority = retrieval.summary.top_source_authority ?? "";
    const topSourceSupportCount = retrieval.summary.top_source_support_count ?? 0;
    const supportingChunks = retrieval.summary.supporting_chunks_above_floor ?? 0;
    const borderlineBand = 0.03;
    const borderlineRescue =
      typeof topSimilarity === "number" &&
      Number.isFinite(topSimilarity) &&
      topSimilarity < refusalThreshold &&
      topSimilarity >= refusalThreshold - borderlineBand &&
      topSourceSupportCount >= 2 &&
      supportingChunks >= 2 &&
      (topSourceAuthority === "Highest" || topSourceAuthority === "High");
    const shouldRefuse =
      typeof topSimilarity === "number" &&
      Number.isFinite(topSimilarity) &&
      topSimilarity < refusalThreshold &&
      !borderlineRescue;
    const refusalReason = shouldRefuse
      ? `top_similarity ${topSimilarity.toFixed(6)} below threshold ${refusalThreshold.toFixed(3)}`
      : borderlineRescue
        ? `borderline top_similarity ${topSimilarity?.toFixed(6)} rescued by multi-chunk high-authority agreement`
      : typeof topSimilarity === "number" && Number.isFinite(topSimilarity)
        ? `top_similarity ${topSimilarity.toFixed(6)} >= threshold ${refusalThreshold.toFixed(3)}`
        : "top_similarity unavailable; refusal gate not triggered";
    console.info("[query:confidence-gate]", {
      threshold: refusalThreshold,
      top_similarity: topSimilarity,
      top_source_authority: topSourceAuthority || null,
      top_source_support_count: topSourceSupportCount,
      supporting_chunks_above_floor: supportingChunks,
      borderline_rescue: borderlineRescue,
      refused: shouldRefuse,
      reason: refusalReason,
    });

    if (shouldRefuse) {
      const refusalPayload = {
        answer: LOW_CONFIDENCE_REFUSAL_ANSWER,
        citations: [],
        confidence: "low" as const,
        refused: true as const,
      };

      await createQueryLog({
        query_id: queryRow.id,
        status: "partial",
        sources_used: [],
        chunks_retrieved: chunks.length,
        response_summary: `[top_similarity=${topSimilarity.toFixed(4)} refused=true] ${refusalPayload.answer}`,
      });

      res.status(200).json(refusalPayload);
      return;
    }

    const assembled = assembleContext(chunks);

    const baseResult = await generateGroundedAnswer({
      query: data.query_text,
      context: assembled,
    });
    const moderateConfidence =
      typeof topSimilarity === "number" &&
      Number.isFinite(topSimilarity) &&
      topSimilarity >= LLM_REFUSAL_SIMILARITY_THRESHOLD &&
      topSimilarity < MODERATE_RELEVANCE_SIMILARITY_THRESHOLD;
    const addModerateNote =
      moderateConfidence &&
      supportingChunks < 2 &&
      !likelyCurrentEventsQuery(data.query_text) &&
      !/^insufficient context/i.test(baseResult.answer);
    const result = moderateConfidence
      ? {
          ...baseResult,
          answer: addModerateNote ? `${baseResult.answer}${MODERATE_RELEVANCE_NOTE}` : baseResult.answer,
        }
      : baseResult;

    const status: QueryLogStatus = chunks.length > 0 ? "success" : "partial";
    const sourcesUsed = uniqueSourcesUsed(chunks);
    const response_summary =
      result.answer.length > 2000 ? `${result.answer.slice(0, 2000)}…` : result.answer;
    const auditPrefix = `[top_similarity=${
      typeof topSimilarity === "number" && Number.isFinite(topSimilarity) ? topSimilarity.toFixed(4) : "n/a"
    } refused=false] `;

    await createQueryLog({
      query_id: queryRow.id,
      status,
      sources_used: sourcesUsed,
      chunks_retrieved: chunks.length,
      response_summary: `${auditPrefix}${response_summary}`,
    });

    res.status(200).json({
      ...result,
      retrieval_summary: {
        ...result.retrieval_summary,
        metadata_filters_applied: retrieval.summary.metadata_filters_applied,
        metadata_widened: retrieval.summary.metadata_widened,
        candidate_limit: retrieval.summary.candidate_limit,
        top_similarity: retrieval.summary.top_similarity,
        query_variants_used: retrieval.summary.query_variants_used,
        acronym_expansion_applied: retrieval.summary.acronym_expansion_applied,
        keyword_query: retrieval.summary.keyword_query,
        supporting_chunks_above_floor: retrieval.summary.supporting_chunks_above_floor,
        top_source_support_count: retrieval.summary.top_source_support_count,
        top_source_authority: retrieval.summary.top_source_authority,
        top_combined_score: retrieval.summary.top_combined_score,
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Query failed";
    try {
      await createQueryLog({
        query_id: queryRow.id,
        status: "failed",
        sources_used: [],
        chunks_retrieved: 0,
        response_summary: message,
      });
    } catch {
      /* best-effort audit */
    }
    console.error("[query]", message);
    next(e);
  }
});
