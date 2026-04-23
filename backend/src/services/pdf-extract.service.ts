/**
 * PDF text extraction (pdf.js) and retrieval-oriented chunking with page + section metadata.
 * Text-layer only — no OCR; see metadata.limitations on each chunk.
 */

import { IngestionResolutionError } from "./ingestion-errors";

export type PdfPageExtract = {
  pageNumber: number;
  text: string;
};

export type PdfChunkPiece = {
  text: string;
  metadata: Record<string, unknown>;
};

export type PdfExtractionStats = {
  page_count: number;
  non_empty_pages: number;
  empty_pages: number;
  chunk_count: number;
  avg_chunk_chars: number;
};

type TextContentItem = {
  str?: string;
  transform?: number[];
};

type PdfJsModule = {
  getDocument: (args: {
    data: Uint8Array;
    useSystemFonts: boolean;
    isEvalSupported: boolean;
    disableFontFace: boolean;
  }) => { promise: Promise<{ numPages: number; getPage: (n: number) => Promise<{ getTextContent: () => Promise<{ items: unknown[] }> }>; cleanup: () => Promise<void> }> };
};

const MIN_CHUNK_CHARS = 380;
const MAX_CHUNK_CHARS = 1950;
const HARD_SPLIT = 4200;

function isLikelyPdfJsRuntimeImportError(message: string): boolean {
  const m = message.toLowerCase();
  return (
    m.includes("require() of es module") ||
    m.includes("dynamic import()") ||
    m.includes("must use import") ||
    m.includes("cannot find module") ||
    m.includes("pdf.mjs")
  );
}

/**
 * Use native runtime dynamic import (not TS-transpiled require) for pdfjs ESM in CJS runtime.
 */
async function importPdfJsRuntime(): Promise<PdfJsModule> {
  const dynamicImport = new Function("specifier", "return import(specifier)") as (
    specifier: string
  ) => Promise<unknown>;
  const mod = await dynamicImport("pdfjs-dist/legacy/build/pdf.mjs");
  if (!mod || typeof mod !== "object" || !("getDocument" in mod)) {
    throw new Error("pdfjs-dist module loaded without getDocument export");
  }
  return mod as PdfJsModule;
}

function normalizeWhitespace(s: string): string {
  return s.replace(/\r\n/g, "\n").replace(/[\t\f\v]+/g, " ").replace(/ +/g, " ").trim();
}

/** Group pdf.js text items into lines (single-column books). */
function mergeTextItemsToLines(items: TextContentItem[]): string {
  const tol = 2.75;
  type LineBucket = { y: number; parts: { x: number; str: string }[] };
  const buckets: LineBucket[] = [];

  for (const item of items) {
    if (typeof item.str !== "string" || !item.str.trim()) continue;
    const t = item.transform;
    if (!t || t.length < 6) continue;
    const x = t[4]!;
    const y = t[5]!;
    let placed = false;
    for (const b of buckets) {
      if (Math.abs(b.y - y) < tol) {
        b.parts.push({ x, str: item.str });
        placed = true;
        break;
      }
    }
    if (!placed) {
      buckets.push({ y, parts: [{ x, str: item.str }] });
    }
  }

  buckets.sort((a, b) => b.y - a.y);
  return buckets
    .map((b) =>
      b.parts
        .sort((p, q) => p.x - q.x)
        .map((p) => p.str)
        .join(" ")
    )
    .join("\n");
}

