import type { ContextChunk } from "../types/retrieval";

export type AssembledContextItem = {
  source_id: string;
  source_name: string;
  authority_level: string;
  document_id: string;
  chunk_id: string;
  text: string;
  metadata: unknown;
};

export type AssembledContext = {
  items: AssembledContextItem[];
  retrieval_summary: {
    retrieved_count: number;
    used_count: number;
    mode: "vector-first";
  };
};

function chunkToItem(c: ContextChunk): AssembledContextItem {
  return {
    source_id: c.source_id,
    source_name: c.source_name,
    authority_level: c.authority_level,
    document_id: c.document_id,
    chunk_id: c.chunk_id,
    text: c.chunk_text,
    metadata: c.metadata,
  };
}

/**
 * Build an LLM-ready context package from governed retrieval rows.
 * Dedupes by `chunk_id` (first occurrence order preserved). No truncation or LLM calls.
 */
export function assembleContext(chunks: ContextChunk[]): AssembledContext {
  const retrieved_count = chunks.length;
  const seen = new Set<string>();
  const items: AssembledContextItem[] = [];

  for (const c of chunks) {
    if (seen.has(c.chunk_id)) {
      continue;
    }
    seen.add(c.chunk_id);
    items.push(chunkToItem(c));
  }

  return {
    items,
    retrieval_summary: {
      retrieved_count,
      used_count: items.length,
      mode: "vector-first",
    },
  };
}
