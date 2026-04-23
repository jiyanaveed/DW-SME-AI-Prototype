import { dbPool } from "../db/client";
import type { SourceRecord } from "../types/source";

const SOURCE_SELECT =
  "id, name, category, authority_level, priority, status, version, tags, ingestion_status, created_at";

export async function listSources(): Promise<SourceRecord[]> {
  const { rows } = await dbPool.query<SourceRecord>(
    `SELECT ${SOURCE_SELECT} FROM sources ORDER BY created_at DESC`
  );
  return rows;
}

export async function updateSourceAuthority(
  sourceId: string,
  authorityLevel: string
): Promise<SourceRecord | null> {
  const { rows } = await dbPool.query<SourceRecord>(
    `UPDATE sources SET authority_level = $1 WHERE id = $2::uuid RETURNING ${SOURCE_SELECT}`,
    [authorityLevel, sourceId]
  );
  return rows[0] ?? null;
}

export async function updateSourcePriority(
  sourceId: string,
  priority: number
): Promise<SourceRecord | null> {
  const { rows } = await dbPool.query<SourceRecord>(
    `UPDATE sources SET priority = $1 WHERE id = $2::uuid RETURNING ${SOURCE_SELECT}`,
    [priority, sourceId]
  );
  return rows[0] ?? null;
}

/**
 * Toggles `status` between `active` and `inactive`.
 * Any non-`active` value becomes `active`.
 */
export async function toggleSourceActive(sourceId: string): Promise<SourceRecord | null> {
  const { rows } = await dbPool.query<SourceRecord>(
    `UPDATE sources
     SET status = CASE WHEN status = 'active' THEN 'inactive' ELSE 'active' END
     WHERE id = $1::uuid
     RETURNING ${SOURCE_SELECT}`,
    [sourceId]
  );
  return rows[0] ?? null;
}
