/**
 * Run: npm run test:phase5a (from backend/)
 *
 * Focus: Phase 5A validation across ingestion contract, extractors, metadata integrity, and retrieval readiness.
 */
import { dbPool } from "../db/client";
import { parseIngestionRequestBody } from "../lib/ingestion-request";
import { pdfBufferToChunkPieces } from "../services/pdf-extract.service";
import { chunkTextForIngestion } from "../services/ingestion.service";
import { IngestionResolutionError } from "../services/ingestion-errors";
import { retrieveContext } from "../services/retrieval.service";
import { urlToChunkPieces } from "../services/url-extract.service";

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(`ASSERT: ${msg}`);
}

function assertOkParse(body: unknown): void {
  const parsed = parseIngestionRequestBody(body);
  if (!parsed.ok) {
    throw new Error(`ASSERT: expected parse ok, got: ${parsed.message}`);
  }
}

function assertErrParse(body: unknown, contains: string): void {
  const parsed = parseIngestionRequestBody(body);
  if (parsed.ok) {
    throw new Error("ASSERT: expected parse error");
  }
  assert(parsed.message.includes(contains), `expected parse error to contain "${contains}"`);
}

async function runContractValidation(): Promise<void> {
  assertOkParse({
    type: "text",
    name: "T",
    category: "Guideline",
    authority_level: "High",
    priority: 1,
    text: "Useful text payload with enough chars for parser.",
  });
  assertErrParse(
    { type: "text", name: "T", category: "Guideline", authority_level: "High", priority: 1 },
    `requires a string "text"`
  );

  assertOkParse({
    type: "url",
    name: "U",
    category: "Guideline",
    authority_level: "High",
    priority: 1,
    url: "https://example.org/path",
  });
  assertErrParse(
    { type: "url", name: "U", category: "Guideline", authority_level: "High", priority: 1, url: "notaurl" },
    "valid http(s) URL"
  );

  assertOkParse({
    type: "pdf",
    name: "P",
    category: "Guideline",
    authority_level: "High",
    priority: 1,
    file_name: "doc.pdf",
    pdf_base64: "JVBERi0xLjQK",
  });
  assertErrParse(
    { type: "pdf", name: "P", category: "Guideline", authority_level: "High", priority: 1, file_name: "doc.pdf" },
    "requires non-empty \"pdf_base64\""
  );
}

async function runTextChunkValidation(): Promise<void> {
  const chunks = chunkTextForIngestion(
    [
      "  Phase5A text block one.   ",
      "",
      "This is a second paragraph with enough detail for chunking behavior validation.",
      "",
      "Third paragraph.",
    ].join("\n")
  );
  assert(chunks.length >= 1, "text chunking should produce chunks");
  assert(chunks.every((c) => c.trim().length >= 40), "all text chunks should pass min-length filter");
}

async function runPdfFailureValidation(): Promise<void> {
  let threw = false;
  try {
    await pdfBufferToChunkPieces(Buffer.from("not-a-pdf"), {
      file_name: "corrupt.pdf",
      source_name: "Corrupt",
    });
  } catch (e) {
    threw = true;
    assert(e instanceof IngestionResolutionError, "corrupt pdf should throw IngestionResolutionError");
    if (e instanceof IngestionResolutionError) {
      assert(e.code === "INGESTION_PDF_INVALID", "corrupt pdf should report INGESTION_PDF_INVALID");
    }
  }
  assert(threw, "corrupt pdf should fail");
}

