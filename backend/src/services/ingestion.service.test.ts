/**
 * Run: npm run test:ingestion (from backend/)
 */
import { dbPool } from "../db/client";
import { createIngestion } from "./ingestion.service";

function assert(cond: boolean, msg: string): void {
  if (!cond) {
    throw new Error(`ASSERT: ${msg}`);
  }
}

void (async () => {
  const prefix = "ingestion_svc_test_";
  let sourceId: string | null = null;
  let jobId: string | null = null;

  try {
    const sample = [
      `${prefix}Sample guideline excerpt for Phase 2.4.`,
      "",
      "Second paragraph with enough text to form its own chunk. Hypertension management follows evidence-based targets.",
      "",
      "A".repeat(9000),
    ].join("\n\n");

    const result = await createIngestion({
      name: `${prefix}fixture_doc`,
      category: "Guideline",
      authority_level: "High",
      priority: 2,
      file_content: sample,
    });

    sourceId = result.source.id;
    jobId = result.job.id;

    assert(result.source.name === `${prefix}fixture_doc`, "source name");
    assert(result.source.category === "Guideline", "source category");

    assert(result.job.status === "completed", "job status completed");
    assert(result.job.progress === 100, "job progress 100");
    assert(result.job.source_id === result.source.id, "job links source");

    assert(result.document.source_id === result.source.id, "document source_id");
    assert(result.document.content_text === sample, "document stores full text");

    assert(result.chunks.length > 0, "chunks inserted");
    assert(
      result.chunks.every((c) => c.embedding != null),
      "embeddings persisted (text-embedding-3-small)"
    );
    assert(
      result.chunks.every(
        (c) => c.metadata && typeof c.metadata === "object" && Object.keys(c.metadata as object).length > 0
      ),
      "metadata enriched for citation traceability"
    );

    const { rows: dbChunks } = await dbPool.query<{ n: string }>(
      `SELECT count(*)::text AS n FROM chunks WHERE document_id = $1::uuid`,
      [result.document.id]
    );
    assert(dbChunks[0]?.n === String(result.chunks.length), "db chunk count matches");

    console.log("[ingestion.test] OK", {
      sourceId: result.source.id,
      documentId: result.document.id,
      jobId: result.job.id,
      chunkCount: result.chunks.length,
    });
  } catch (e) {
    console.error("[ingestion.test] ERROR:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  } finally {
    if (jobId) {
      await dbPool.query("DELETE FROM ingestion_jobs WHERE id = $1::uuid", [jobId]);
    }
    if (sourceId) {
      await dbPool.query("DELETE FROM sources WHERE id = $1::uuid", [sourceId]);
    }
    await dbPool.end();
  }
})();
