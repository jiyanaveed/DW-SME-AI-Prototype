/**
 * Ingestion API (Phase 3.4 + universal contract + PDF text-layer pipeline)
 *
 * Legacy:
 *   curl -s -X POST http://localhost:3001/ingestion -H "Content-Type: application/json" \
 *     -d '{"name":"Doc","category":"Guideline","authority_level":"High","priority":1,"file_content":"Hello\n\nWorld"}' | jq .
 *
 * Universal text:
 *   curl -s -X POST http://localhost:3001/ingestion -H "Content-Type: application/json" \
 *     -d '{"type":"text","name":"Doc","category":"Guideline","authority_level":"High","priority":1,"text":"Hello"}' | jq .
 *
 * PDF multipart (preferred):
 *   curl -s -X POST http://localhost:3001/ingestion \
 *     -F 'type=pdf' -F 'name=Doc' -F 'category=Guideline' -F 'authority_level=High' -F 'priority=1' \
 *     -F 'pdf_file=@/path/to/a.pdf;type=application/pdf' | jq .
 *
 * PDF JSON fallback (legacy):
 *   curl -s -X POST http://localhost:3001/ingestion -H "Content-Type: application/json" \
 *     -d '{"type":"pdf","name":"Doc","category":"Guideline","authority_level":"High","priority":1,"file_name":"a.pdf","pdf_base64":"<BASE64>"}' | jq .
 *
 *   curl -s http://localhost:3001/ingestion-jobs | jq .
 */
import { createHash } from "crypto";
import { Router } from "express";
import multer from "multer";

import { env } from "../config/env";
import { parseIngestionRequestBody } from "../lib/ingestion-request";
import {
  createFailedIngestionJob,
  createIngestion,
  IngestionResolutionError,
  listIngestionJobs,
  resolveIngestionPlainText,
} from "../services/ingestion.service";
import { pdfBufferToChunkPieces } from "../services/pdf-extract.service";
import { urlToChunkPieces } from "../services/url-extract.service";
import type { CreateIngestionInput } from "../types/ingestion";

export const ingestionRouter = Router();
export const ingestionJobsRouter = Router();
const uploadPdf = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.pdfMaxBytes },
});
const SHA256_HEX = /^[a-fA-F0-9]{64}$/;
const AUTHORITY_SET = new Set(["Highest", "High", "Medium", "Low"]);

type ParsedMultipartPdf = {
  type: "pdf";
  name: string;
  category: string;
  authority_level: string;
  priority: number;
  file_name: string;
  mime_type?: string;
  byte_length?: number;
  sha256?: string;
  storage_ref?: string;
  buffer: Buffer;
};

