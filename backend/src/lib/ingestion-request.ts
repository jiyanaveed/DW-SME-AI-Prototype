/**
 * Universal ingestion request parsing and validation (contract layer).
 * PDF requires `pdf_base64`; URL fetch/extraction is handled in ingestion.routes.
 */
import { AUTHORITY_LEVELS_DESC } from "../types/governance";
import type { IngestionPayloadType, ParsedIngestionPayload } from "../types/ingestion";

const AUTHORITY_SET = new Set<string>(AUTHORITY_LEVELS_DESC);

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function parseAuthorityLevel(raw: unknown): { ok: true; value: string } | { ok: false; message: string } {
  if (typeof raw !== "string") {
    return { ok: false, message: "authority_level is required" };
  }
  const trimmed = raw.trim();
  if (!AUTHORITY_SET.has(trimmed)) {
    return {
      ok: false,
      message: `authority_level must be one of: ${AUTHORITY_LEVELS_DESC.join(", ")}`,
    };
  }
  return { ok: true, value: trimmed };
}

function parseCommonSourceFields(
  b: Record<string, unknown>
): { ok: true; name: string; category: string; authority_level: string; priority: number } | { ok: false; message: string } {
  if (typeof b.name !== "string" || !b.name.trim()) {
    return { ok: false, message: "name is required" };
  }
  if (typeof b.category !== "string" || !b.category.trim()) {
    return { ok: false, message: "category is required" };
  }
  const auth = parseAuthorityLevel(b.authority_level);
  if (!auth.ok) {
    return auth;
  }
  if (typeof b.priority !== "number" || !Number.isInteger(b.priority)) {
    return { ok: false, message: "priority must be an integer" };
  }
  return {
    ok: true,
    name: b.name.trim(),
    category: b.category.trim(),
    authority_level: auth.value,
    priority: b.priority,
  };
}

const PAYLOAD_TYPES = new Set<IngestionPayloadType>(["pdf", "url", "text"]);

function isHttpUrl(s: string): boolean {
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

const SHA256_HEX = /^[a-fA-F0-9]{64}$/;

export type IngestionRequestContract = "legacy" | "universal";

/**
 * Parses POST /ingestion JSON body into a discriminated payload.
 * Legacy: omit `type` and send `file_content` (treated as type "text").
 */
export function parseIngestionRequestBody(
  body: unknown
):
  | { ok: true; payload: ParsedIngestionPayload; requestContract: IngestionRequestContract }
  | { ok: false; message: string } {
  if (!isPlainObject(body)) {
    return { ok: false, message: "Request body must be a JSON object" };
  }

  const common = parseCommonSourceFields(body);
  if (!common.ok) {
    return common;
  }

  const { name, category, authority_level, priority } = common;

  if (body.type === undefined) {
    if (typeof body.file_content !== "string") {
      return { ok: false, message: "file_content is required and must be a string (legacy ingestion)" };
    }
    return {
      ok: true,
      requestContract: "legacy",
      payload: {
        type: "text",
        name,
        category,
        authority_level,
        priority,
        text: body.file_content,
      },
    };
  }

  if (typeof body.type !== "string" || !PAYLOAD_TYPES.has(body.type as IngestionPayloadType)) {
    return {
      ok: false,
      message: `type must be one of: pdf, url, text (or omit type for legacy file_content ingestion)`,
    };
  }

  const t = body.type as IngestionPayloadType;

  if (t === "text") {
    const textField =
      typeof body.text === "string"
        ? body.text
        : typeof body.file_content === "string"
          ? body.file_content
          : null;
    if (textField === null) {
      return { ok: false, message: 'type "text" requires a string "text" (or legacy alias "file_content")' };
    }
    return {
      ok: true,
      requestContract: "universal",
      payload: {
        type: "text",
        name,
        category,
        authority_level,
        priority,
        text: textField,
      },
    };
  }

  if (t === "url") {
    if (typeof body.url !== "string" || !body.url.trim()) {
      return { ok: false, message: 'type "url" requires a non-empty string "url"' };
    }
    const url = body.url.trim();
    if (!isHttpUrl(url)) {
      return { ok: false, message: 'type "url" requires a valid http(s) URL in "url"' };
    }
    if (body.fetch_options !== undefined) {
      if (!isPlainObject(body.fetch_options)) {
        return { ok: false, message: 'type "url" optional "fetch_options" must be a JSON object' };
      }
    }
    return {
      ok: true,
      requestContract: "universal",
      payload: {
        type: "url",
        name,
        category,
        authority_level,
        priority,
        url,
        fetch_options: body.fetch_options as Record<string, unknown> | undefined,
      },
    };
  }

  if (t === "pdf") {
    if (typeof body.file_name !== "string" || !body.file_name.trim()) {
      return { ok: false, message: 'type "pdf" requires a non-empty string "file_name"' };
    }
    if (body.mime_type !== undefined) {
      if (typeof body.mime_type !== "string" || body.mime_type !== "application/pdf") {
        return { ok: false, message: 'type "pdf" optional "mime_type" must be "application/pdf" when provided' };
      }
    }
    if (body.byte_length !== undefined) {
      if (typeof body.byte_length !== "number" || !Number.isInteger(body.byte_length) || body.byte_length < 0) {
        return { ok: false, message: 'type "pdf" optional "byte_length" must be a non-negative integer' };
      }
    }
    if (body.sha256 !== undefined) {
      if (typeof body.sha256 !== "string" || !SHA256_HEX.test(body.sha256)) {
        return { ok: false, message: 'type "pdf" optional "sha256" must be a 64-character hex string' };
      }
    }
    if (body.storage_ref !== undefined && typeof body.storage_ref !== "string") {
      return { ok: false, message: 'type "pdf" optional "storage_ref" must be a string' };
    }
    if (typeof body.pdf_base64 !== "string" || !body.pdf_base64.trim()) {
      return {
        ok: false,
        message: 'type "pdf" requires non-empty "pdf_base64" (standard base64-encoded PDF bytes)',
      };
    }
    return {
      ok: true,
      requestContract: "universal",
      payload: {
        type: "pdf",
        name,
        category,
        authority_level,
        priority,
        file_name: body.file_name.trim(),
        mime_type: body.mime_type as string | undefined,
        byte_length: body.byte_length as number | undefined,
        sha256: body.sha256 as string | undefined,
        storage_ref: body.storage_ref as string | undefined,
        pdf_base64: body.pdf_base64.trim(),
      },
    };
  }

  return { ok: false, message: "Invalid ingestion type" };
}
