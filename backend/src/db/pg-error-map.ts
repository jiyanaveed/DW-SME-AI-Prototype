import { env } from "../config/env";

/** Structured classification for guideline-monitoring DB errors (no secrets). */
export type GuidelineDbErrorCode =
  | "DB_NOT_CONFIGURED"
  | "DB_TIMEOUT"
  | "DB_AUTH"
  | "DB_SSL"
  | "DB_NETWORK"
  | "DB_SCHEMA"
  | "DB_POOLER"
  | "DB_UNKNOWN";

export function classifyGuidelineDbError(err: unknown): {
  code: GuidelineDbErrorCode;
  publicMessage: string;
  httpStatus: number;
} {
  const raw = err instanceof Error ? err.message : String(err);
  const msg = raw || "Unknown database error";
  const lower = msg.toLowerCase();
  const pgCode =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code: unknown }).code)
      : "";

  if (lower.includes("circuit breaker") || lower.includes("failed to retrieve database credentials")) {
    return {
      code: "DB_POOLER",
      publicMessage:
        "Supabase connection pooler rejected the connection (credentials or pooler state). Try the direct connection string from the dashboard, reset the database password if needed, wait a few minutes after a password change, and ensure the project is not paused.",
      httpStatus: 503,
    };
  }

  /** Supavisor: pooler reached Postgres layer but backend DB is unavailable (wrong region host, outage, or project issue). */
  if (
    lower.includes("connection to database not available") ||
    (lower.includes("authentication query failed") && lower.includes("not available"))
  ) {
    return {
      code: "DB_POOLER",
      publicMessage:
        "Supabase pooler could not reach your project's Postgres during the handshake. Copy the exact pooler URI from Project Settings → Database (host/region must match your project). Try the other pool mode (session 5432 vs transaction 6543), confirm the database password, and check status.supabase.com if it continues.",
      httpStatus: 503,
    };
  }

  if (
    pgCode === "28P01" ||
    lower.includes("password authentication failed") ||
    (lower.includes("authentication failed") && lower.includes("password"))
  ) {
    return {
      code: "DB_AUTH",
      publicMessage:
        "PostgreSQL authentication failed. Verify the password in your connection string matches Project Settings → Database, and URL-encode special characters in the password.",
      httpStatus: 503,
    };
  }

  if (
    lower.includes("timeout") ||
    lower.includes("timed out") ||
    pgCode === "ETIMEDOUT" ||
    lower.includes("connection terminated due to connection timeout")
  ) {
    return {
      code: "DB_TIMEOUT",
      publicMessage:
        "Connection to PostgreSQL timed out. Check network/VPN/firewall, confirm the host and port (pooler vs direct), and try again.",
      httpStatus: 503,
    };
  }

  if (
    pgCode === "ECONNREFUSED" ||
    lower.includes("econnrefused") ||
    lower.includes("connection refused") ||
    (lower.includes("getaddrinfo") && lower.includes("enotfound"))
  ) {
    return {
      code: "DB_NETWORK",
      publicMessage:
        "Could not reach the database host. Check the hostname, DNS, and that outbound connections to the DB port are allowed.",
      httpStatus: 503,
    };
  }

  if (
    lower.includes("certificate") ||
    lower.includes("ssl") ||
    lower.includes("tls") ||
    lower.includes("self signed certificate") ||
    lower.includes("unable to verify the first certificate")
  ) {
    return {
      code: "DB_SSL",
      publicMessage:
        "SSL/TLS negotiation with PostgreSQL failed. Ensure the connection string uses sslmode=require for Supabase and that the client allows TLS to the pooler/direct host.",
      httpStatus: 503,
    };
  }

  if (pgCode === "42P01" || (lower.includes("relation") && lower.includes("does not exist"))) {
    return {
      code: "DB_SCHEMA",
      publicMessage:
        "A required table is missing in the database. Ensure migrations/schema for guideline monitoring have been applied.",
      httpStatus: 500,
    };
  }

  if (lower.includes("column") && lower.includes("does not exist")) {
    return {
      code: "DB_SCHEMA",
      publicMessage:
        "Database schema mismatch (column missing). Ensure the backend schema matches the deployed database.",
      httpStatus: 500,
    };
  }

  return {
    code: "DB_UNKNOWN",
    publicMessage: `Database error: ${msg}`,
    httpStatus: 500,
  };
}

/** Response for guideline-monitoring POST/PATCH /sources only. */
export function guidelineMonitoringSourcesErrorResponse(err: unknown): {
  status: number;
  body: { error: string; code: GuidelineDbErrorCode };
} {
  if (!env.supabaseDbUrl?.trim()) {
    return {
      status: 503,
      body: {
        error:
          "Database not configured. Set SUPABASE_DB_URL, SUPABASE_DATABASE_URL, or DATABASE_URL in backend/.env (see backend README).",
        code: "DB_NOT_CONFIGURED",
      },
    };
  }
  const c = classifyGuidelineDbError(err);
  return { status: c.httpStatus, body: { error: c.publicMessage, code: c.code } };
}
