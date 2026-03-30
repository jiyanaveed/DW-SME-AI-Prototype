import type { AuthorityLevel } from "./governance";

export type RetrievalMetadataFilters = {
  source_type?: "pdf" | "url" | "text";
  authority_level?: AuthorityLevel;
  source_domain?: string;
  source_ids?: string[];
  document_ids?: string[];
  priority_min?: number;
  priority_max?: number;
  tags_any?: string[];
  ingested_after?: string;
  ingested_before?: string;
  page_start?: number;
  page_end?: number;
  section_query?: string;
};

export type RetrieveContextInput = {
  query_text: string;
  category?: string;
  minimum_authority?: string;
  /** Max rows; default 5. */
  limit?: number;
  metadata_filters?: RetrievalMetadataFilters;
  /** If true, do not widen metadata constraints when context is sparse. */
  strict_metadata?: boolean;
};

/**
 * One row of governed, text-matched context (vector path can replace matching later).
 */
export type ContextChunk = {
  source_id: string;
  source_name: string;
  authority_level: string;
  document_id: string;
  chunk_id: string;
  chunk_text: string;
  metadata: unknown;
};

export type RetrieveContextSummary = {
  mode: "vector-first";
  requested_limit: number;
  candidate_limit: number;
  metadata_filters_applied: string[];
  metadata_widened: boolean;
  top_similarity: number | null;
};

export type RetrieveContextResult = {
  chunks: ContextChunk[];
  summary: RetrieveContextSummary;
};
