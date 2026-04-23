import "dotenv/config";

import OpenAI from "openai";

import { env } from "../config/env";

const MODEL = "text-embedding-3-small";
const EXPECTED_DIMENSIONS = 1536;
/** Heuristic cap (~8k tokens) to avoid oversized requests before they hit the API. */
const MAX_INPUT_CHARS = 32_000;

let client: OpenAI | null = null;

function getApiKey(): string {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) {
    throw new Error(
      "OPENAI_API_KEY is missing or empty. Set it in backend/.env (see env.example if present)."
    );
  }
  return key;
}

function getClient(): OpenAI {
  if (!client) {
    client = new OpenAI({ apiKey: getApiKey() });
  }
  return client;
}

function assertInputLength(label: string, text: string): void {
  if (text.length > MAX_INPUT_CHARS) {
    throw new Error(
      `${label}: input exceeds maximum length (${MAX_INPUT_CHARS} characters). Split or truncate before embedding.`
    );
  }
}

function validateDimensions(embedding: number[], label: string): void {
  if (embedding.length !== EXPECTED_DIMENSIONS) {
    throw new Error(
      `${label}: expected embedding length ${EXPECTED_DIMENSIONS}, got ${embedding.length}`
    );
  }
}

function mapOpenAIError(e: unknown): Error {
  if (e instanceof Error) {
    return e;
  }
  return new Error(String(e));
}

/**
 * Single text → single vector (text-embedding-3-small, 1536 dims).
 * Does not log input text or secrets.
 */
export async function embedOne(text: string): Promise<number[]> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error("embedOne: text must not be empty after trim");
  }
  assertInputLength("embedOne", trimmed);

  try {
    const res = await getClient().embeddings.create({
      model: MODEL,
      input: trimmed,
    });
    const embedding = res.data[0]?.embedding;
    if (!embedding?.length) {
      throw new Error("embedOne: API returned no embedding");
    }
    validateDimensions(embedding, "embedOne");
    return embedding;
  } catch (e) {
    const err = mapOpenAIError(e);
    if (
      err.message.startsWith("embedOne:") ||
      err.message.startsWith("OPENAI_API_KEY") ||
      err.message.includes("expected embedding length")
    ) {
      throw err;
    }
    console.error("[embeddings]", err.message);
    throw new Error(`Embedding request failed: ${err.message}`);
  }
}

/**
 * Multiple texts → vectors in the same order. Batched to limit request size.
 */
export async function embedBatch(texts: string[]): Promise<number[][]> {
  if (!Array.isArray(texts)) {
    throw new Error("embedBatch: texts must be an array");
  }
  if (texts.length === 0) {
    throw new Error("embedBatch: texts must not be empty");
  }

  const trimmed: string[] = [];
  for (let i = 0; i < texts.length; i++) {
    const t = texts[i];
    if (typeof t !== "string") {
      throw new Error(`embedBatch: item at index ${i} must be a string`);
    }
    const s = t.trim();
    if (!s) {
      throw new Error(`embedBatch: empty string at index ${i} after trim`);
    }
    assertInputLength(`embedBatch[${i}]`, s);
    trimmed.push(s);
  }

  try {
    const out: number[][] = [];
    const batchSize = Math.max(1, Math.min(env.embeddingApiBatchSize, 2048));
    for (let offset = 0; offset < trimmed.length; offset += batchSize) {
      const chunk = trimmed.slice(offset, offset + batchSize);
      console.info("[embeddings:batch]", {
        offset,
        batch_inputs: chunk.length,
        total_inputs: trimmed.length,
      });
      const res = await getClient().embeddings.create({
        model: MODEL,
        input: chunk,
      });
      const byIndex = [...res.data].sort((a, b) => a.index - b.index);
      if (byIndex.length !== chunk.length) {
        throw new Error("embedBatch: response size mismatch");
      }
      for (let j = 0; j < byIndex.length; j++) {
        const embedding = byIndex[j]?.embedding;
        if (!embedding?.length) {
          throw new Error(`embedBatch: missing embedding for batch offset ${offset + j}`);
        }
        validateDimensions(embedding, `embedBatch[${offset + j}]`);
        out.push(embedding);
      }
    }
    return out;
  } catch (e) {
    const err = mapOpenAIError(e);
    if (
      err.message.startsWith("embedBatch:") ||
      err.message.startsWith("OPENAI_API_KEY") ||
      err.message.includes("expected embedding length") ||
      err.message.includes("exceeds maximum length")
    ) {
      throw err;
    }
    console.error("[embeddings]", err.message);
    throw new Error(`Embedding request failed: ${err.message}`);
  }
}