function parseMultipartPdfRequest(body: Record<string, unknown>, file: Express.Multer.File | undefined):
  | { ok: true; payload: ParsedMultipartPdf }
  | { ok: false; message: string } {
  if ((typeof body.type !== "string" ? "" : body.type.trim()) !== "pdf") {
    return { ok: false, message: 'multipart uploads currently require type="pdf"' };
  }
  if (!file) {
    return { ok: false, message: 'type "pdf" multipart upload requires file field "pdf_file"' };
  }
  if (file.size <= 0) {
    return { ok: false, message: "Uploaded PDF is empty" };
  }
  if (file.size > env.pdfMaxBytes) {
    return { ok: false, message: `PDF exceeds configured limit of ${env.pdfMaxBytes} bytes (PDF_MAX_BYTES)` };
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) return { ok: false, message: "name is required" };
  const category = typeof body.category === "string" ? body.category.trim() : "";
  if (!category) return { ok: false, message: "category is required" };
  const authority = typeof body.authority_level === "string" ? body.authority_level.trim() : "";
  if (!AUTHORITY_SET.has(authority)) {
    return { ok: false, message: "authority_level must be one of: Highest, High, Medium, Low" };
  }
  const priorityRaw = typeof body.priority === "string" ? body.priority.trim() : "";
  const priority = Number.parseInt(priorityRaw, 10);
  if (!Number.isInteger(priority)) {
    return { ok: false, message: "priority must be an integer" };
  }
  const fileNameRaw = typeof body.file_name === "string" ? body.file_name.trim() : "";
  const file_name = fileNameRaw || file.originalname || "uploaded.pdf";
  const mimeTypeRaw = typeof body.mime_type === "string" ? body.mime_type.trim() : "";
  const mime_type = mimeTypeRaw || file.mimetype || undefined;
  if (mime_type && mime_type !== "application/pdf") {
    return { ok: false, message: 'mime_type must be "application/pdf" when provided' };
  }
  if (!file_name.toLowerCase().endsWith(".pdf") && mime_type !== "application/pdf") {
    return { ok: false, message: "Uploaded file must be a PDF" };
  }
  const byteLengthRaw = typeof body.byte_length === "string" ? body.byte_length.trim() : "";
  const byte_length = byteLengthRaw ? Number.parseInt(byteLengthRaw, 10) : undefined;
  if (byte_length !== undefined && (!Number.isInteger(byte_length) || byte_length < 0)) {
    return { ok: false, message: "byte_length must be a non-negative integer when provided" };
  }
  if (byte_length !== undefined && byte_length !== file.size) {
    return { ok: false, message: "byte_length does not match uploaded file size" };
  }
  const sha256Raw = typeof body.sha256 === "string" ? body.sha256.trim() : "";
  const sha256 = sha256Raw || undefined;
  if (sha256 && !SHA256_HEX.test(sha256)) {
    return { ok: false, message: "sha256 must be a 64-character hex string when provided" };
  }
  const storageRefRaw = typeof body.storage_ref === "string" ? body.storage_ref.trim() : "";
  const storage_ref = storageRefRaw || undefined;
  return {
    ok: true,
    payload: {
      type: "pdf",
      name,
      category,
      authority_level: authority,
      priority,
      file_name,
      mime_type,
      byte_length,
      sha256,
      storage_ref,
      buffer: file.buffer,
    },
  };
}

