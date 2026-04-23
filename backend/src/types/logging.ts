export type QueryLogStatus = "success" | "failed" | "blocked" | "partial";

export const QUERY_LOG_STATUSES: readonly QueryLogStatus[] = [
  "success",
  "failed",
  "blocked",
  "partial",
] as const;

export type QueryRecord = {
  id: string;
  query_text: string;
  filters: unknown;
  created_at: Date;
};

export type QueryLogRecord = {
  id: string;
  query_id: string;
  status: string;
  sources_used: unknown;
  chunks_retrieved: number;
  response_summary: string | null;
  created_at: Date;
};

export type CreateQueryLogInput = {
  query_id: string;
  status: QueryLogStatus;
  sources_used: unknown[];
  chunks_retrieved: number;
  response_summary: string;
};
