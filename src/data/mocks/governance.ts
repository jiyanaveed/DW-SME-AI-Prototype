/** Governance mock data — UI only (02_BACKEND_STRUCTURE + architecture governance principles). */

import type { SourceCategory } from "@/data/mocks/sources";

export type MockSourceToggle = {
  sourceId: string;
  name: string;
  active: boolean;
};

export const mockSourceToggles: MockSourceToggle[] = [
  { sourceId: "src-1", name: "Harrison's Principles (excerpt)", active: true },
  { sourceId: "src-3", name: "Society clinical practice guideline", active: true },
  { sourceId: "src-2", name: "National board exam blueprint", active: true },
  { sourceId: "src-5", name: "Infectious disease rapid reference", active: true },
  { sourceId: "src-4", name: "Communication skills coaching pack", active: false },
];

export type MockHierarchyTier = {
  rank: number;
  category: string;
  description: string;
};

/** Retrieval precedence: lower rank = higher precedence when scores tie. */
export const mockHierarchyTiers: MockHierarchyTier[] = [
  {
    rank: 1,
    category: "Fact (textbook / reference)",
    description: "Highest authority for clinical facts; wins ties against all other tiers.",
  },
  {
    rank: 2,
    category: "Guideline",
    description: "Society and national guidelines; cannot override contradictory Fact-tier evidence.",
  },
  {
    rank: 3,
    category: "Internal DW-SME",
    description: "Program-specific materials and blueprints; scoped to curriculum alignment.",
  },
  {
    rank: 4,
    category: "Behaviour / communication",
    description: "Lowest authority; informs tone and teaching patterns only — never overrides facts.",
  },
];

export type MockAuthorityWeight = {
  id: string;
  label: string;
  shortLabel: string;
  /** Relative weight 0–100 for ranking blend (mock). */
  weight: number;
};

export const mockAuthorityWeights: MockAuthorityWeight[] = [
  { id: "fact", label: "Fact sources", shortLabel: "Fact", weight: 100 },
  { id: "guideline", label: "Guideline sources", shortLabel: "Guideline", weight: 85 },
  { id: "internal", label: "Internal DW-SME", shortLabel: "Internal", weight: 60 },
  { id: "behaviour", label: "Behaviour / coaching", shortLabel: "Behaviour", weight: 25 },
];

export type MockRetrievalPolicy = {
  minTierForClinicalAnswers: string;
  similarityThreshold: number;
  maxChunksTotal: number;
  maxBehaviourChunks: number;
  enforceGuidelineWhenConflict: boolean;
  blockUnapprovedSources: boolean;
  versionAwareGuidelines: boolean;
};

export const mockRetrievalPolicyDefaults: MockRetrievalPolicy = {
  minTierForClinicalAnswers: "Guideline",
  similarityThreshold: 0.72,
  maxChunksTotal: 16,
  maxBehaviourChunks: 2,
  enforceGuidelineWhenConflict: true,
  blockUnapprovedSources: true,
  versionAwareGuidelines: true,
};

/** Program-wide governance (shared local state). */
export type GovernanceState = {
  categoryRetrievalEnabled: Record<SourceCategory, boolean>;
  authorityWeights: MockAuthorityWeight[];
  retrievalPolicy: MockRetrievalPolicy;
  guidelineUpdatePolicyEnabled: boolean;
  examIntelligencePolicyEnabled: boolean;
};

export const defaultGovernanceState: GovernanceState = {
  categoryRetrievalEnabled: {
    Fact: true,
    Guideline: true,
    "Internal DW-SME": true,
    Behaviour: true,
  },
  authorityWeights: [...mockAuthorityWeights],
  retrievalPolicy: { ...mockRetrievalPolicyDefaults },
  guidelineUpdatePolicyEnabled: true,
  examIntelligencePolicyEnabled: true,
};

export function cloneDefaultGovernance(): GovernanceState {
  return {
    ...defaultGovernanceState,
    categoryRetrievalEnabled: { ...defaultGovernanceState.categoryRetrievalEnabled },
    authorityWeights: defaultGovernanceState.authorityWeights.map((w) => ({ ...w })),
    retrievalPolicy: { ...defaultGovernanceState.retrievalPolicy },
  };
}

export const mockMinTierOptions = [
  "Fact",
  "Guideline",
  "Internal DW-SME",
  "Behaviour",
] as const;
