import "dotenv/config";

import OpenAI from "openai";

import type { AssembledContext } from "./context-assembly.service";

const CHAT_MODEL = "gpt-4o-mini";

export type GeneratedCitation = {
  source_id: string;
  document_id: string;
  chunk_id: string;
};

export type GeneratedCitationMetadata = GeneratedCitation & {
  source_name: string;
  authority_level: string;
  page_number: number | null;
  page_start: number | null;
  page_end: number | null;
  section_title: string | null;
  metadata: unknown;
};

export type GeneratedAnswerResult = {
  answer: string;
  citations: GeneratedCitation[];
  citation_metadata: GeneratedCitationMetadata[];
  retrieval_summary: {
    retrieved_count: number;
    used_count: number;
    mode: string;
  };
  guideline_updates: string[];
  exam_notes: string[];
};

let client: OpenAI | null = null;

function getClient(): OpenAI {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) {
    throw new Error(
      "OPENAI_API_KEY is missing or empty. Set it in backend/.env for answer generation."
    );
  }
  if (!client) {
    client = new OpenAI({ apiKey: key });
  }
  return client;
}

const CITATION_KEY_SEP = "\u0000";

function citationKey(s: GeneratedCitation): string {
  return `${s.source_id}${CITATION_KEY_SEP}${s.document_id}${CITATION_KEY_SEP}${s.chunk_id}`;
}

function buildValidCitationSet(context: AssembledContext): Set<string> {
  return new Set(context.items.map((i) => citationKey(i)));
}

function mapCitationMetadata(
  citations: GeneratedCitation[],
  context: AssembledContext
): GeneratedCitationMetadata[] {
  const byKey = new Map<string, AssembledContext["items"][number]>();
  for (const item of context.items) {
    byKey.set(citationKey(item), item);
  }
  const out: GeneratedCitationMetadata[] = [];
  for (const c of citations) {
    const row = byKey.get(citationKey(c));
    if (!row) continue;
    const metadata =
      row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {};
    const numOrNull = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
    const strOrNull = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
    out.push({
      ...c,
      source_name: row.source_name,
      authority_level: row.authority_level,
      page_number: numOrNull(metadata.page_number),
      page_start: numOrNull(metadata.page_start),
      page_end: numOrNull(metadata.page_end),
      section_title: strOrNull(metadata.section_title) ?? strOrNull(metadata.section_heading),
      metadata: row.metadata,
    });
  }
  return out;
}

/**
 * Strict grounding: answer only from supplied context; JSON-only reply shape.
 */
const SYSTEM_PROMPT = `You are a medical-education assistant for a governed RAG system.

Rules (non-negotiable):
- Answer ONLY using information that appears in the provided context items. Do not use outside knowledge.
- If the context does not contain enough information to answer safely, state that clearly in "answer" and use an empty "citations" array (or only citations for snippets you actually used to say "insufficient context").
- Do NOT invent facts, guidelines, exam facts, or citations.
- Keep wording concise and concrete. Avoid generic safety/filler disclaimers unless uncertainty is directly caused by missing/weak context.
- Every object in "citations" MUST reference exactly one context item: the same source_id, document_id, and chunk_id that appear in that item. Never cite an id triple that is not in the context.
- "guideline_updates" and "exam_notes" must be short strings ONLY when clearly supported by cited context; otherwise return empty arrays [].
- Respond with a single JSON object only, no markdown fences, no extra keys beyond those specified.

Required JSON shape (exact keys):
{
  "answer": "string",
  "citations": [
    { "source_id": "string", "document_id": "string", "chunk_id": "string" }
  ],
  "guideline_updates": [],
  "exam_notes": []
}`;

function parseJsonObject(content: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("generateGroundedAnswer: failed to parse model JSON response");
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("generateGroundedAnswer: model response is not a JSON object");
  }
  return parsed as Record<string, unknown>;
}

function coerceStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter((x): x is string => typeof x === "string");
}

function filterValidCitations(raw: unknown, validKeys: Set<string>): GeneratedCitation[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Set<string>();
  const out: GeneratedCitation[] = [];
  for (const entry of raw) {
    if (entry === null || typeof entry !== "object" || Array.isArray(entry)) {
      continue;
    }
    const o = entry as Record<string, unknown>;
    const source_id = o.source_id;
    const document_id = o.document_id;
    const chunk_id = o.chunk_id;
    if (typeof source_id !== "string" || typeof document_id !== "string" || typeof chunk_id !== "string") {
      continue;
    }
    const c: GeneratedCitation = { source_id, document_id, chunk_id };
    const k = citationKey(c);
    if (!validKeys.has(k) || seen.has(k)) {
      continue;
    }
    seen.add(k);
    out.push(c);
  }
  return out;
}

/**
 * Grounded chat completion over assembled retrieval only. Does not call retrieval or assembly.
 */
export async function generateGroundedAnswer(args: {
  query: string;
  context: AssembledContext;
}): Promise<GeneratedAnswerResult> {
  const query = args.query?.trim();
  if (!query) {
    throw new Error("generateGroundedAnswer: query must not be empty");
  }

  const { context } = args;
  const retrieval_summary = {
    retrieved_count: context.retrieval_summary.retrieved_count,
    used_count: context.retrieval_summary.used_count,
    mode: context.retrieval_summary.mode,
  };

  if (context.items.length === 0) {
    return {
      answer:
        "I could not find enough grounded information in the available sources to answer this question.",
      citations: [],
      citation_metadata: [],
      retrieval_summary,
      guideline_updates: [],
      exam_notes: [],
    };
  }

  const contextPayload = {
    user_query: query,
    context_items: context.items.map((item, index) => ({
      index: index + 1,
      source_id: item.source_id,
      document_id: item.document_id,
      chunk_id: item.chunk_id,
      source_name: item.source_name,
      authority_level: item.authority_level,
      metadata: item.metadata,
      text: item.text,
    })),
  };

  const userContent = JSON.stringify(contextPayload);

  let rawContent: string;
  try {
    const completion = await getClient().chat.completions.create({
      model: CHAT_MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: userContent,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    });
    rawContent = completion.choices[0]?.message?.content ?? "";
  } catch (e) {
    const msg = e instanceof Error ? e.message : "OpenAI request failed";
    console.error("[answer-generation]", msg);
    throw new Error(`generateGroundedAnswer: ${msg}`);
  }

  if (!rawContent.trim()) {
    throw new Error("generateGroundedAnswer: empty model response");
  }

  const obj = parseJsonObject(rawContent);
  const answerRaw = obj.answer;
  if (typeof answerRaw !== "string" || !answerRaw.trim()) {
    throw new Error("generateGroundedAnswer: model JSON missing non-empty string field \"answer\"");
  }

  const validKeys = buildValidCitationSet(context);
  const citations = filterValidCitations(obj.citations, validKeys);
  const citation_metadata = mapCitationMetadata(citations, context);

  return {
    answer: answerRaw.trim(),
    citations,
    citation_metadata,
    retrieval_summary,
    guideline_updates: coerceStringArray(obj.guideline_updates),
    exam_notes: coerceStringArray(obj.exam_notes),
  };
}
