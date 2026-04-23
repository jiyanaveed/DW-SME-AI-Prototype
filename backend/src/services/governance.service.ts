import { dbPool } from "../db/client";
import type { SourceRecord } from "../types/source";
import type { EligibleSourcesFilters, GovernanceConfig, GovernanceConfigUpsert } from "../types/governance";
import { authorityRank } from "../types/governance";

const GOV_SELECT =
  "id, authority_weights, retrieval_policy, category_rules, updated_at";

const SOURCE_SELECT =
  "id, name, category, authority_level, priority, status, version, tags, ingestion_status, created_at";

function defaultGovernanceConfig(): GovernanceConfig {
  return {
    id: null,
    authority_weights: [],
    retrieval_policy: {},
    category_rules: {},
    updated_at: null,
  };
}

/** Valid JSON text for `jsonb` parameters (avoids pg type inference issues). */
function toJsonbString(value: unknown): string {
  return JSON.stringify(value ?? null);
}

function mapGovernanceRow(row: {
  id: string;
  authority_weights: unknown;
  retrieval_policy: unknown;
  category_rules: unknown;
  updated_at: Date;
}): GovernanceConfig {
  return {
    id: row.id,
    authority_weights: row.authority_weights,
    retrieval_policy: row.retrieval_policy,
    category_rules: row.category_rules,
    updated_at: row.updated_at,
  };
}

export async function getGovernanceConfig(): Promise<GovernanceConfig> {
  const { rows } = await dbPool.query<{
    id: string;
    authority_weights: unknown;
    retrieval_policy: unknown;
    category_rules: unknown;
    updated_at: Date;
  }>(
    `SELECT ${GOV_SELECT} FROM governance_config ORDER BY updated_at DESC LIMIT 1`
  );
  const row = rows[0];
  if (!row) {
    return defaultGovernanceConfig();
  }
  return mapGovernanceRow(row);
}

export async function upsertGovernanceConfig(input: GovernanceConfigUpsert): Promise<GovernanceConfig> {
  const current = await getGovernanceConfig();
  const authority_weights =
    input.authority_weights !== undefined ? input.authority_weights : current.authority_weights;
  const retrieval_policy =
    input.retrieval_policy !== undefined ? input.retrieval_policy : current.retrieval_policy;
  const category_rules =
    input.category_rules !== undefined ? input.category_rules : current.category_rules;

  const aw = toJsonbString(authority_weights);
  const rp = toJsonbString(retrieval_policy);
  const cr = toJsonbString(category_rules);

  if (current.id) {
    const { rows } = await dbPool.query<{
      id: string;
      authority_weights: unknown;
      retrieval_policy: unknown;
      category_rules: unknown;
      updated_at: Date;
    }>(
      `UPDATE governance_config
       SET authority_weights = $1::jsonb,
           retrieval_policy = $2::jsonb,
           category_rules = $3::jsonb,
           updated_at = now()
       WHERE id = $4::uuid
       RETURNING ${GOV_SELECT}`,
      [aw, rp, cr, current.id]
    );
    const row = rows[0];
    if (!row) {
      return defaultGovernanceConfig();
    }
    return mapGovernanceRow(row);
  }

  const { rows } = await dbPool.query<{
    id: string;
    authority_weights: unknown;
    retrieval_policy: unknown;
    category_rules: unknown;
    updated_at: Date;
  }>(
    `INSERT INTO governance_config (authority_weights, retrieval_policy, category_rules)
     VALUES ($1::jsonb, $2::jsonb, $3::jsonb)
     RETURNING ${GOV_SELECT}`,
    [aw, rp, cr]
  );
  const row = rows[0]!;
  return mapGovernanceRow(row);
}

/**
 * Active sources only, optionally filtered by category and minimum authority (inclusive).
 */
export async function getEligibleSources(filters?: EligibleSourcesFilters): Promise<SourceRecord[]> {
  const category = filters?.category ?? null;
  const minLevel = filters?.minAuthorityLevel ?? null;

  const { rows } = await dbPool.query<SourceRecord>(
    `SELECT ${SOURCE_SELECT}
     FROM sources
     WHERE status = 'active'
       AND ($1::text IS NULL OR category = $1)
       AND (
         $2::text IS NULL
         OR (
           CASE authority_level
             WHEN 'Highest' THEN 4
             WHEN 'High' THEN 3
             WHEN 'Medium' THEN 2
             WHEN 'Low' THEN 1
             ELSE -1
           END >= CASE $2::text
             WHEN 'Highest' THEN 4
             WHEN 'High' THEN 3
             WHEN 'Medium' THEN 2
             WHEN 'Low' THEN 1
             ELSE -1
           END
         )
       )
     ORDER BY created_at DESC`,
    [category, minLevel]
  );
  return rows;
}

/**
 * Sorts copies so strongest `authority_level` appears first; ties broken by `name`.
 */
export function enforceAuthorityHierarchy(sources: SourceRecord[]): SourceRecord[] {
  return [...sources].sort((a, b) => {
    const ra = authorityRank(a.authority_level);
    const rb = authorityRank(b.authority_level);
    if (rb !== ra) return rb - ra;
    return a.name.localeCompare(b.name);
  });
}
