import type { GovernedConsoleOutputDraft, MockAiConsoleOutput, RetrievalSummaryPanel } from "@/data/mocks/ai-console";
import type { GovernanceState } from "@/data/mocks/governance";
import type { MockQueryLog } from "@/data/mocks/query-logs";
import type { MockSourceRow, SourceCategory } from "@/data/mocks/sources";
import {
  buildAuthorityLogicLine,
  buildPolicyModeLine,
  categoryActivationLabels,
  listEligibleSources,
  sourceCategoriesUsedForAudit,
} from "@/lib/governance-retrieval";
import { newClientId } from "@/lib/map-ingestion-submission";

const BASE_QUERIES_TODAY = 38;

export { BASE_QUERIES_TODAY };

export type GovernedQueryInput = {
  question: string;
  sourceType?: "pdf" | "url" | "text" | "";
  sourceCategory?: string;
  authorityTier?: string;
  specialty?: string;
  examProgram?: string;
  course?: string;
  module?: string;
  topic?: string;
  guidelineOnly?: boolean;
  textbookOnly?: boolean;
};

function gc(id: string, text: string, tier: SourceCategory) {
  return { id, text, tier };
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function simulateRetrievalDelay() {
  await delay(850 + Math.floor(Math.random() * 400));
}

/** Map UI source type to audit string for logs (legacy helper; prefer sourceCategoriesUsedForAudit). */
export function sourceCategoriesForLog(sourceType: string): string {
  if (sourceType.includes("Guideline") && !sourceType.includes("Internal")) {
    return "Fact, Guideline, Internal DW-SME";
  }
  if (sourceType.includes("Fact")) {
    return "Fact, Guideline";
  }
  if (sourceType.includes("Internal")) {
    return "Internal DW-SME, Guideline, Fact";
  }
  if (sourceType.includes("Behaviour")) {
    return "Guideline, Fact, Behaviour (non-clinical override)";
  }
  return "Fact, Guideline, Internal DW-SME";
}

export function filtersSummary(input: GovernedQueryInput): string {
  const entries: string[] = [];
  if (input.sourceType) entries.push(`source_type=${input.sourceType}`);
  if (input.sourceCategory) entries.push(`category=${input.sourceCategory}`);
  if (input.authorityTier) entries.push(`authority=${input.authorityTier}`);
  if (input.specialty) entries.push(`specialty=${input.specialty}`);
  if (input.examProgram) entries.push(`exam=${input.examProgram}`);
  if (input.course) entries.push(`course=${input.course}`);
  if (input.module) entries.push(`module=${input.module}`);
  if (input.topic) entries.push(`topic=${input.topic}`);
  if (input.guidelineOnly) entries.push("guideline-only");
  if (input.textbookOnly) entries.push("textbook-only");
  return entries.length > 0 ? entries.join(" · ") : "searching all eligible sources";
}

export function filtersExpanded(input: GovernedQueryInput): string {
  const lines: string[] = [];
  if (input.sourceType) lines.push(`Source type: ${input.sourceType}`);
  if (input.sourceCategory) lines.push(`Source category: ${input.sourceCategory}`);
  if (input.authorityTier) lines.push(`Authority tier: ${input.authorityTier}`);
  if (input.specialty) lines.push(`Specialty: ${input.specialty}`);
  if (input.examProgram) lines.push(`Exam program: ${input.examProgram}`);
  if (input.course) lines.push(`Course: ${input.course}`);
  if (input.module) lines.push(`Module: ${input.module}`);
  if (input.topic) lines.push(`Topic: ${input.topic}`);
  if (input.guidelineOnly) lines.push("Guideline-only narrowing: enabled");
  if (input.textbookOnly) lines.push("Textbook-only narrowing: enabled");
  if (lines.length === 0) lines.push("No optional filters selected (all eligible governed sources).");
  lines.push("Authority ranking: Fact > Guideline > Internal DW-SME > Behaviour");
  return lines.join("\n");
}

export function filtersExpandedWithGovernance(input: GovernedQueryInput, g: GovernanceState): string {
  const { active, inactive } = categoryActivationLabels(g);
  return [
    filtersExpanded(input),
    `Governance — active tiers: ${active.join(", ") || "none"}`,
    `Governance — inactive tiers: ${inactive.join(", ") || "none"}`,
    buildAuthorityLogicLine(g),
    buildPolicyModeLine(g),
  ].join("\n");
}

/** Deterministic-ish mock draft from question + topic (realistic medical/academic tone). */
export function generateMockRagOutput(input: GovernedQueryInput): GovernedConsoleOutputDraft {
  const q = `${input.question} ${input.topic}`.toLowerCase();

  if (q.includes("diabet") || q.includes("t2dm") || q.includes("glucose")) {
    return {
      mainExplanation:
        "For most non-pregnant adults with newly diagnosed type 2 diabetes mellitus, metformin is the usual first-line pharmacologic agent when not contraindicated (e.g., eGFR thresholds, acute illness, contrast protocols). When HbA1c is substantially above goal or symptomatic hyperglycemia is present, dual therapy may be initiated earlier. Selection of second-line agents should align with cardiorenal comorbidity, hypoglycemia risk, weight goals, and cost — GLP-1 receptor agonists or SGLT2 inhibitors are often prioritized when ASCVD, HF, or CKD co-exist. Patient education, nutrition, and physical activity counseling remain foundational alongside pharmacotherapy.",
      citations: [
        gc("1", "American Diabetes Association — Standards of Care in Diabetes (professional guideline synopsis; mock citation).", "Guideline"),
        gc("2", "Harrison's Principles of Internal Medicine — Diabetes mellitus: diagnosis and classification (excerpt).", "Fact"),
        gc("3", "Internal DW-SME curriculum map — Endocrine / diabetes learning objectives (approved program artifact).", "Internal DW-SME"),
      ],
      recentGuidelineUpdate: {
        title: "CKD staging thresholds referenced in diabetes pharmacotherapy section",
        source: "National / society diabetes care standard (mock registry link)",
        effectiveDate: "2025-03-15",
        summary:
          "Footnote added clarifying eGFR cutoffs for metformin continuation and when to prefer SGLT2i/GLP-1 RA for cardiorenal benefit. Verify local formulary and renal lab reporting before applying thresholds in teaching cases.",
      },
      examIntelligenceNotes:
        "High-yield pattern: exam stems often embed ASCVD/HF/CKD to force GLP-1 RA or SGLT2i selection over sulfonylureas. Watch for pregnancy, type 1 diabetes masquerading as T2DM, and sick-day rules. Behaviour modules may show motivational interviewing — citations must still come from Fact/Guideline tiers for clinical claims.",
    };
  }

  if (q.includes("lipid") || q.includes("statin") || q.includes("ldl")) {
    return {
      mainExplanation:
        "For secondary prevention of atherosclerotic cardiovascular disease, high-intensity statin therapy is generally preferred when tolerated, with LDL-C treated as a key modifiable target alongside non-lipid risk factors. If goals are not met on maximally tolerated statin, ezetimibe is commonly added; PCSK9 inhibitors may be considered in selected very-high-risk patients per guideline criteria. Statin-associated symptoms should be evaluated for alternative causes before discontinuation, and shared decision-making should address absolute risk reduction and adherence barriers.",
      citations: [
        gc("1", "Society cardiology / prevention guideline — lipid management (mock section § secondary prevention).", "Guideline"),
        gc("2", "Harrison's Principles of Internal Medicine — Disorders of lipid metabolism (excerpt).", "Fact"),
      ],
      recentGuidelineUpdate: {
        title: "Non-statin add-on therapy thresholds revised",
        source: "Society clinical practice guideline — cardiology (mock)",
        effectiveDate: "2025-04-01",
        summary:
          "Add-on therapy intensification criteria updated for patients on maximally tolerated statin with LDL-C above goal — cross-check table before citing absolute thresholds in assessments.",
      },
      examIntelligenceNotes:
        "Board-style traps: distinguish primary vs secondary prevention intensities; know contraindications and pregnancy; PCSK9i eligibility language. If a question cites ‘statin intolerance,’ be prepared to discuss diagnostic evaluation and stepwise alternatives.",
    };
  }

  if (q.includes("heart failure") || q.includes("hfref") || q.includes("hfp")) {
    return {
      mainExplanation:
        "Heart failure therapy is stratified by phenotype (e.g., HFrEF vs HFpEF) and comorbidities. For HFrEF, foundational therapy commonly includes evidence-based beta blockade, renin–angiotensin system modulation (ACEi/ARB/ARNI), mineralocorticoid receptor antagonists where appropriate, and SGLT2 inhibitors with proven benefit — titrated as tolerated. Device therapy and advanced options are reserved for selected patients after optimization. Volume status, blood pressure, renal function, and potassium require coordinated monitoring during titration.",
      citations: [
        gc("1", "Society heart failure guideline — pharmacologic therapy for HFrEF (mock).", "Guideline"),
        gc("2", "Harrison's Principles of Internal Medicine — Heart failure (excerpt).", "Fact"),
        gc("3", "Internal DW-SME case bank — HF titration checkpoints (non-authoritative teaching notes).", "Internal DW-SME"),
      ],
      recentGuidelineUpdate: {
        title: "ARNI initiation sequence clarified for outpatient titration",
        source: "HF society collaborative statement (mock)",
        effectiveDate: "2025-02-20",
        summary:
          "Added sequencing guidance when transitioning from ACEi to ARNI, including washout intervals and monitoring cadence — relevant when teaching guideline-concordant order sets.",
      },
      examIntelligenceNotes:
        "Classic exam themes: contraindications, K+ monitoring with MRA, and which therapies reduce mortality vs symptoms only. Compare GDMT pillars; avoid relying on behaviour-tier examples for mortality claims.",
    };
  }

  return {
    mainExplanation:
      "For uncomplicated hypertension in a non-pregnant adult without compelling indications, first-line agents commonly include thiazide diuretics, dihydropyridine calcium channel blockers, or ACE inhibitors/ARBs. Choice depends on comorbidities (e.g., CKD, diabetes, proteinuria, HFrEF), ethnicity-related response, and tolerability. Many patients require two or more agents to reach goal blood pressure. Lifestyle modification remains foundational alongside pharmacotherapy.",
    citations: [
      gc("1", "Society clinical practice guideline — Hypertension diagnosis and management (mock), § pharmacologic therapy.", "Guideline"),
      gc("2", "Harrison's Principles of Internal Medicine — Systemic arterial hypertension (excerpt).", "Fact"),
      gc("3", "Internal DW-SME exam blueprint — cardiovascular learning objectives (mock).", "Internal DW-SME"),
    ],
    recentGuidelineUpdate: {
      title: "Ambulatory BP monitoring documentation expectations",
      source: "Joint hypertension working group addendum (mock)",
      effectiveDate: "2025-03-01",
      summary:
        "Clarifies when out-of-office confirmation is expected before intensifying therapy in adults with variable clinic readings — align teaching cases with documentation examples in the governed corpus.",
    },
    examIntelligenceNotes:
      "High-yield: ‘first visit, no comorbidities’ often maps to thiazide vs CCB vs ACE/ARB selection; know compelling indications for RAAS blockade (e.g., proteinuria, HFrEF, diabetes with CKD). Behaviour sources may illustrate communication skills but cannot override Fact/Guideline retrieval ranking for clinical claims.",
  };
}

function firstEnabledTier(governance: GovernanceState): SourceCategory | null {
  const order: SourceCategory[] = ["Fact", "Guideline", "Internal DW-SME", "Behaviour"];
  for (const t of order) {
    if (governance.categoryRetrievalEnabled[t]) return t;
  }
  return null;
}

export function finalizeGovernedConsoleOutput(
  draft: GovernedConsoleOutputDraft,
  governance: GovernanceState,
  sources: MockSourceRow[],
  input: GovernedQueryInput
): MockAiConsoleOutput {
  const eligible = listEligibleSources(sources, governance);
  const filteredCitations = draft.citations.filter((c) => governance.categoryRetrievalEnabled[c.tier]);

  const fallbackTier = firstEnabledTier(governance);
  const citations =
    filteredCitations.length > 0
      ? filteredCitations
      : fallbackTier
        ? [
            gc(
              "gov",
              "No citation tiers matched current governance filters — enable the relevant source tier or activate sources in the registry (mock).",
              fallbackTier
            ),
          ]
        : [];

  let recentGuidelineUpdate = draft.recentGuidelineUpdate;
  if (!governance.guidelineUpdatePolicyEnabled) {
    recentGuidelineUpdate = {
      title: "Guideline update surfacing disabled",
      source: "Governance policy",
      effectiveDate: "—",
      summary: "Guideline delta panels are turned off in Governance Settings. Re-enable to show monitored update context.",
    };
  }

  let examIntelligenceNotes = draft.examIntelligenceNotes;
  if (!governance.examIntelligencePolicyEnabled) {
    examIntelligenceNotes =
      "Exam intelligence notes are disabled by governance policy. Enable “Exam intelligence mode policy” under Governance Settings to restore high-yield commentary.";
  }

  const { active, inactive } = categoryActivationLabels(governance);
  const retrievalSummary: RetrievalSummaryPanel = {
    activeSourceCategories: active,
    inactiveSourceCategories: inactive,
    appliedAuthorityLogic: buildAuthorityLogicLine(governance),
    filtersApplied: filtersSummary(input),
    policyModeSummary: buildPolicyModeLine(governance),
    eligibleSourcesSample: eligible.slice(0, 6).map((s) => ({
      name: s.name,
      category: s.category,
      version: s.version,
      retrievalPriority: s.retrievalPriority,
    })),
  };

  return {
    ...draft,
    citations,
    recentGuidelineUpdate,
    examIntelligenceNotes,
    retrievalSummary,
  };
}

export function buildQueryLogFromRun(
  input: GovernedQueryInput,
  output: MockAiConsoleOutput,
  governance: GovernanceState,
  eligibleSources: MockSourceRow[]
): MockQueryLog {
  const id = newClientId("q");
  const timestamp = new Date().toISOString();
  const filters = filtersSummary(input);
  const sourceCategoriesUsed = sourceCategoriesUsedForAudit(governance, input.sourceType);

  const sourcesUsed = eligibleSources.slice(0, 8).map((s) => ({
    name: s.name,
    category: s.category,
    version: s.version,
  }));

  return {
    id,
    queryText: input.question.trim() || "(empty query)",
    timestamp,
    filters,
    sourceCategoriesUsed,
    answerStatus: "success",
    detail: {
      retrievalSummary: output.retrievalSummary.appliedAuthorityLogic,
      chunksRetrieved: Math.min(
        governance.retrievalPolicy.maxChunksTotal,
        6 + Math.floor(Math.random() * 6)
      ),
      latencyMs: 1200 + Math.floor(Math.random() * 900),
      citationCount: output.citations.length,
      model: "gpt-4.1 (governed RAG · mock)",
      filtersExpanded: filtersExpandedWithGovernance(input, governance),
      sourcesUsed,
      answerExcerpt: output.mainExplanation.slice(0, 220) + (output.mainExplanation.length > 220 ? "…" : ""),
    },
  };
}
