/** Mock filter option lists and sample governed RAG output — UI only. */

import type { SourceCategory } from "@/data/mocks/sources";

export const mockFilterOptions = {
  examPrograms: [
    "ABIM Internal Medicine",
    "Royal College (UK)",
    "USMLE Step 2 CK",
    "MCCQE Part I",
    "Local DW-SME program",
  ],
  courses: [
    "Core Clinical Medicine",
    "Cardiovascular block",
    "Ambulatory care",
    "Board review intensive",
  ],
  modules: [
    "CVS — hypertension",
    "CVS — heart failure",
    "Endocrine — diabetes",
    "Renal — CKD",
    "Pulmonary — asthma",
  ],
  topics: [
    "Hypertension — first-line therapy",
    "Lipid management",
    "Heart failure with reduced EF",
    "Type 2 diabetes — pharmacotherapy",
    "CKD staging & referral",
  ],
  sourceTypes: ["Fact (textbook)", "Guideline", "Internal DW-SME", "Behaviour (non-authoritative)"],
} as const;

export type GovernedCitation = {
  id: string;
  /** Short line or excerpt for the citation row. */
  text: string;
  /** Used to filter citations when a tier is disabled in governance. */
  tier: SourceCategory;
  /** Display name from source registry / backend. */
  sourceName?: string;
  /** Raw authority label from backend (e.g. Highest, High). */
  authorityLevel?: string;
  /** Human-readable page or range, e.g. "p. 12" or "pp. 12–14". */
  pageLabel?: string;
  sectionTitle?: string;
};

export type RetrievalSummaryPanel = {
  activeSourceCategories: string[];
  inactiveSourceCategories: string[];
  appliedAuthorityLogic: string;
  filtersApplied: string;
  policyModeSummary: string;
  eligibleSourcesSample: { name: string; category: string; version: string; retrievalPriority: number }[];
};

export type GovernedConsoleOutputDraft = Omit<MockAiConsoleOutput, "retrievalSummary">;

export type MockAiConsoleOutput = {
  mainExplanation: string;
  citations: GovernedCitation[];
  confidence?: string;
  refused?: boolean;
  recentGuidelineUpdate: {
    title: string;
    source: string;
    effectiveDate: string;
    summary: string;
  };
  examIntelligenceNotes: string;
  retrievalSummary: RetrievalSummaryPanel;
};

const placeholderSummary: RetrievalSummaryPanel = {
  activeSourceCategories: [],
  inactiveSourceCategories: [],
  appliedAuthorityLogic: "",
  filtersApplied: "",
  policyModeSummary: "",
  eligibleSourcesSample: [],
};

export const mockAiConsoleOutput: MockAiConsoleOutput = {
  mainExplanation:
    "For uncomplicated hypertension in a non-pregnant adult without compelling indications, first-line agents commonly include thiazide diuretics, dihydropyridine calcium channel blockers, or ACE inhibitors/ARBs. Choice depends on comorbidities (e.g., CKD, diabetes, proteinuria, HFrEF), ethnicity-related response, and tolerability. Many patients require two or more agents to reach goal blood pressure. Lifestyle modification remains foundational alongside pharmacotherapy.",
  citations: [
    {
      id: "1",
      tier: "Guideline",
      text: "Society clinical practice guideline — Hypertension diagnosis and management (2023.4), § pharmacologic therapy.",
    },
    {
      id: "2",
      tier: "Fact",
      text: "Harrison's Principles of Internal Medicine (2024.2) — systemic arterial hypertension.",
    },
    {
      id: "3",
      tier: "Internal DW-SME",
      text: "Internal DW-SME exam blueprint — cardiovascular learning objectives (2025.1).",
    },
  ],
  recentGuidelineUpdate: {
    title: "Lipid targets subsection revised",
    source: "Society clinical practice guideline — cardiology (2023.4)",
    effectiveDate: "2025-04-01",
    summary:
      "Non-statin add-on therapy thresholds were updated for secondary prevention when LDL-C remains above goal on maximally tolerated statin. Cross-check lipid section before citing LDL thresholds in answers.",
  },
  examIntelligenceNotes:
    "High-yield: exam items often pair “first visit, no comorbidities” with thiazide vs CCB vs ACE/ARB selection; know compelling indications for RAAS blockade (e.g., proteinuria, HFrEF, diabetes with CKD). Behaviour sources may illustrate communication but must not override guideline facts in retrieval ranking.",
  retrievalSummary: placeholderSummary,
};

/** Default question shown in the console (editable in UI). */
export const mockDefaultQuestion =
  "Outline first-line pharmacologic options for essential hypertension in an adult without pregnancy or compelling indications, and note when combination therapy is typical.";
