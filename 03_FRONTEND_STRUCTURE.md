# Frontend Structure — Prototype

## 🧠 Design Goals

Enterprise medical platform style — not casual chatbot.

---

## 🟢 Recommended Stack

- Next.js (or React + Vite)
- Tailwind CSS
- Component library (e.g., shadcn/ui)
- Client-side routing

---

## 🧭 Layout

- Left sidebar navigation
- Top header
- Card-based dashboard
- Data tables for management screens

---

## 📑 Pages / Screens

### Dashboard

- Metrics cards
- Recent activity
- Ingestion status
- Alerts

---

### Source Registry

Table showing:

- Source name
- Category
- Authority
- Status
- Version
- Actions

---

### Upload & Ingestion

Form fields:

- File upload / link
- Source category
- Authority level
- Priority
- Version info
- Tags

Status panel for processing.

---

### AI Knowledge Console

- Question input
- Context filters
- Source filters
- Structured answer panel:
  - Explanation
  - Citations
  - Guideline updates (placeholder)
  - Exam notes (placeholder)

---

### Query Logs

Table:

- Query text
- Timestamp
- Filters used
- Sources retrieved

---

### Governance Settings

UI controls for:

- Source activation
- Priority rules
- Retrieval policies
- Audit view

---

### Intelligence Modules (UI only)

#### Exam Intelligence

Charts/cards for trends and patterns.

#### MCQ Verification

Review queue interface.

#### Guideline Monitoring

Update tracking interface.

---

## 🎨 Style Direction

Professional, clean, academic.

Avoid chatbot-style bubbles as primary interface.