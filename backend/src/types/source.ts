/**
 * Row shape for `sources` (Phase 1 schema). Matches DB column names.
 */
export type SourceRecord = {
  id: string;
  name: string;
  category: string;
  authority_level: string;
  priority: number;
  status: string;
  version: string;
  /** JSONB array or object from DB */
  tags: unknown;
  ingestion_status: string;
  created_at: Date;
};
