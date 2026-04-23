/**
 * Canonical authority order: index 0 is strongest.
 */
export const AUTHORITY_LEVELS_DESC = ["Highest", "High", "Medium", "Low"] as const;

export type AuthorityLevel = (typeof AUTHORITY_LEVELS_DESC)[number];

/** Strength for comparisons: Highest = 4 … Low = 1. Unknown levels = 0. */
export function authorityRank(level: string): number {
  const idx = AUTHORITY_LEVELS_DESC.indexOf(level as AuthorityLevel);
  if (idx === -1) return 0;
  return AUTHORITY_LEVELS_DESC.length - idx;
}

export type GovernanceConfig = {
  id: string | null;
  authority_weights: unknown;
  retrieval_policy: unknown;
  category_rules: unknown;
  updated_at: Date | null;
};

export type GovernanceConfigUpsert = {
  authority_weights?: unknown;
  retrieval_policy?: unknown;
  category_rules?: unknown;
};

export type EligibleSourcesFilters = {
  category?: string;
  minAuthorityLevel?: AuthorityLevel;
};
