-- DW-SME AI Knowledge Platform — Phase 1 schema (pg + pgvector)
-- Idempotent DDL. Embedding dimension 1536 for common OpenAI models.

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- sources
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  authority_level TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 3,
  status TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '',
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  ingestion_status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sources_status ON sources (status);

-- ---------------------------------------------------------------------------
-- documents
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID NOT NULL REFERENCES sources (id) ON DELETE CASCADE,
  file_url TEXT NOT NULL DEFAULT '',
  content_text TEXT,
  ingestion_status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_documents_source_id ON documents (source_id);

-- ---------------------------------------------------------------------------
-- chunks (pgvector). Column "text" is quoted — reserved word in SQL.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents (id) ON DELETE CASCADE,
  "text" TEXT NOT NULL,
  embedding vector(1536),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chunks_document_id ON chunks (document_id);

-- IVFFlat cosine index (tune lists after meaningful row count if needed).
CREATE INDEX IF NOT EXISTS idx_chunks_embedding_ivfflat ON chunks
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- ---------------------------------------------------------------------------
-- ingestion_jobs
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ingestion_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID REFERENCES sources (id) ON DELETE SET NULL,
  source_name TEXT,
  source_type TEXT,
  file_name TEXT NOT NULL,
  category TEXT NOT NULL,
  authority TEXT NOT NULL,
  status TEXT NOT NULL,
  progress INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  metadata_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- queries
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_text TEXT NOT NULL,
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- query_logs
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS query_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_id UUID NOT NULL REFERENCES queries (id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  sources_used JSONB NOT NULL DEFAULT '[]'::jsonb,
  chunks_retrieved INTEGER NOT NULL DEFAULT 0,
  response_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_query_logs_query_id ON query_logs (query_id);

-- ---------------------------------------------------------------------------
-- governance_config
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS governance_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  authority_weights JSONB NOT NULL DEFAULT '[]'::jsonb,
  retrieval_policy JSONB NOT NULL DEFAULT '{}'::jsonb,
  category_rules JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- guideline monitoring (admin-managed sources + detected update records)
-- Also ensured at runtime via guideline-monitoring.service.ts
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS guideline_monitored_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_name TEXT NOT NULL,
  organization TEXT NOT NULL,
  source_url TEXT NOT NULL,
  specialty_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  refresh_schedule TEXT NOT NULL DEFAULT 'Daily 4:00 AM',
  timezone TEXT NOT NULL DEFAULT 'UTC',
  auto_ingest_on_change BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  last_checked_at TIMESTAMPTZ,
  next_refresh_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS guideline_update_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  monitored_source_id UUID REFERENCES guideline_monitored_sources(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  organization TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  specialty_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  change_type TEXT NOT NULL DEFAULT 'minor_update',
  severity TEXT NOT NULL DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'new',
  effective_date DATE,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  summary TEXT NOT NULL DEFAULT '',
  old_recommendation_summary TEXT NOT NULL DEFAULT '',
  new_recommendation_summary TEXT NOT NULL DEFAULT '',
  show_dual_knowledge_until DATE,
  recent_update_active BOOLEAN NOT NULL DEFAULT true,
  impacted_topics JSONB NOT NULL DEFAULT '[]'::jsonb,
  impacted_mcqs JSONB NOT NULL DEFAULT '{}'::jsonb,
  impacted_explanations JSONB NOT NULL DEFAULT '{}'::jsonb,
  impacted_courses JSONB NOT NULL DEFAULT '{}'::jsonb,
  reviewer_notes TEXT NOT NULL DEFAULT '',
  review_owner TEXT,
  auto_ingest_on_change BOOLEAN NOT NULL DEFAULT false,
  ingested_to_knowledge_base BOOLEAN NOT NULL DEFAULT false,
  ai_dual_guidance_topics JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
