import { dbPool } from "../db/client";
import type {
  CreateQueryLogInput,
  QueryLogRecord,
  QueryLogStatus,
  QueryRecord,
} from "../types/logging";
import { QUERY_LOG_STATUSES } from "../types/logging";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function toJsonbString(value: unknown): string {
  return JSON.stringify(value ?? null);
}

function assertQueryText(queryText: string): string {
  const t = queryText?.trim();
  if (!t) {
    throw new Error("createQuery: queryText is required");
  }
  return t;
}

function assertQueryLogStatus(status: string): asserts status is QueryLogStatus {
  if (!QUERY_LOG_STATUSES.includes(status as QueryLogStatus)) {
    throw new Error(
      `createQueryLog: invalid status "${status}" (expected one of: ${QUERY_LOG_STATUSES.join(", ")})`
    );
  }
}

function assertQueryId(queryId: string): void {
  if (!queryId || !UUID_RE.test(queryId)) {
    throw new Error("createQueryLog: query_id must be a valid UUID");
  }
}

function assertCreateQueryLogInput(input: CreateQueryLogInput): void {
  assertQueryId(input.query_id);
  assertQueryLogStatus(input.status);
  if (!Array.isArray(input.sources_used)) {
    throw new Error("createQueryLog: sources_used must be an array");
  }
  if (!Number.isInteger(input.chunks_retrieved) || input.chunks_retrieved < 0) {
    throw new Error("createQueryLog: chunks_retrieved must be a non-negative integer");
  }
  if (typeof input.response_summary !== "string") {
    throw new Error("createQueryLog: response_summary must be a string");
  }
}

const QUERY_RETURN = "id, query_text, filters, created_at";
const LOG_RETURN =
  "id, query_id, status, sources_used, chunks_retrieved, response_summary, created_at";

export async function createQuery(
  queryText: string,
  filters?: unknown
): Promise<QueryRecord> {
  const text = assertQueryText(queryText);
  const filtersJson = toJsonbString(filters ?? {});

  const { rows } = await dbPool.query<QueryRecord>(
    `INSERT INTO queries (query_text, filters)
     VALUES ($1, $2::jsonb)
     RETURNING ${QUERY_RETURN}`,
    [text, filtersJson]
  );
  const row = rows[0];
  if (!row) {
    throw new Error("createQuery: insert returned no row");
  }
  return row;
}

export async function createQueryLog(input: CreateQueryLogInput): Promise<QueryLogRecord> {
  assertCreateQueryLogInput(input);

  const sourcesJson = toJsonbString(input.sources_used);

  const { rows } = await dbPool.query<QueryLogRecord>(
    `INSERT INTO query_logs (query_id, status, sources_used, chunks_retrieved, response_summary)
     VALUES ($1::uuid, $2, $3::jsonb, $4, $5)
     RETURNING ${LOG_RETURN}`,
    [
      input.query_id,
      input.status,
      sourcesJson,
      input.chunks_retrieved,
      input.response_summary,
    ]
  );
  const row = rows[0];
  if (!row) {
    throw new Error("createQueryLog: insert returned no row");
  }
  return row;
}

export async function getQueryLogs(): Promise<QueryLogRecord[]> {
  const { rows } = await dbPool.query<QueryLogRecord>(
    `SELECT ${LOG_RETURN} FROM query_logs ORDER BY created_at DESC`
  );
  return rows;
}
