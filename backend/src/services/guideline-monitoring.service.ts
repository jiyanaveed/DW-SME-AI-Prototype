import { dbPool } from "../db/client";

/** Stable UUIDs for seeded NICE / ESC / WHO rows (reproducible FKs). */
export const SEED_SOURCE_IDS = {
  nice: "a0000001-0000-4000-8000-000000000001",
  esc: "a0000001-0000-4000-8000-000000000002",
  who: "a0000001-0000-4000-8000-000000000003",
} as const;

const DDL = `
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

CREATE INDEX IF NOT EXISTS idx_guideline_sources_active
  ON guideline_monitored_sources (deleted_at)
  WHERE deleted_at IS NULL;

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

CREATE INDEX IF NOT EXISTS idx_guideline_updates_source ON guideline_update_records (monitored_source_id);
CREATE INDEX IF NOT EXISTS idx_guideline_updates_detected ON guideline_update_records (detected_at DESC);
`;

export async function ensureGuidelineMonitoringSchema(): Promise<void> {
  await dbPool.query(DDL);
}

function addOneYearIso(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

export async function seedGuidelineMonitoringIfEmpty(): Promise<void> {
  const c = await dbPool.query(
    "SELECT count(*)::int AS n FROM guideline_monitored_sources WHERE deleted_at IS NULL"
  );
  const n = c.rows[0]?.n ?? 0;
  if (n > 0) return;

  await dbPool.query("BEGIN");
  try {
    await dbPool.query(
      `INSERT INTO guideline_monitored_sources (
        id, source_name, organization, source_url, specialty_tags, refresh_schedule, timezone,
        auto_ingest_on_change, active, last_checked_at, next_refresh_at
      ) VALUES
      ($1, $2, $3, $4, $5::jsonb, $6, $7, false, true, $8::timestamptz, $9::timestamptz),
      ($10, $11, $12, $13, $14::jsonb, $15, $16, true, true, $17::timestamptz, $18::timestamptz),
      ($19, $20, $21, $22, $23::jsonb, $24, $25, false, true, $26::timestamptz, $27::timestamptz)
      `,
      [
        SEED_SOURCE_IDS.nice,
        "NICE guidance & pathways",
        "National Institute for Health and Care Excellence (UK)",
        "https://www.nice.org.uk/guidance",
        JSON.stringify(["Cardiovascular", "Diabetes", "Preventive care"]),
        "Daily 4:00 AM",
        "Europe/London",
        "2026-04-05T04:02:00Z",
        "2026-04-06T04:00:00Z",
        SEED_SOURCE_IDS.esc,
        "ESC Clinical Practice Guidelines",
        "European Society of Cardiology",
        "https://www.escardio.org/Guidelines",
        JSON.stringify(["Cardiovascular", "Heart failure", "Prevention"]),
        "Daily 4:15 AM",
        "Europe/Zurich",
        "2026-04-05T04:18:00Z",
        "2026-04-06T04:15:00Z",
        SEED_SOURCE_IDS.who,
        "WHO guideline publications",
        "World Health Organization",
        "https://www.who.int/publications/who-guidelines",
        JSON.stringify(["Global health", "Hypertension", "Noncommunicable disease"]),
        "Daily 5:00 AM",
        "UTC",
        "2026-04-05T05:03:00Z",
        "2026-04-06T05:00:00Z",
      ]
    );

    const ins = [
      {
        sid: SEED_SOURCE_IDS.esc,
        title: "Dyslipidaema management — LDL targets in very high-risk ASCVD",
        org: "European Society of Cardiology",
        url: "https://www.escardio.org/Guidelines",
        tags: ["Cardiovascular", "Lipids", "Prevention"],
        ct: "clinical_target_change",
        sev: "high",
        st: "under_review",
        eff: "2025-08-01",
        det: "2025-08-02T04:22:00Z",
        sum: "LDL-C goal strengthened for very high-risk secondary prevention; earlier consideration of combination therapy when goals not met on statin.",
        old: "LDL-C <70 mg/dL (<1.8 mmol/L) for very high-risk patients on maximally tolerated statin.",
        neu: "LDL-C <55 mg/dL (<1.4 mmol/L) for recurrent ASCVD events within 24 months; escalate therapy per stepped algorithm including PCSK9 inhibitors when indicated.",
        dual: addOneYearIso("2025-08-01"),
        rua: true,
        topics: ["Secondary ASCVD prevention", "PCSK9 inhibitors", "Lipid clinic pathways"],
        mcq: { summary: "9 items", items: ["CV-140 — LDL thresholds", "CV-141 — PCSK9 criteria", "Shelf B — lipids timed block"] },
        exp: { summary: "4 explainers", items: ["Lipid management one-pager v2024", "ASCVD risk communication slide"] },
        crs: { summary: "2 modules", items: ["Cardiology rotation — prevention week", "Board review — lipids"] },
        notes: "Awaiting sign-off from lipid lead; MCQ rationales need numeric alignment.",
        owner: "Dr. A. Okonkwo",
        aing: true,
        ing: false,
        ai: ["LDL targets", "PCSK9", "ASCVD secondary prevention"],
      },
      {
        sid: SEED_SOURCE_IDS.nice,
        title: "Hypertension in adults: diagnosis and management (NG136) — BP targets",
        org: "National Institute for Health and Care Excellence (UK)",
        url: "https://www.nice.org.uk/guidance/ng136",
        tags: ["Hypertension", "Primary care"],
        ct: "minor_update",
        sev: "medium",
        st: "ingested",
        eff: "2023-03-01",
        det: "2023-02-28T05:01:00Z",
        sum: "Clarified ambulatory monitoring intervals; BP targets for adults under 80 unchanged in substance — dual window closed.",
        old: "Clinic BP target <140/90 mmHg for most adults under 80 without comorbidity-driven exceptions.",
        neu: "Same numeric targets; emphasis on out-of-office confirmation and repeat ABPM cadence when white-coat suspected.",
        dual: addOneYearIso("2023-03-01"),
        rua: false,
        topics: ["Hypertension", "Ambulatory monitoring"],
        mcq: { summary: "4 items", items: ["GP-210", "GP-211"] },
        exp: { summary: "2 PDFs", items: ["HTN quick reference 2023"] },
        crs: { summary: "1 course", items: ["Primary care block — cardiovascular"] },
        notes: "Ingested snapshot 2023-Q2. Prior guidance retained in admin history only.",
        owner: "Programme admin",
        aing: false,
        ing: true,
        ai: [] as string[],
      },
      {
        sid: SEED_SOURCE_IDS.who,
        title: "WHO HEARTS technical package — hypertension pharmacologic step care (2026 revision)",
        org: "World Health Organization",
        url: "https://www.who.int/publications/i/item/9789240153119",
        tags: ["Hypertension", "Global health"],
        ct: "major_revision",
        sev: "critical",
        st: "new",
        eff: "2026-01-10",
        det: "2026-01-11T05:10:00Z",
        sum: "Revised preferred first-line classes in resource-variable settings; thiazide diuretics and CCBs repositioned in step algorithm.",
        old: "First-line: ACE inhibitor or ARB where available; thiazide or CCB as alternatives per context.",
        neu: "Context-tiered first-line: low-dose thiazide or long-acting CCB in settings without easy RAAS monitoring; ACEi/ARB when follow-up and labs available.",
        dual: addOneYearIso("2026-01-10"),
        rua: true,
        topics: ["Hypertension", "Global health", "Pharmacologic sequencing"],
        mcq: { summary: "11 items", items: ["WHO-HTN-01…03", "Global health MCQ pack"] },
        exp: { summary: "6 assets", items: ["HEARTS slide deck", "Tutor briefing — WHO step care"] },
        crs: { summary: "3 cohorts", items: ["FM clerkship — global health", "Internal medicine — HTN week"] },
        notes: "",
        owner: null as string | null,
        aing: false,
        ing: false,
        ai: ["First-line antihypertensives", "WHO HEARTS", "ACE inhibitor access"],
      },
      {
        sid: SEED_SOURCE_IDS.nice,
        title: "Type 2 diabetes in adults — glycaemic targets (older adults & frailty)",
        org: "National Institute for Health and Care Excellence (UK)",
        url: "https://www.nice.org.uk/guidance/ng28",
        tags: ["Diabetes", "Older adults"],
        ct: "clinical_target_change",
        sev: "high",
        st: "sent_content_review",
        eff: "2025-11-01",
        det: "2025-10-30T04:55:00Z",
        sum: "Tighter individualization of HbA1c goals for older adults with hypoglycaemia burden; shared decision-making documentation required.",
        old: "HbA1c <7.0% (53 mmol/mol) for most adults without recurrent hypoglycaemia.",
        neu: "HbA1c <8.0% (64 mmol/mol) when severe hypoglycaemia history or limited life expectancy — document trade-offs.",
        dual: addOneYearIso("2025-11-01"),
        rua: true,
        topics: ["Type 2 diabetes", "Older adults", "Hypoglycaemia"],
        mcq: { summary: "5 items", items: ["DM-22", "DM-88"] },
        exp: { summary: "3 slides", items: ["Endocrine goals deck"] },
        crs: { summary: "2 modules", items: ["Ambulatory endocrine", "Geriatrics — diabetes"] },
        notes: "Content team to update case stems with frailty modifiers.",
        owner: "Prof. M. Rahman",
        aing: false,
        ing: false,
        ai: ["HbA1c goals", "Older adults", "Hypoglycaemia"],
      },
      {
        sid: SEED_SOURCE_IDS.esc,
        title: "Chronic heart failure — pharmacological therapy (HFrEF) sequencing",
        org: "European Society of Cardiology",
        url: "https://www.escardio.org/Guidelines",
        tags: ["Heart failure", "Pharmacotherapy"],
        ct: "major_revision",
        sev: "high",
        st: "archived",
        eff: "2024-06-01",
        det: "2024-05-30T04:40:00Z",
        sum: "SGLT2 inhibitors integrated as foundational HFrEF therapy independent of diabetes; dual-guidance window ended — learner views show updated default.",
        old: "ACEi/ARB/ARNI, beta-blocker, MRA sequence; add SGLT2 after conventional pillars if diabetes present.",
        neu: "SGLT2 inhibitor as fourth pillar for HFrEF regardless of diabetes when eGFR and volume status allow.",
        dual: addOneYearIso("2024-06-01"),
        rua: false,
        topics: ["HFrEF", "SGLT2 inhibitors", "GDMT"],
        mcq: { summary: "7 items", items: ["HF-09 series"] },
        exp: { summary: "5 lectures", items: ["HF boot camp 2024"] },
        crs: { summary: "1 boot camp", items: ["Cardiology boot camp — HF day"] },
        notes: "Archive retained for audit; prior recommendation visible in history only.",
        owner: "Course director",
        aing: true,
        ing: true,
        ai: [] as string[],
      },
      {
        sid: SEED_SOURCE_IDS.who,
        title: "CVD risk communication — editorial clarification on chart footnotes",
        org: "World Health Organization",
        url: "https://www.who.int/",
        tags: ["CVD risk", "Prevention"],
        ct: "editorial",
        sev: "low",
        st: "acknowledged",
        eff: "2026-02-20",
        det: "2026-02-21T05:02:00Z",
        sum: "Footnote to risk charts clarified; no change to treatment thresholds.",
        old: "Footnote 4 referenced outdated trial acronym list.",
        neu: "Footnote 4 updated to current trial registry IDs — thresholds unchanged.",
        dual: addOneYearIso("2026-02-20"),
        rua: true,
        topics: ["Risk communication"],
        mcq: { summary: "0 items", items: [] },
        exp: { summary: "1 PDF", items: ["CVD risk one-pager"] },
        crs: { summary: "0 modules", items: [] },
        notes: "No curriculum action; dual window active for transparency only.",
        owner: "Curriculum admin",
        aing: false,
        ing: false,
        ai: ["CVD risk charts"],
      },
    ];

    for (const row of ins) {
      await dbPool.query(
        `INSERT INTO guideline_update_records (
          monitored_source_id, title, organization, source_url, specialty_tags, change_type, severity, status,
          effective_date, detected_at, summary, old_recommendation_summary, new_recommendation_summary,
          show_dual_knowledge_until, recent_update_active, impacted_topics, impacted_mcqs, impacted_explanations,
          impacted_courses, reviewer_notes, review_owner, auto_ingest_on_change, ingested_to_knowledge_base,
          ai_dual_guidance_topics
        ) VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9::date, $10::timestamptz, $11, $12, $13, $14::date, $15,
          $16::jsonb, $17::jsonb, $18::jsonb, $19::jsonb, $20, $21, $22, $23, $24::jsonb)`,
        [
          row.sid,
          row.title,
          row.org,
          row.url,
          JSON.stringify(row.tags),
          row.ct,
          row.sev,
          row.st,
          row.eff,
          row.det,
          row.sum,
          row.old,
          row.neu,
          row.dual,
          row.rua,
          JSON.stringify(row.topics),
          JSON.stringify(row.mcq),
          JSON.stringify(row.exp),
          JSON.stringify(row.crs),
          row.notes,
          row.owner,
          row.aing,
          row.ing,
          JSON.stringify(row.ai),
        ]
      );
    }

    await dbPool.query("COMMIT");
    console.info("[guideline-monitoring] seeded NICE, ESC, WHO and sample update records");
  } catch (e) {
    await dbPool.query("ROLLBACK");
    throw e;
  }
}

export async function listMonitoredSources(): Promise<Record<string, unknown>[]> {
  const r = await dbPool.query(
    `SELECT id, source_name, organization, source_url, specialty_tags, refresh_schedule, timezone,
            auto_ingest_on_change, active, last_checked_at, next_refresh_at, deleted_at, created_at, updated_at
     FROM guideline_monitored_sources
     WHERE deleted_at IS NULL
     ORDER BY organization ASC`
  );
  return r.rows;
}

export async function createMonitoredSource(input: {
  source_name: string;
  organization: string;
  source_url: string;
  specialty_tags: string[];
  refresh_schedule: string;
  timezone: string;
  auto_ingest_on_change: boolean;
  active: boolean;
}): Promise<Record<string, unknown>> {
  const now = new Date();
  const next = new Date(now.getTime() + 86400 * 1000);
  const r = await dbPool.query(
    `INSERT INTO guideline_monitored_sources (
      source_name, organization, source_url, specialty_tags, refresh_schedule, timezone,
      auto_ingest_on_change, active, last_checked_at, next_refresh_at
    ) VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9::timestamptz, $10::timestamptz)
    RETURNING id, source_name, organization, source_url, specialty_tags, refresh_schedule, timezone,
              auto_ingest_on_change, active, last_checked_at, next_refresh_at, deleted_at, created_at, updated_at`,
    [
      input.source_name,
      input.organization,
      input.source_url,
      JSON.stringify(input.specialty_tags),
      input.refresh_schedule,
      input.timezone,
      input.auto_ingest_on_change,
      input.active,
      now.toISOString(),
      next.toISOString(),
    ]
  );
  return r.rows[0]!;
}

export async function updateMonitoredSource(
  id: string,
  patch: Partial<{
    source_name: string;
    organization: string;
    source_url: string;
    specialty_tags: string[];
    refresh_schedule: string;
    timezone: string;
    auto_ingest_on_change: boolean;
    active: boolean;
    last_checked_at: string | null;
    next_refresh_at: string | null;
  }>
): Promise<Record<string, unknown> | null> {
  const fields: string[] = [];
  const vals: unknown[] = [];
  let i = 1;
  const push = (col: string, val: unknown) => {
    fields.push(`${col} = $${i}`);
    vals.push(val);
    i += 1;
  };
  if (patch.source_name !== undefined) push("source_name", patch.source_name);
  if (patch.organization !== undefined) push("organization", patch.organization);
  if (patch.source_url !== undefined) push("source_url", patch.source_url);
  if (patch.specialty_tags !== undefined) push("specialty_tags", JSON.stringify(patch.specialty_tags));
  if (patch.refresh_schedule !== undefined) push("refresh_schedule", patch.refresh_schedule);
  if (patch.timezone !== undefined) push("timezone", patch.timezone);
  if (patch.auto_ingest_on_change !== undefined) push("auto_ingest_on_change", patch.auto_ingest_on_change);
  if (patch.active !== undefined) push("active", patch.active);
  if (patch.last_checked_at !== undefined) push("last_checked_at", patch.last_checked_at);
  if (patch.next_refresh_at !== undefined) push("next_refresh_at", patch.next_refresh_at);
  if (fields.length === 0) {
    const cur = await dbPool.query(
      `SELECT id, source_name, organization, source_url, specialty_tags, refresh_schedule, timezone,
              auto_ingest_on_change, active, last_checked_at, next_refresh_at, deleted_at, created_at, updated_at
       FROM guideline_monitored_sources WHERE id = $1 AND deleted_at IS NULL`,
      [id]
    );
    return cur.rows[0] ?? null;
  }
  fields.push(`updated_at = now()`);
  vals.push(id);
  const q = `UPDATE guideline_monitored_sources SET ${fields.join(", ")} WHERE id = $${i} AND deleted_at IS NULL
    RETURNING id, source_name, organization, source_url, specialty_tags, refresh_schedule, timezone,
              auto_ingest_on_change, active, last_checked_at, next_refresh_at, deleted_at, created_at, updated_at`;
  const r = await dbPool.query(q, vals);
  return r.rows[0] ?? null;
}

export async function softDeleteMonitoredSource(id: string): Promise<boolean> {
  const r = await dbPool.query(
    `UPDATE guideline_monitored_sources SET deleted_at = now(), updated_at = now(), active = false
     WHERE id = $1 AND deleted_at IS NULL`,
    [id]
  );
  return (r.rowCount ?? 0) > 0;
}

export async function listGuidelineUpdates(): Promise<Record<string, unknown>[]> {
  const r = await dbPool.query(
    `SELECT u.id, u.monitored_source_id, u.title, u.organization, u.source_url, u.specialty_tags, u.change_type,
            u.severity, u.status, u.effective_date, u.detected_at, u.summary, u.old_recommendation_summary,
            u.new_recommendation_summary, u.show_dual_knowledge_until, u.recent_update_active, u.impacted_topics,
            u.impacted_mcqs, u.impacted_explanations, u.impacted_courses, u.reviewer_notes, u.review_owner,
            u.auto_ingest_on_change, u.ingested_to_knowledge_base, u.ai_dual_guidance_topics, u.created_at, u.updated_at,
            s.source_name AS monitored_source_name
     FROM guideline_update_records u
     LEFT JOIN guideline_monitored_sources s ON s.id = u.monitored_source_id AND s.deleted_at IS NULL
     ORDER BY u.detected_at DESC`
  );
  return r.rows;
}

export async function patchGuidelineUpdate(
  id: string,
  patch: Record<string, unknown>
): Promise<Record<string, unknown> | null> {
  const allowed = [
    "status",
    "summary",
    "reviewer_notes",
    "review_owner",
    "ingested_to_knowledge_base",
    "recent_update_active",
    "old_recommendation_summary",
    "new_recommendation_summary",
  ] as const;
  const fields: string[] = [];
  const vals: unknown[] = [];
  let i = 1;
  for (const k of allowed) {
    if (k in patch && patch[k] !== undefined) {
      fields.push(`${k} = $${i}`);
      vals.push(patch[k]);
      i += 1;
    }
  }
  if (fields.length === 0) {
    const cur = await dbPool.query(`SELECT * FROM guideline_update_records WHERE id = $1`, [id]);
    return cur.rows[0] ?? null;
  }
  fields.push("updated_at = now()");
  vals.push(id);
  const q = `UPDATE guideline_update_records SET ${fields.join(", ")} WHERE id = $${i}
    RETURNING *`;
  const r = await dbPool.query(q, vals);
  return r.rows[0] ?? null;
}
