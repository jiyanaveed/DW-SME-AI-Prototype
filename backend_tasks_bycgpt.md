🔧 BACKEND BUILD PLAN (FINAL — DETAILED)
🟢 PHASE 0 — Backend Setup

Goal: base project ready

Create /backend structure
Setup Node + TypeScript
Setup Express server
Add /health route
Setup .env + config loader
Setup DB client (pg)
Verify server runs
🟢 PHASE 0.5 — Infrastructure (CRITICAL)

Goal: real database ready

Create Supabase project
Get DB connection string
Add to .env
Enable extensions:
vector
pgcrypto
Test DB connection from backend
🟢 PHASE 1 — Database (CORE)

Goal: production-ready schema

Create schema.sql
Add extensions (inside schema):
vector
pgcrypto
Tables:
sources
documents
chunks (vector(1536))
ingestion_jobs
queries
query_logs
governance_config
Must include:
UUID default (gen_random_uuid())
Foreign keys
Indexes:
vector index on chunks.embedding
index on sources.status
index on query_logs.query_id
Setup:
db/init.ts to run schema
Run + validate:
tables exist
insert works
vector works
🟢 PHASE 2 — Core Services (NO API)

Goal: backend logic layer

Source Service
list sources
update authority
update priority
toggle active
Ingestion Service
accept payload
parse document (stub first)
chunk text (300–500 tokens)
generate embeddings
store chunks
Retrieval Service
embed query
vector search
filter by governance
rank by authority
Governance Service
apply source filters
enforce authority hierarchy
Logging Service
store logs
support statuses:
success
failed
blocked
partial
🟢 PHASE 3 — API Layer

Goal: connect UI

Endpoints:

GET /sources
PATCH /sources/:id
POST /ingestion
GET /ingestion-jobs
POST /query
GET /query-logs
GET /governance
PATCH /governance
🟢 PHASE 4 — RAG Engine (REAL)

Goal: replace mock AI

Integrate embedding API
Store embeddings in DB
Implement vector similarity search
Assemble context
Call LLM
Response must include:
answer
citations:
source_id
document_id
chunk_id
retrieval summary
optional:
guideline updates
exam notes
🟢 PHASE 5 — Critical Fixes

Goal: correctness

Fix query log status (not always success)
Add citation traceability (no plain text only)
Remove mock logic from AI layer
Ensure governance affects retrieval
🟢 PHASE 6 — Integration

Goal: UI + backend connected

Replace React context mocks
Connect:
AI console → /query
source registry → /sources
logs → /query-logs
ingestion → backend
Validate full flow:
upload → process → query → response
🟢 PHASE 7 — Background Jobs (Basic)

Goal: automation

Re-index documents
Refresh embeddings
(later) guideline monitoring
🔒 RULES (STRICT)
No skipping phases
No assumptions
Validate each phase before next
UI contract must match backend