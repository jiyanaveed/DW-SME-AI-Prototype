/**
 * Run: npx ts-node src/services/logging.service.test.ts (from backend/)
 */
import { dbPool } from "../db/client";
import { createQuery, createQueryLog, getQueryLogs } from "./logging.service";

void (async () => {
  try {
    const q = await createQuery("Phase 2.3 logging smoke test", {
      exam: "ABIM",
      topic: "HTN",
    });
    console.log("[logging.test] createQuery row:", {
      id: q.id,
      query_text: q.query_text.slice(0, 48) + "…",
      filters: q.filters,
    });

    const log = await createQueryLog({
      query_id: q.id,
      status: "success",
      sources_used: [{ name: "Harrison's (mock)", version: "2024.2" }],
      chunks_retrieved: 8,
      response_summary: "Governed RAG completed (test).",
    });
    console.log("[logging.test] createQueryLog row:", {
      id: log.id,
      query_id: log.query_id,
      status: log.status,
      chunks_retrieved: log.chunks_retrieved,
      sources_used: log.sources_used,
    });

    const logs = await getQueryLogs();
    console.log("[logging.test] getQueryLogs count:", logs.length);
    const ours = logs.find((l) => l.id === log.id);
    console.log("[logging.test] found our log:", ours ? "yes" : "no", "status:", ours?.status);

    if (!ours || ours.status !== "success") {
      throw new Error("expected log with status success in getQueryLogs");
    }

    console.log("[logging.test] done");
  } catch (e) {
    console.error("[logging.test] ERROR:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  } finally {
    await dbPool.end();
  }
})();
