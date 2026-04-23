/**
 * Domain shapes aligned with 02_BACKEND_STRUCTURE.md — types only, no persistence.
 */

export type SourceStatus = "active" | "inactive";

export type SourceRecord = {
  id: string;
  name: string;
  category: string;
  authority_level: string;
  priority: number;
  version: string;
  publication_date: string | null;
  tags: string[];
  status: SourceStatus;
};

export type DocumentRecord = {
  id: string;
  source_id: string;
  file_url: string;
  ingestion_status: string;
  created_at: string;
};

export type QueryRecord = {
  id: string;
  query_text: string;
  filters_applied: Record<string, unknown>;
  timestamp: string;
};

export type LogRecord = {
  id: string;
  query_id: string;
  sources_used: string[];
  response_summary: string;
  timestamp: string;
};
