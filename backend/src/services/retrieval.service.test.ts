/**
 * Run: npm run test:retrieval (from backend/)
 */
import { dbPool } from "../db/client";
import { authorityRank } from "../types/governance";
import { retrieveContext } from "./retrieval.service";

function assert(cond: boolean, msg: string): void {
  if (!cond) {
    throw new Error(`ASSERT: ${msg}`);
  }
}

const PREFIX = "retrieval_svc_test_";
const MARKER = `${PREFIX}unique_chunk_phrase_2_5`;

async function insertSourceDocChunk(args: {
  name: string;
  authority: string;
  status: "active" | "inactive";
  category?: string;
}): Promise<{ sourceId: string; chunkId: string }> {
  const category = args.category ?? "Fact";
  const { rows: sRows } = await dbPool.query<{ id: string }>(
    `INSERT INTO sources (name, category, authority_level, priority, status, version, tags, ingestion_status)
     VALUES ($1, $2, $3, 1, $4, '', '[]'::jsonb, 'indexed')
     RETURNING id`,
    [args.name, category, args.authority, args.status]
  );
  const sourceId = sRows[0]!.id;

  const { rows: dRows } = await dbPool.query<{ id: string }>(
    `INSERT INTO documents (source_id, file_url, content_text, ingestion_status)
     VALUES ($1::uuid, '', $2, 'completed')
     RETURNING id`,
    [sourceId, `body ${MARKER} tail`]
  );
  const docId = dRows[0]!.id;

  const { rows: cRows } = await dbPool.query<{ id: string }>(
    `INSERT INTO chunks (document_id, "text", metadata)
     VALUES ($1::uuid, $2, '{}'::jsonb)
     RETURNING id`,
    [docId, `Paragraph with ${MARKER} for retrieval.`]
  );
  return { sourceId, chunkId: cRows[0]!.id };
}

void (async () => {
  const createdNames: string[] = [];

  try {
    const lowName = `${PREFIX}low_active`;
    const highName = `${PREFIX}high_active`;
    const inactiveName = `${PREFIX}highest_inactive`;

    await insertSourceDocChunk({ name: lowName, authority: "Low", status: "active" });
    createdNames.push(lowName);
    await insertSourceDocChunk({ name: highName, authority: "High", status: "active" });
    createdNames.push(highName);
    await insertSourceDocChunk({ name: inactiveName, authority: "Highest", status: "inactive" });
    createdNames.push(inactiveName);

    const rowsResult = await retrieveContext({
      query_text: MARKER,
      limit: 10,
    });
    const rows = rowsResult.chunks;

    assert(rows.length === 2, `expected 2 active matches, got ${rows.length}`);
    assert(
      rows.every((r) => r.chunk_text.includes(MARKER)),
      "each row should contain marker in chunk_text"
    );
    assert(
      !rows.some((r) => r.source_name === inactiveName),
      "inactive source must be excluded"
    );

    const ranks = rows.map((r) => authorityRank(r.authority_level));
    const sorted = [...ranks].sort((a, b) => b - a);
    assert(
      ranks.every((r, i) => r === sorted[i]),
      "results must be ordered by authority descending (High before Low)"
    );
    assert(rows[0]!.authority_level === "High", "first row should be High authority");
    assert(rows[1]!.authority_level === "Low", "second row should be Low authority");

    const gatedResult = await retrieveContext({
      query_text: MARKER,
      minimum_authority: "High",
      limit: 10,
    });
    const gated = gatedResult.chunks;
    assert(gated.length === 1, "min High should drop Low source");
    assert(gated[0]!.authority_level === "High", "only High tier remains");

    console.log("[retrieval.test] OK", { matchCount: rows.length, gatedCount: gated.length });
  } catch (e) {
    console.error("[retrieval.test] ERROR:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  } finally {
    for (const name of createdNames) {
      await dbPool.query("DELETE FROM sources WHERE name = $1", [name]);
    }
    await dbPool.end();
  }
})();
