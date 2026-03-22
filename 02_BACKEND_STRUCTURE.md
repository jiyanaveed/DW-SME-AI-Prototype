# Backend Structure — Prototype

## 🧠 Philosophy

Lean MVP backend using managed services where possible.

---

## 🟢 Recommended Stack

- Supabase (PostgreSQL + Auth + Storage)
- pgvector (vector search)
- Serverless API functions (optional)
- LLM API (OpenAI / Anthropic / Gemini)

---

## 🗄️ Core Data Entities

### Sources

- id
- name
- category
- authority_level
- priority
- version
- publication_date
- tags
- status (active/inactive)

---

### Documents

- id
- source_id
- file_url
- ingestion_status
- created_at

---

### Chunks

- id
- document_id
- text
- embedding_vector
- metadata

---

### Queries

- id
- query_text
- filters_applied
- timestamp

---

### Logs

- id
- query_id
- sources_used
- response_summary
- timestamp

---

### Verification Items (Future)

- id
- question_text
- issue_type
- evidence
- status

---

## 📥 Ingestion Pipeline

1. Upload document
2. Extract text
3. Classify source
4. Assign metadata
5. Chunk content
6. Generate embeddings
7. Store in vector database

---

## 🔎 Retrieval Pipeline

1. Receive query
2. Apply filters (exam/topic/source)
3. Embed query
4. Vector search
5. Authority-based ranking
6. Return context to model

---

## 🔐 Governance Controls

- Source activation/deactivation
- Priority enforcement
- Version tracking
- Retrieval eligibility filtering
- Audit logging

---

## 🧪 Prototype Scope

Keep backend minimal but structured for expansion.