export async function extractPdfPages(buffer: Buffer): Promise<{ pages: PdfPageExtract[]; warnings: string[] }> {
  const warnings: string[] = [];
  let numPages = 0;
  let pdfjs: PdfJsModule;
  try {
    pdfjs = await importPdfJsRuntime();
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new IngestionResolutionError(
      "INGESTION_PDF_PARSER_RUNTIME",
      `PDF parser runtime load failed (ESM/CJS import issue): ${msg}`,
      500
    );
  }
  try {
    const { getDocument } = pdfjs;
    const data = new Uint8Array(buffer);
    const loadingTask = getDocument({
      data,
      useSystemFonts: true,
      isEvalSupported: false,
      disableFontFace: true,
    });
    const pdf = await loadingTask.promise;
    numPages = pdf.numPages;
    console.info("[pdf:extract] pages_detected", { page_count: numPages });
    const pages: PdfPageExtract[] = [];

    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const raw = mergeTextItemsToLines(content.items as TextContentItem[]);
      const text = normalizeWhitespace(raw);
      pages.push({ pageNumber: i, text });
    }

    stripLikelyRepeatedHeaderFooterLines(pages, warnings);

    const nonEmpty = pages.filter((p) => p.text.length > 0).length;
    console.info("[pdf:extract] text_layer_extraction_complete", {
      page_count: pages.length,
      non_empty_pages: nonEmpty,
      empty_pages: pages.length - nonEmpty,
    });

    await pdf.cleanup();
    return { pages, warnings };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (isLikelyPdfJsRuntimeImportError(msg)) {
      throw new IngestionResolutionError(
        "INGESTION_PDF_PARSER_RUNTIME",
        `PDF parser runtime load failed (ESM/CJS import issue): ${msg}`,
        500
      );
    }
    throw new IngestionResolutionError(
      "INGESTION_PDF_INVALID",
      `PDF could not be parsed or is corrupted: ${msg}`,
      400
    );
  }
}

