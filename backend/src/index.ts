import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import multer from "multer";

import { env } from "./config/env";
import { verifyPostgresAtStartup } from "./db/startup-check";
import { governanceRouter } from "./routes/governance.routes";
import { guidelineMonitoringRouter } from "./routes/guideline-monitoring.routes";
import { healthRouter } from "./routes/health";
import { ingestionJobsRouter, ingestionRouter } from "./routes/ingestion.routes";
import { queryLogsRouter } from "./routes/query-logs.routes";
import { queryRouter } from "./routes/query.routes";
import { sourcesRouter } from "./routes/sources.routes";
import { initializeIngestionSchema } from "./services/ingestion.service";
import {
  ensureGuidelineMonitoringSchema,
  seedGuidelineMonitoringIfEmpty,
} from "./services/guideline-monitoring.service";

const app = express();

app.use(
  cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use((req, _res, next) => {
  console.log("[api]", req.method, req.path);
  next();
});

/** JSON / urlencoded for routes; PDF multipart uses route-level multer. */
app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ limit: "100mb", extended: true }));

app.use("/health", healthRouter);
app.use("/governance", governanceRouter);
app.use("/ingestion", ingestionRouter);
app.use("/ingestion-jobs", ingestionJobsRouter);
app.use("/query-logs", queryLogsRouter);
app.use("/query", queryRouter);
app.use("/sources", sourcesRouter);
app.use("/api/sources", sourcesRouter);
app.use("/guideline-monitoring", guidelineMonitoringRouter);

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
    res.status(413).json({ error: `PDF exceeds configured multipart file limit (${env.pdfMaxBytes} bytes)` });
    return;
  }
  console.error(err);
  const message = err instanceof Error ? err.message : "Internal server error";
  res.status(500).json({ error: message });
};

app.use(errorHandler);

void (async () => {
  await verifyPostgresAtStartup();
  await initializeIngestionSchema();
  console.info("[startup] ingestion schema ensured");
  try {
    await ensureGuidelineMonitoringSchema();
    await seedGuidelineMonitoringIfEmpty();
    console.info("[startup] guideline monitoring schema + seed OK");
  } catch (e) {
    console.error("[startup] guideline monitoring init failed", e);
  }
  console.info("[startup] ingestion_limits", {
    pg_pool_max: env.pgPoolMax,
    pdf_max_bytes: env.pdfMaxBytes,
    json_body_limit: "100mb",
    chunk_insert_batch_size: env.ingestionChunkInsertBatchSize,
    embedding_api_batch_size: env.embeddingApiBatchSize,
    ingestion_tx_statement_timeout_ms: env.ingestionTxStatementTimeoutMs,
  });
  app.listen(env.port, () => {
    console.log(`API listening on http://localhost:${env.port}`);
  });
})();
