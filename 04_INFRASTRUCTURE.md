# Infrastructure Plan — Prototype

## 🟢 Deployment Philosophy

Lean, scalable, cloud-ready.

---

## 🔧 Core Components

### Storage

Supabase Storage (documents)

---

### Database

PostgreSQL (Supabase)

---

### Vector Search

pgvector extension

---

### AI Services

External LLM API provider

---

### Hosting

- Vercel / Netlify for frontend
- Supabase backend services

---

## 📊 Monitoring (Basic)

- Query logs stored in database
- Error tracking (optional)

---

## 🚀 Scalability Path

Prototype infrastructure can migrate to:

- AWS / GCP / Azure
- Dedicated vector databases
- Containerized backend

---

## 🔐 Security (Prototype Level)

- Role simulation only
- Production auth deferred