import type { GovernanceState } from "@/data/mocks/governance";
import type { MockSourceRow, SourceCategory } from "@/data/mocks/sources";

const ALL_CATEGORIES: SourceCategory[] = ["Fact", "Guideline", "Internal DW-SME", "Behaviour"];

export function isSourceEligibleForRetrieval(source: MockSourceRow, g: GovernanceState): boolean {
  if (source.status !== "active") return false;
  if (!g.categoryRetrievalEnabled[source.category]) return false;
  if (g.retrievalPolicy.blockUnapprovedSources) {
    const ok = source.ingestionStatus === "indexed" || source.ingestionStatus === "stale";
    if (!ok) return false;
  }
  return true;
}

export function listEligibleSources(sources: MockSourceRow[], g: GovernanceState): MockSourceRow[] {
  return [...sources].filter((s) => isSourceEligibleForRetrieval(s, g)).sort((a, b) => {
    if (a.retrievalPriority !== b.retrievalPriority) return a.retrievalPriority - b.retrievalPriority;
    return a.name.localeCompare(b.name);
  });
}

export function categoryActivationLabels(g: GovernanceState): {
  active: string[];
  inactive: string[];
} {
  const active = ALL_CATEGORIES.filter((c) => g.categoryRetrievalEnabled[c]).map(labelForCategory);
  const inactive = ALL_CATEGORIES.filter((c) => !g.categoryRetrievalEnabled[c]).map(labelForCategory);
  return { active, inactive };
}

function labelForCategory(c: SourceCategory): string {
  switch (c) {
    case "Fact":
      return "Fact";
    case "Guideline":
      return "Guideline";
    case "Internal DW-SME":
      return "Internal DW-SME";
    case "Behaviour":
      return "Behaviour";
    default:
      return c;
  }
}

export function buildAuthorityLogicLine(g: GovernanceState): string {
  const w = g.authorityWeights;
  const weightStr = w.map((x) => `${x.shortLabel} ${x.weight}`).join(" · ");
  const p = g.retrievalPolicy;
  return `${weightStr} · clinical floor: ${p.minTierForClinicalAnswers} · similarity ≥ ${p.similarityThreshold.toFixed(2)} · max ${p.maxChunksTotal} chunks · behaviour cap ${p.maxBehaviourChunks}`;
}

export function buildPolicyModeLine(g: GovernanceState): string {
  const p = g.retrievalPolicy;
  return `Conflict policy: ${p.enforceGuidelineWhenConflict ? "prefer guideline" : "score-only"} · unapproved block: ${p.blockUnapprovedSources ? "on" : "off"} · version-aware guidelines: ${p.versionAwareGuidelines ? "on" : "off"} · guideline panels: ${g.guidelineUpdatePolicyEnabled ? "on" : "off"} · exam intelligence: ${g.examIntelligencePolicyEnabled ? "on" : "off"}`;
}

export function sourceCategoriesUsedForAudit(g: GovernanceState, inputSourceType?: string): string {
  const { active } = categoryActivationLabels(g);
  if (active.length === 0) return "— (no tiers enabled)";
  const filterNote = inputSourceType ? ` · console filter: ${inputSourceType}` : "";
  return `${active.join(", ")}${filterNote}`;
}