ingestionRouter.post("/", uploadPdf.single("pdf_file"), async (req, res, next) => {
  try {
    console.info("[ingestion] request_entered", {
      method: req.method,
      content_type: req.headers["content-type"] ?? null,
    });
    if (req.is("multipart/form-data")) {
      const parsedMultipart = parseMultipartPdfRequest(req.body as Record<string, unknown>, req.file);
      if (!parsedMultipart.ok) {
        res.status(400).json({ error: parsedMultipart.message });
        return;
      }
      const payload = parsedMultipart.payload;
      const buffer = payload.buffer;
      if (payload.sha256) {
        const h = createHash("sha256").update(buffer).digest("hex");
        if (h.toLowerCase() !== payload.sha256.toLowerCase()) {
          res.status(400).json({ error: "sha256 does not match uploaded PDF bytes" });
          return;
        }
      }
      let result;
      let pdfWarnings: string[] = [];
      let extractionStats:
        | {
            page_count: number;
            non_empty_pages: number;
            empty_pages: number;
            chunk_count: number;
            avg_chunk_chars: number;
          }
        | null = null;
      try {
        console.info("[ingestion:pdf] parse_started", {
          mode: "multipart",
          file_name: payload.file_name,
          bytes: buffer.length,
        });
        const extracted = await pdfBufferToChunkPieces(buffer, {
          file_name: payload.file_name,
          source_name: payload.name,
        });
        pdfWarnings = extracted.warnings;
        extractionStats = extracted.stats;
        const input: CreateIngestionInput = {
          name: payload.name,
          category: payload.category,
          authority_level: payload.authority_level,
          priority: payload.priority,
          file_content: extracted.fullText,
          structured_chunks: extracted.pieces,
          source_ingestion_type: "pdf",
          job_file_name: payload.file_name,
          document_file_url: payload.storage_ref?.trim() || `pdf:${payload.file_name}`,
        };
        console.info("[ingestion:pdf] chunk_count", {
          file_name: payload.file_name,
          chunk_count: extracted.pieces.length,
        });
        result = await createIngestion(input);
        console.info("[ingestion:pdf]", {
          file_name: payload.file_name,
          bytes: buffer.length,
          ...extractionStats,
          warnings: pdfWarnings.length,
        });
      } catch (e) {
        console.error("[ingestion:pdf] failure", {
          mode: "multipart",
          file_name: payload.file_name,
          error: e instanceof Error ? e.message : String(e),
        });
        if (e instanceof IngestionResolutionError) {
          await createFailedIngestionJob({
            source_name: payload.name,
            source_type: "pdf",
            file_name: payload.file_name,
            category: payload.category,
            authority: payload.authority_level,
            error_message: e.message,
            metadata_summary: {
              code: e.code,
              ingestion_type: "pdf",
            },
          });
          res.status(e.httpStatus).json({
            error: e.message,
            code: e.code,
            ingestion_type: "pdf",
          });
          return;
        }
        const msg = e instanceof Error ? e.message : "Unknown ingestion failure";
        await createFailedIngestionJob({
          source_name: payload.name,
          source_type: "pdf",
          file_name: payload.file_name,
          category: payload.category,
          authority: payload.authority_level,
          error_message: msg,
          metadata_summary: {
            code: "INGESTION_PDF_INTERNAL",
            ingestion_type: "pdf",
          },
        });
        throw e;
      }
      res.status(201).json({
        source: result.source,
        document: {
          id: result.document.id,
          source_id: result.document.source_id,
          file_url: result.document.file_url,
          ingestion_status: result.document.ingestion_status,
          created_at: result.document.created_at,
        },
        job: result.job,
        chunk_count: result.chunks.length,
        ingestion_type: "pdf",
        request_contract: "universal",
        pdf_warnings: pdfWarnings,
        extraction_stats: extractionStats,
      });
      return;
    }

    const parsed = parseIngestionRequestBody(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.message });
      return;
    }
    console.info("[ingestion] json_route", {
      payload_type: parsed.payload.type,
      request_contract: parsed.requestContract,
    });

    if (parsed.payload.type === "pdf") {
      const payload = parsed.payload;
      let buffer: Buffer;
      try {
        buffer = Buffer.from(payload.pdf_base64, "base64");
      } catch {
        res.status(400).json({ error: "Invalid pdf_base64 encoding" });
        return;
      }
      if (buffer.length === 0) {
        res.status(400).json({ error: "Decoded PDF is empty" });
        return;
      }
      if (buffer.length > env.pdfMaxBytes) {
        res.status(413).json({
          error: `PDF exceeds configured limit of ${env.pdfMaxBytes} bytes (PDF_MAX_BYTES)`,
        });
        return;
      }
      if (payload.byte_length != null && payload.byte_length !== buffer.length) {
        res.status(400).json({ error: "byte_length does not match decoded pdf_base64 size" });
        return;
      }
      if (payload.sha256) {
        const h = createHash("sha256").update(buffer).digest("hex");
        if (h.toLowerCase() !== payload.sha256.toLowerCase()) {
          res.status(400).json({ error: "sha256 does not match decoded PDF bytes" });
          return;
        }
      }

      let result;
      let pdfWarnings: string[] = [];
      let extractionStats:
        | {
            page_count: number;
            non_empty_pages: number;
            empty_pages: number;
            chunk_count: number;
            avg_chunk_chars: number;
          }
        | null = null;
      try {
        console.info("[ingestion:pdf] parse_started", {
          mode: "json",
          file_name: payload.file_name,
          bytes: buffer.length,
        });
        const extracted = await pdfBufferToChunkPieces(buffer, {
          file_name: payload.file_name,
          source_name: payload.name,
        });
        pdfWarnings = extracted.warnings;
        extractionStats = extracted.stats;
        const input: CreateIngestionInput = {
          name: payload.name,
          category: payload.category,
          authority_level: payload.authority_level,
          priority: payload.priority,
          file_content: extracted.fullText,
          structured_chunks: extracted.pieces,
          source_ingestion_type: "pdf",
          job_file_name: payload.file_name,
          document_file_url: payload.storage_ref?.trim() || `pdf:${payload.file_name}`,
        };
        console.info("[ingestion:pdf] chunk_count", {
          file_name: payload.file_name,
          chunk_count: extracted.pieces.length,
        });
        result = await createIngestion(input);
        console.info("[ingestion:pdf]", {
          file_name: payload.file_name,
          bytes: buffer.length,
          ...extractionStats,
          warnings: pdfWarnings.length,
        });
      } catch (e) {
        console.error("[ingestion:pdf] failure", {
          mode: "json",
          file_name: payload.file_name,
          error: e instanceof Error ? e.message : String(e),
        });
        if (e instanceof IngestionResolutionError) {
          await createFailedIngestionJob({
            source_name: payload.name,
            source_type: "pdf",
            file_name: payload.file_name,
            category: payload.category,
            authority: payload.authority_level,
            error_message: e.message,
            metadata_summary: {
              code: e.code,
              ingestion_type: "pdf",
            },
          });
          res.status(e.httpStatus).json({
            error: e.message,
            code: e.code,
            ingestion_type: "pdf",
          });
          return;
        }
        const msg = e instanceof Error ? e.message : "Unknown ingestion failure";
        await createFailedIngestionJob({
          source_name: payload.name,
          source_type: "pdf",
          file_name: payload.file_name,
          category: payload.category,
          authority: payload.authority_level,
          error_message: msg,
          metadata_summary: {
            code: "INGESTION_PDF_INTERNAL",
            ingestion_type: "pdf",
          },
        });
        throw e;
      }

      res.status(201).json({
        source: result.source,
        document: {
          id: result.document.id,
          source_id: result.document.source_id,
          file_url: result.document.file_url,
          ingestion_status: result.document.ingestion_status,
          created_at: result.document.created_at,
        },
        job: result.job,
        chunk_count: result.chunks.length,
        ingestion_type: "pdf",
        request_contract: parsed.requestContract,
        pdf_warnings: pdfWarnings,
        extraction_stats: extractionStats,
      });
      return;
    }
    if (parsed.payload.type === "url") {
      const payload = parsed.payload;
      let result;
      let urlWarnings: string[] = [];
      let extractionStats:
        | {
            bytes_fetched: number;
            chunk_count: number;
            content_chars: number;
            extractor: "readability" | "text";
          }
        | null = null;
      let pageTitle: string | null = null;
      try {
        console.info("[ingestion:url] parse_started", {
          url: payload.url,
          name: payload.name,
        });
        const extracted = await urlToChunkPieces(payload.url, {
          source_name: payload.name,
          category: payload.category,
          authority_level: payload.authority_level,
          priority: payload.priority,
          fetch_options: payload.fetch_options,
        });
        urlWarnings = extracted.warnings;
        extractionStats = extracted.stats;
        pageTitle = extracted.pageTitle;

        const input: CreateIngestionInput = {
          name: payload.name,
          category: payload.category,
          authority_level: payload.authority_level,
          priority: payload.priority,
          file_content: extracted.fullText,
          structured_chunks: extracted.pieces,
          source_ingestion_type: "url",
          job_file_name: payload.url,
          document_file_url: payload.url,
        };
        result = await createIngestion(input);
        console.info("[ingestion:url] completion", {
          url: payload.url,
          title: pageTitle,
          ...extractionStats,
          warnings: urlWarnings.length,
        });
      } catch (e) {
        console.error("[ingestion:url] failure", {
          url: payload.url,
          error: e instanceof Error ? e.message : String(e),
        });
        if (e instanceof IngestionResolutionError) {
          await createFailedIngestionJob({
            source_name: payload.name,
            source_type: "url",
            file_name: payload.url,
            category: payload.category,
            authority: payload.authority_level,
            error_message: e.message,
            metadata_summary: {
              code: e.code,
              ingestion_type: "url",
              source_url: payload.url,
            },
          });
          res.status(e.httpStatus).json({
            error: e.message,
            code: e.code,
            ingestion_type: "url",
          });
          return;
        }
        const msg = e instanceof Error ? e.message : "Unknown ingestion failure";
        await createFailedIngestionJob({
          source_name: payload.name,
          source_type: "url",
          file_name: payload.url,
          category: payload.category,
          authority: payload.authority_level,
          error_message: msg,
          metadata_summary: {
            code: "INGESTION_URL_INTERNAL",
            ingestion_type: "url",
            source_url: payload.url,
          },
        });
        throw e;
      }

      res.status(201).json({
        source: result.source,
        document: {
          id: result.document.id,
          source_id: result.document.source_id,
          file_url: result.document.file_url,
          ingestion_status: result.document.ingestion_status,
          created_at: result.document.created_at,
        },
        job: result.job,
        chunk_count: result.chunks.length,
        ingestion_type: "url",
        request_contract: parsed.requestContract,
        source_url: payload.url,
        page_title: pageTitle,
        url_warnings: urlWarnings,
        extraction_stats: extractionStats,
      });
      return;
    }

    let file_content: string;
    try {
      file_content = await resolveIngestionPlainText(parsed.payload);
    } catch (e) {
      if (e instanceof IngestionResolutionError) {
        await createFailedIngestionJob({
          source_name: parsed.payload.name,
          source_type: "text",
          file_name: parsed.payload.name,
          category: parsed.payload.category,
          authority: parsed.payload.authority_level,
          error_message: e.message,
          metadata_summary: {
            code: e.code,
            ingestion_type: "text",
          },
        });
        res.status(e.httpStatus).json({
          error: e.message,
          code: e.code,
          ingestion_type: parsed.payload.type,
        });
        return;
      }
      throw e;
    }

    const input: CreateIngestionInput = {
      name: parsed.payload.name,
      category: parsed.payload.category,
      authority_level: parsed.payload.authority_level,
      priority: parsed.payload.priority,
      file_content,
      source_ingestion_type:
        parsed.requestContract === "universal" ? parsed.payload.type : undefined,
    };

    console.info("[ingestion:text] ingestion_started", {
      name: input.name,
      request_contract: parsed.requestContract,
      text_chars: file_content.length,
    });

    let result;
    try {
      result = await createIngestion(input);
    } catch (e) {
      console.error("[ingestion:text] failure", {
        name: input.name,
        error: e instanceof Error ? e.message : String(e),
      });
      const msg = e instanceof Error ? e.message : "Unknown ingestion failure";
      await createFailedIngestionJob({
        source_name: input.name,
        source_type: "text",
        file_name: input.name,
        category: input.category,
        authority: input.authority_level,
        error_message: msg,
        metadata_summary: {
          code: "INGESTION_TEXT_INTERNAL",
          ingestion_type: "text",
        },
      });
      throw e;
    }
    console.info("[ingestion:text] completion", { name: input.name, job_id: result.job.id });
    res.status(201).json({
      source: result.source,
      document: {
        id: result.document.id,
        source_id: result.document.source_id,
        file_url: result.document.file_url,
        ingestion_status: result.document.ingestion_status,
        created_at: result.document.created_at,
      },
      job: result.job,
      chunk_count: result.chunks.length,
      ingestion_type: parsed.payload.type,
      request_contract: parsed.requestContract,
    });
  } catch (e) {
    next(e);
  }
});

ingestionJobsRouter.get("/", async (_req, res, next) => {
  try {
    console.info("[ingestion-jobs] request_entered");
    const jobs = await listIngestionJobs();
    res.status(200).json(jobs);
  } catch (e) {
    next(e);
  }
});
