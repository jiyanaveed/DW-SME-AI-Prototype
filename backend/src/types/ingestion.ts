import type { SourceRecord } from "./source";

/** Universal ingestion discriminator (API contract). */
export const INGESTION_PAYLOAD_TYPES = ["pdf", "url", "text"] as const;
export type IngestionPayloadType = (typeof INGESTION_PAYLOAD_TYPES)[number];

/**
 * Internal service input: resolved plain text only. The HTTP layer maps universal + legacy bodies here.
 */
export type StructuredIngestionChunk = {
  text: string;
  metadata: Record<string, unknown>;
};

export type CreateIngestionInput = {
  name: string;
  category: string;
  authority_level: string;
  priority: number;
  /** Full document text after resolution (legacy field name preserved for downstream). */
  file_content: string;
  /** Set when request used the universal contract (omitted for legacy-only bodies). */
  source_ingestion_type?: IngestionPayloadType;
  /** When set, these chunks (and per-row metadata) are embedded instead of paragraph-splitting `file_content`. */
  structured_chunks?: StructuredIngestionChunk[];
  /** Overrides `ingestion_jobs.file_name` (e.g. original PDF filename). */
  job_file_name?: string;
  /** Stored on `documents.file_url` for provenance (e.g. storage key or `pdf:filename.pdf`). */
  document_file_url?: string;
};

/** POST /ingestion — type "text" */
export type UniversalIngestionRequestText = {
  type: "text";
  name: string;
  category: string;
  authority_level: string;
  priority: number;
  /** Primary text payload */
  text: string;
  /** Optional migration alias; prefer `text` */
  file_content?: string;
};

/** POST /ingestion — type "url" (fetch/extract deferred — 5A.4) */
export type UniversalIngestionRequestUrl = {
  type: "url";
  name: string;
  category: string;
  authority_level: string;
  priority: number;
  url: string;
  fetch_options?: Record<string, unknown>;
};

/** POST /ingestion — type "pdf" (base64 bytes + text-layer extraction) */
export type UniversalIngestionRequestPdf = {
  type: "pdf";
  name: string;
  category: string;
  authority_level: string;
  priority: number;
  file_name: string;
  mime_type?: "application/pdf";
  byte_length?: number;
  sha256?: string;
  storage_ref?: string;
  pdf_base64: string;
};

/** Legacy body: omit `type`, use `file_content` */
export type LegacyIngestionRequest = {
  name: string;
  category: string;
  authority_level: string;
  priority: number;
  file_content: string;
};

export type UniversalIngestionRequest =
  | UniversalIngestionRequestText
  | UniversalIngestionRequestUrl
  | UniversalIngestionRequestPdf;

/** Normalized payload after route validation (discriminated union). */
export type ParsedIngestionPayload =
  | {
      type: "text";
      name: string;
      category: string;
      authority_level: string;
      priority: number;
      text: string;
    }
  | {
      type: "url";
      name: string;
      category: string;
      authority_level: string;
      priority: number;
      url: string;
      fetch_options?: Record<string, unknown>;
    }
  | {
      type: "pdf";
      name: string;
      category: string;
      authority_level: string;
      priority: number;
      file_name: string;
      mime_type?: string;
      byte_length?: number;
      sha256?: string;
      storage_ref?: string;
      /** Base64-encoded PDF bytes (standard alphabet). Required for server-side extraction. */
      pdf_base64: string;
    };

export type IngestionJobRecord = {
  id: string;
  source_id: string | null;
  source_name: string | null;
  source_type: IngestionPayloadType | null;
  file_name: string;
  category: string;
  authority: string;
  status: string;
  progress: number;
  error_message: string | null;
  metadata_summary: unknown;
  started_at: Date | null;
  completed_at: Date | null;
  created_at: Date;
  updated_at: Date;
};

export type DocumentRecord = {
  id: string;
  source_id: string;
  file_url: string;
  content_text: string | null;
  ingestion_status: string;
  created_at: Date;
};

export type ChunkRecord = {
  id: string;
  document_id: string;
  text: string;
  embedding: unknown;
  metadata: unknown;
  created_at: Date;
};

export type CreateIngestionResult = {
  source: SourceRecord;
  job: IngestionJobRecord;
  document: DocumentRecord;
  chunks: ChunkRecord[];
};