function stripLikelyRepeatedHeaderFooterLines(pages: PdfPageExtract[], warnings: string[]): void {
  if (pages.length < 6) return;

  const firstCounts = new Map<string, number>();
  const lastCounts = new Map<string, number>();

  for (const p of pages) {
    if (!p.text) continue;
    const lines = p.text.split("\n").map((x) => x.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    const first = lines[0]!;
    const last = lines[lines.length - 1]!;
    if (first.length <= 120) firstCounts.set(first, (firstCounts.get(first) ?? 0) + 1);
    if (last.length <= 120) lastCounts.set(last, (lastCounts.get(last) ?? 0) + 1);
  }

  const threshold = Math.max(3, Math.ceil(pages.length * 0.35));
  const repeatedFirst = new Set([...firstCounts.entries()].filter(([, n]) => n >= threshold).map(([k]) => k));
  const repeatedLast = new Set([...lastCounts.entries()].filter(([, n]) => n >= threshold).map(([k]) => k));
  if (repeatedFirst.size === 0 && repeatedLast.size === 0) return;

  let touched = 0;
  for (const p of pages) {
    const lines = p.text.split("\n").map((x) => x.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    if (repeatedFirst.has(lines[0]!)) lines.shift();
    if (lines.length > 0 && repeatedLast.has(lines[lines.length - 1]!)) lines.pop();
    const next = normalizeWhitespace(lines.join("\n"));
    if (next !== p.text) touched++;
    p.text = next;
  }
  warnings.push(
    `Header/footer suppression applied to ${touched} page(s); repeated short boundary lines were removed heuristically.`
  );
}

export function looksLikeSectionHeading(line: string): boolean {
  const t = line.trim();
  if (t.length < 3 || t.length > 200) return false;
  if (/^\d+(\.\d+){0,4}([\s.)]|[\s]+)\S/.test(t)) return true;
  if (/^(chapter|section|appendix|part|volume|book)\s+[\dIVXLC]+/i.test(t)) return true;
  if (t.length <= 72 && t === t.toUpperCase() && /[A-Z]/.test(t) && !t.endsWith(".")) return true;
  return false;
}

type Para = { page: number; text: string };

function paragraphsFromPages(pages: PdfPageExtract[]): Para[] {
  const out: Para[] = [];
  for (const p of pages) {
    const parts = p.text.split(/\n\s*\n+/).map((x) => normalizeWhitespace(x)).filter(Boolean);
    for (const text of parts) {
      out.push({ page: p.pageNumber, text });
    }
  }
  return out;
}

function basePdfMeta(fileMeta: { file_name: string; source_name: string }): Record<string, unknown> {
  return {
    source_kind: "pdf",
    source_type: "pdf",
    file_name: fileMeta.file_name,
    source_name: fileMeta.source_name,
    source_display_name: fileMeta.source_name,
    extractor: "pdfjs-dist",
    extractor_name: "pdfjs-dist",
    text_layer_only: true,
    chunking_strategy: "pdf_paragraph_stream+heading_split+size_merge",
    limitations:
      "Text-layer extraction only. Scanned pages, complex tables, figures, equations, and multi-column layouts may be missing, reordered, or garbled. No OCR.",
  };
}

function pageRangeMeta(paras: Para[]): Pick<PdfChunkPiece["metadata"], "page_start" | "page_end" | "page_span"> {
  const pages = paras.map((p) => p.page);
  const ps = Math.min(...pages);
  const pe = Math.max(...pages);
  return { page_start: ps, page_end: pe, page_span: pe - ps + 1 };
}

function hardSplitOversized(text: string, page: number, section: string | null, fileMeta: { file_name: string; source_name: string }): PdfChunkPiece[] {
  const pieces: PdfChunkPiece[] = [];
  const base = basePdfMeta(fileMeta);
  for (let i = 0; i < text.length; i += MAX_CHUNK_CHARS) {
    const slice = text.slice(i, i + MAX_CHUNK_CHARS);
    pieces.push({
      text: slice,
      metadata: {
        ...base,
        page_start: page,
        page_end: page,
        page_span: 1,
        page_number: page,
        section_title: section,
        section_heading: section,
        split_note: "hard_max_chars",
      },
    });
  }
  return pieces;
}

/**
 * Build full document text for `documents.content_text` and chunk pieces with citation-oriented metadata.
 */
export function chunkPdfPagesForRetrieval(
  pages: PdfPageExtract[],
  fileMeta: { file_name: string; source_name: string }
): { fullText: string; pieces: PdfChunkPiece[] } {
  const nonEmpty = pages.filter((p) => p.text.length > 0);
  if (nonEmpty.length === 0) {
    throw new IngestionResolutionError(
      "INGESTION_PDF_NO_EXTRACTABLE_TEXT",
      "No extractable text found in PDF (may be image-only or protected). OCR is not enabled.",
      422
    );
  }

  const fullText = pages.map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`).join("\n\n");

  const stream = paragraphsFromPages(pages);
  const pieces: PdfChunkPiece[] = [];
  let activeSection: string | null = null;
  let buf: Para[] = [];

  const flushBuf = () => {
    if (buf.length === 0) return;
    const text = buf.map((b) => b.text).join("\n\n");
    const pr = pageRangeMeta(buf);
    pieces.push({
      text,
      metadata: {
        ...basePdfMeta(fileMeta),
        ...pr,
        section_title: activeSection,
        section_heading: activeSection,
      },
    });
    buf = [];
  };

  for (const para of stream) {
    const lines = para.text.split("\n").map((l) => l.trim()).filter(Boolean);
    const headCandidate = lines[0] ?? "";
    if (lines.length <= 2 && looksLikeSectionHeading(headCandidate)) {
      flushBuf();
      activeSection = headCandidate;
      continue;
    }

    if (para.text.length > HARD_SPLIT) {
      flushBuf();
      pieces.push(...hardSplitOversized(para.text, para.page, activeSection, fileMeta));
      continue;
    }

    const trial = buf.length === 0 ? para.text : `${buf.map((b) => b.text).join("\n\n")}\n\n${para.text}`;
    if (trial.length > MAX_CHUNK_CHARS && buf.length > 0) {
      flushBuf();
    }

    if (para.text.length > MAX_CHUNK_CHARS) {
      flushBuf();
      pieces.push(...hardSplitOversized(para.text, para.page, activeSection, fileMeta));
      continue;
    }

    buf.push(para);
    const joined = buf.map((b) => b.text).join("\n\n");
    if (joined.length >= MAX_CHUNK_CHARS) {
      flushBuf();
    }
  }
  flushBuf();

  mergeUndersizedChunksInPlace(pieces, MIN_CHUNK_CHARS, MAX_CHUNK_CHARS + 400, fileMeta);

  const filtered = pieces.filter((p) => p.text.trim().length >= 40);
  if (filtered.length === 0) {
    throw new IngestionResolutionError(
      "INGESTION_PDF_NO_EXTRACTABLE_TEXT",
      "Extracted text produced no usable chunks (content too fragmented).",
      422
    );
  }

  return { fullText, pieces: filtered };
}

function mergeUndersizedChunksInPlace(
  pieces: PdfChunkPiece[],
  minChars: number,
  mergeMax: number,
  fileMeta: { file_name: string; source_name: string }
): void {
  if (pieces.length <= 1) return;
  let i = 0;
  while (i < pieces.length - 1) {
    const a = pieces[i]!;
    const b = pieces[i + 1]!;
    if (a.text.length >= minChars) {
      i++;
      continue;
    }
    const mergedText = `${a.text}\n\n${b.text}`;
    if (mergedText.length > mergeMax) {
      i++;
      continue;
    }
    const pa = a.metadata.page_start as number;
    const pbStart = b.metadata.page_start as number;
    const paEnd = a.metadata.page_end as number;
    const pbEnd = b.metadata.page_end as number;
    pieces[i] = {
      text: mergedText,
      metadata: {
        ...basePdfMeta(fileMeta),
        page_start: Math.min(pa, pbStart),
        page_end: Math.max(paEnd, pbEnd),
        page_span: Math.max(paEnd, pbEnd) - Math.min(pa, pbStart) + 1,
        page_number: null,
        section_title: (a.metadata.section_title as string | null) ?? (b.metadata.section_title as string | null) ?? null,
        section_heading: (a.metadata.section_heading as string | null) ?? b.metadata.section_heading ?? null,
        merged_from_small_chunk: true,
      },
    };
    pieces.splice(i + 1, 1);
  }
}

/** Full pipeline: buffer → pages → chunks (throws IngestionResolutionError). */
export async function pdfBufferToChunkPieces(
  buffer: Buffer,
  fileMeta: { file_name: string; source_name: string }
): Promise<{ fullText: string; pieces: PdfChunkPiece[]; warnings: string[]; stats: PdfExtractionStats }> {
  const { pages, warnings } = await extractPdfPages(buffer);
  const emptyPages = pages.filter((p) => p.text.length === 0).map((p) => p.pageNumber);
  if (emptyPages.length > 0) {
    warnings.push(
      `Skipped ${emptyPages.length} page(s) with no extractable text: ${emptyPages.slice(0, 20).join(", ")}${
        emptyPages.length > 20 ? ", ..." : ""
      }`
    );
  }
  const { fullText, pieces } = chunkPdfPagesForRetrieval(pages, fileMeta);
  const totalChunkChars = pieces.reduce((acc, p) => acc + p.text.length, 0);
  console.info("[pdf:extract] chunking_complete", {
    file_name: fileMeta.file_name,
    page_count: pages.length,
    chunk_count: pieces.length,
    avg_chunk_chars: pieces.length > 0 ? Math.round(totalChunkChars / pieces.length) : 0,
  });
  const stats: PdfExtractionStats = {
    page_count: pages.length,
    non_empty_pages: pages.length - emptyPages.length,
    empty_pages: emptyPages.length,
    chunk_count: pieces.length,
    avg_chunk_chars: pieces.length > 0 ? Math.round(totalChunkChars / pieces.length) : 0,
  };
  return { fullText, pieces, warnings, stats };
}
