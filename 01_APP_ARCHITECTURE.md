# DW-SME AI Knowledge Platform — Prototype Architecture

## 🎯 Objective

Build a standalone prototype demonstrating a governed RAG-based medical education ecosystem (NOT a chatbot), aligned with client requirements and future full-platform integration.

---

## 🧠 Core Concept

Medical LMS + Exam Intelligence Engine + Evidence-Based AI Knowledge System

---

## 🏗️ High-Level Architecture

Users → Platform UI → AI Knowledge Engine → Retrieval → Knowledge Base → Response

Knowledge enters via controlled CMS ingestion pipeline.

---

## 👥 User Roles (Prototype Simulation)

- Student — Ask questions, view answers
- Tutor — Review tools (UI only)
- Admin — Manage sources
- Super Admin — Governance controls

---

## 🧩 Platform Modules

### Core (Phase 1)

- Dashboard
- Source Registry / Knowledge CMS
- Upload & Ingestion
- AI Knowledge Console
- Query Logs / Audit
- Governance Settings

### Intelligence Modules (Phase 2 — UI ready)

- Exam Intelligence
- MCQ Verification Engine
- Guideline Monitoring System
- Analytics

### Future Platform Areas (UI placeholders)

- Courses / LMS
- Question Bank
- Subscription System

---

## 📚 Source Classification Model

| Category | Authority |
|----------|-----------|
Fact Sources (Textbooks) | Highest
Guideline Sources | High
Internal DW-SME Knowledge | Medium
Behaviour Training Sources | Low

Behaviour sources inform patterns but cannot override facts.

---

## 🔄 Core RAG Workflow

Upload → Process → Chunk → Embed → Store  
Query → Filter → Retrieve → Rank → Generate → Cite

---

## 🛡️ Governance Principles

- Retrieval from approved sources only
- Authority hierarchy enforced
- Version awareness
- Human oversight readiness
- Audit logging

---

## 🚀 Phase Strategy

### Phase 1 — Core Knowledge Engine
Functional RAG system + CMS + governance foundations

### Phase 2 — Intelligence & Oversight
Verification, monitoring, analytics, LMS integration

Prototype must visually include Phase 2 modules.