async function runUrlValidationWithMockFetch(): Promise<void> {
  const oldFetch = global.fetch;
  try {
    global.fetch = (async (_url: string | URL | Request, _init?: RequestInit): Promise<Response> => {
      const plain = [
        "Hypertension Update",
        "",
        "First useful clinical paragraph with enough signal for ingestion and retrieval checks.",
        "",
        "Second useful paragraph with treatment details and guideline-style language.",
      ].join("\n");
      return new Response(plain, {
        status: 200,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }) as typeof fetch;

    const ok = await urlToChunkPieces("https://guidelines.example.org/hypertension", {
      source_name: "Mock URL Source",
      category: "Guideline",
      authority_level: "High",
      priority: 1,
    });
    assert(ok.pieces.length > 0, "url extraction should produce chunks");
    assert(ok.pieces.every((p) => p.metadata.source_type === "url"), "url chunks should carry source_type=url");
    assert(ok.pageTitle === null, "text/plain extraction should not force page title");

    global.fetch = (async () =>
      new Response("{}", { status: 200, headers: { "content-type": "application/json" } })) as typeof fetch;
    let unsupported = false;
    try {
      await urlToChunkPieces("https://example.org/json", {
        source_name: "Bad Content Type",
        category: "Guideline",
        authority_level: "High",
        priority: 1,
      });
    } catch (e) {
      unsupported = true;
      assert(e instanceof IngestionResolutionError, "unsupported content-type should throw IngestionResolutionError");
      if (e instanceof IngestionResolutionError) {
        assert(e.code === "INGESTION_URL_UNSUPPORTED_CONTENT_TYPE", "should return unsupported content type code");
      }
    }
    assert(unsupported, "unsupported content-type should fail");

    global.fetch = (async () => {
      const err = new Error("timed out");
      (err as Error & { name?: string }).name = "AbortError";
      throw err;
    }) as typeof fetch;
    let timeout = false;
    try {
      await urlToChunkPieces("https://example.org/timeout", {
        source_name: "Timeout Source",
        category: "Guideline",
        authority_level: "High",
        priority: 1,
        fetch_options: { timeout_ms: 1000 },
      });
    } catch (e) {
      timeout = true;
      assert(e instanceof IngestionResolutionError, "timeout should throw IngestionResolutionError");
      if (e instanceof IngestionResolutionError) {
        assert(e.code === "INGESTION_URL_TIMEOUT", "timeout should return INGESTION_URL_TIMEOUT");
      }
    }
    assert(timeout, "timeout should fail");
  } finally {
    global.fetch = oldFetch;
  }
}

async function runRetrievalReadinessValidation(): Promise<void> {
  const sourceName = `phase5a_src_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  let sourceId: string | null = null;
  try {
    const { rows: sRows } = await dbPool.query<{ id: string }>(
      `INSERT INTO sources (name, category, authority_level, priority, status, version, tags, ingestion_status)
       VALUES ($1, 'Guideline', 'High', 1, 'active', '', '["phase5a","validation"]'::jsonb, 'indexed')
       RETURNING id`,
      [sourceName]
    );
    sourceId = sRows[0]!.id;
    const { rows: dRows } = await dbPool.query<{ id: string }>(
      `INSERT INTO documents (source_id, file_url, content_text, ingestion_status)
       VALUES ($1::uuid, 'https://guidelines.example.org/mock', 'mock body', 'completed')
       RETURNING id`,
      [sourceId]
    );
    const documentId = dRows[0]!.id;

    const metadata = {
      metadata_schema_version: "v1",
      source_type: "url",
      source_name: sourceName,
      source_url: "https://guidelines.example.org/mock",
      source_host: "guidelines.example.org",
      source_title: "Mock Title",
      section_title: "Hypertension",
      category: "Guideline",
      authority_level: "High",
      priority: 1,
      tags: ["phase5a", "validation"],
      ingestion_timestamp: new Date().toISOString(),
      chunk_index: 1,
      chunking_strategy: "validation_manual",
    };

    await dbPool.query(
      `INSERT INTO chunks (document_id, "text", metadata)
       VALUES ($1::uuid, $2, $3::jsonb)`,
      [
        documentId,
        "Hypertension management includes lifestyle and pharmacologic interventions.",
        JSON.stringify(metadata),
      ]
    );

    const retrieved = await retrieveContext({
      query_text: "pharmacologic interventions",
      limit: 5,
      metadata_filters: {
        source_type: "url",
        source_domain: "guidelines.example.org",
        section_query: "Hypertension",
      },
    });
    assert(retrieved.chunks.length >= 1, "retrieval should find inserted ingested chunk");
    const first = retrieved.chunks[0]!;
    assert(first.source_name === sourceName, "retrieved chunk should trace to inserted source");
    const m = first.metadata as Record<string, unknown>;
    assert(m.source_type === "url", "retrieved metadata should preserve source_type");
    assert(m.source_host === "guidelines.example.org", "retrieved metadata should preserve source_host");
    assert(m.section_title === "Hypertension", "retrieved metadata should preserve section");
    assert(retrieved.summary.metadata_filters_applied.length > 0, "retrieval summary should report applied filters");
  } finally {
    if (sourceId) {
      await dbPool.query(`DELETE FROM sources WHERE id = $1::uuid`, [sourceId]);
    } else {
      await dbPool.query(`DELETE FROM sources WHERE name = $1`, [sourceName]);
    }
  }
}

void (async () => {
  try {
    await runContractValidation();
    await runTextChunkValidation();
    await runPdfFailureValidation();
    await runUrlValidationWithMockFetch();
    await runRetrievalReadinessValidation();
    console.log("[phase5a.validation] OK");
  } catch (e) {
    console.error("[phase5a.validation] ERROR:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  } finally {
    await dbPool.end();
  }
})();

