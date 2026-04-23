/**
 * URL ingestion extraction (single-page, no crawl):
 * fetch HTML/text safely, isolate main readable content, and build structured chunks.
 */
import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";

import { IngestionResolutionError } from "./ingestion-errors";

export type UrlChunkPiece = {
  text: string;
  metadata: Record<string, unknown>;
};

export type UrlExtractionStats = {
  bytes_fetched: number;
  chunk_count: number;
  content_chars: number;
  extractor: "readability" | "text";
};

type UrlFetchOptions = {
  timeout_ms?: number;
  max_bytes?: number;
};

type UrlExtractOptions = {
  source_name: string;
  category: string;
  authority_level: string;
  priority: number;
  fetch_options?: Record<string, unknown>;
};

const DEFAULT_TIMEOUT_MS = 20_000;
const DEFAULT_MAX_BYTES = 6 * 1024 * 1024;
const MIN_CHUNK_CHARS = 300;
const MAX_CHUNK_CHARS = 1800;

function normalizeWhitespace(s: string): string {
  return s.replace(/\r\n/g, "\n").replace(/[ \t\f\v]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

function sanitizeFetchOptions(raw: Record<string, unknown> | undefined): UrlFetchOptions {
  const out: UrlFetchOptions = {};
  if (!raw) return out;
  if (typeof raw.timeout_ms === "number" && Number.isInteger(raw.timeout_ms) && raw.timeout_ms >= 1000) {
    out.timeout_ms = raw.timeout_ms;
  }
  if (typeof raw.max_bytes === "number" && Number.isInteger(raw.max_bytes) && raw.max_bytes >= 64 * 1024) {
    out.max_bytes = raw.max_bytes;
  }
  return out;
}

function looksLikeHeading(line: string): boolean {
  const t = line.trim();
  if (t.length < 3 || t.length > 140) return false;
  if (/^#{1,6}\s+\S+/.test(t)) return true;
  if (/^\d+(\.\d+){0,4}([\s.)]|[\s]+)\S/.test(t)) return true;
  if (/^(chapter|section|appendix|part)\s+[\dIVXLC]+/i.test(t)) return true;
  if (t.length <= 80 && t === t.toUpperCase() && /[A-Z]/.test(t) && !t.endsWith(".")) return true;
  return false;
}

function buildUrlMeta(base: {
  sourceUrl: string;
  host: string;
  sourceName: string;
  pageTitle: string | null;
  fetchedAt: string;
}): Record<string, unknown> {
  return {
    source_kind: "url",
    source_type: "url",
    source_name: base.sourceName,
    source_url: base.sourceUrl,
    source_host: base.host,
    source_hostname: base.host,
    source_domain: base.host,
    source_title: base.pageTitle,
    page_title: base.pageTitle,
    fetch_timestamp: base.fetchedAt,
    text_layer_only: true,
    extraction_mode: "single_page_main_content",
    extractor_name: "mozilla-readability",
    chunking_strategy: "url_main_content+heading_split+size_merge",
    limitations:
      "Single-page extraction only. Dynamic JS-rendered content, login-gated pages, complex tables/figures, and non-text media are not fully captured.",
  };
}

function chunkReadableText(
  fullText: string,
  meta: { sourceUrl: string; host: string; sourceName: string; pageTitle: string | null; fetchedAt: string }
): UrlChunkPiece[] {
  const paras = fullText
    .split(/\n\s*\n+/)
    .map((p) => normalizeWhitespace(p))
    .filter(Boolean);
  const out: UrlChunkPiece[] = [];
  let currentSection: string | null = null;
  let buf: string[] = [];

  const flush = () => {
    if (buf.length === 0) return;
    out.push({
      text: buf.join("\n\n"),
      metadata: {
        ...buildUrlMeta(meta),
        section_title: currentSection,
        section_heading: currentSection,
      },
    });
    buf = [];
  };

  for (const para of paras) {
    const firstLine = para.split("\n")[0]?.trim() ?? "";
    if (looksLikeHeading(firstLine) && para.length <= 220) {
      flush();
      currentSection = firstLine.replace(/^#{1,6}\s+/, "");
      continue;
    }
    if (para.length > MAX_CHUNK_CHARS) {
      flush();
      for (let i = 0; i < para.length; i += MAX_CHUNK_CHARS) {
        out.push({
          text: para.slice(i, i + MAX_CHUNK_CHARS),
          metadata: {
            ...buildUrlMeta(meta),
            section_title: currentSection,
            section_heading: currentSection,
            split_note: "hard_max_chars",
          },
        });
      }
      continue;
    }
    const trial = buf.length === 0 ? para : `${buf.join("\n\n")}\n\n${para}`;
    if (trial.length > MAX_CHUNK_CHARS && buf.length > 0) flush();
    buf.push(para);
    if (buf.join("\n\n").length >= MAX_CHUNK_CHARS) flush();
  }
  flush();

  for (let i = 0; i < out.length - 1; ) {
    if (out[i]!.text.length >= MIN_CHUNK_CHARS) {
      i++;
      continue;
    }
    const merged = `${out[i]!.text}\n\n${out[i + 1]!.text}`;
    if (merged.length > MAX_CHUNK_CHARS + 300) {
      i++;
      continue;
    }
    out[i] = {
      text: merged,
      metadata: {
        ...out[i + 1]!.metadata,
        merged_from_small_chunk: true,
      },
    };
    out.splice(i + 1, 1);
  }

  return out.filter((x) => x.text.trim().length >= 60);
}

async function readBodyWithLimit(response: Response, maxBytes: number): Promise<Uint8Array> {
  if (!response.body) {
    return new Uint8Array();
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.length;
    if (total > maxBytes) {
      throw new IngestionResolutionError(
        "INGESTION_URL_TOO_LARGE",
        `URL response exceeded max_bytes (${maxBytes}).`,
        413
      );
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

export async function urlToChunkPieces(
  sourceUrl: string,
  options: UrlExtractOptions
): Promise<{ fullText: string; pieces: UrlChunkPiece[]; warnings: string[]; stats: UrlExtractionStats; pageTitle: string | null }> {
  const fetchOpts = sanitizeFetchOptions(options.fetch_options);
  const timeoutMs = fetchOpts.timeout_ms ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = fetchOpts.max_bytes ?? DEFAULT_MAX_BYTES;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const warnings: string[] = [];
  try {
    const res = await fetch(sourceUrl, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "user-agent": "DW-SME-IngestionBot/1.0 (+single-page-fetch)",
        accept: "text/html, text/plain;q=0.9, application/xhtml+xml;q=0.8",
      },
    });
    if (!res.ok) {
      throw new IngestionResolutionError(
        "INGESTION_URL_FETCH_FAILED",
        `URL fetch failed with status ${res.status}.`,
        res.status >= 400 && res.status < 500 ? 400 : 502
      );
    }

    const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
    if (!contentType.includes("text/html") && !contentType.includes("text/plain")) {
      throw new IngestionResolutionError(
        "INGESTION_URL_UNSUPPORTED_CONTENT_TYPE",
        `Unsupported content type: ${contentType || "unknown"}. Only text/html and text/plain are supported.`,
        415
      );
    }

    const bytes = await readBodyWithLimit(res, maxBytes);
    if (bytes.length === 0) {
      throw new IngestionResolutionError(
        "INGESTION_URL_EMPTY_RESPONSE",
        "URL response body is empty.",
        422
      );
    }
    const fetchedAt = new Date().toISOString();
    const host = new URL(sourceUrl).hostname.toLowerCase();
    const decoded = new TextDecoder("utf-8", { fatal: false }).decode(bytes);

    if (contentType.includes("text/plain")) {
      const fullText = normalizeWhitespace(decoded);
      if (fullText.length < 120) {
        throw new IngestionResolutionError(
          "INGESTION_URL_NO_MAIN_CONTENT",
          "Fetched text content is too short for reliable ingestion.",
          422
        );
      }
      const pieces = chunkReadableText(fullText, {
        sourceUrl,
        host,
        sourceName: options.source_name,
        pageTitle: null,
        fetchedAt,
      });
      if (pieces.length === 0) {
        throw new IngestionResolutionError(
          "INGESTION_URL_NO_MAIN_CONTENT",
          "No usable chunks were produced from URL content.",
          422
        );
      }
      return {
        fullText,
        pieces,
        warnings,
        stats: {
          bytes_fetched: bytes.length,
          chunk_count: pieces.length,
          content_chars: fullText.length,
          extractor: "text",
        },
        pageTitle: null,
      };
    }

    const doc = new JSDOM(decoded, { url: sourceUrl });
    const reader = new Readability(doc.window.document);
    const article = reader.parse();
    if (!article || !article.textContent || article.textContent.trim().length < 180) {
      throw new IngestionResolutionError(
        "INGESTION_URL_NO_MAIN_CONTENT",
        "Could not extract meaningful main content from URL.",
        422
      );
    }
    const title = article.title?.trim() || doc.window.document.title?.trim() || null;
    const fullText = normalizeWhitespace(article.textContent);
    const pieces = chunkReadableText(fullText, {
      sourceUrl,
      host,
      sourceName: options.source_name,
      pageTitle: title,
      fetchedAt,
    });
    if (pieces.length === 0) {
      throw new IngestionResolutionError(
        "INGESTION_URL_NO_MAIN_CONTENT",
        "Main content extraction produced no usable chunks.",
        422
      );
    }
    if ((article.length ?? 0) < 400) {
      warnings.push("Extracted article length is short; content may be partial.");
    }
    return {
      fullText,
      pieces,
      warnings,
      stats: {
        bytes_fetched: bytes.length,
        chunk_count: pieces.length,
        content_chars: fullText.length,
        extractor: "readability",
      },
      pageTitle: title,
    };
  } catch (e) {
    if (e instanceof IngestionResolutionError) {
      throw e;
    }
    if (e instanceof Error && e.name === "AbortError") {
      throw new IngestionResolutionError(
        "INGESTION_URL_TIMEOUT",
        `URL fetch timed out after ${timeoutMs}ms.`,
        504
      );
    }
    const msg = e instanceof Error ? e.message : String(e);
    throw new IngestionResolutionError(
      "INGESTION_URL_FETCH_FAILED",
      `URL ingestion failed: ${msg}`,
      502
    );
  } finally {
    clearTimeout(timer);
  }
}
