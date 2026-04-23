import { Pool } from "pg";

import { env } from "../config/env";

/**
 * Shared PostgreSQL pool (no ORM). Uses SUPABASE_DB_URL from .env (via config/env).
 * SSL enabled for remote hosts (e.g. Supabase) with relaxed cert check.
 */
export const dbPool = new Pool({
  connectionString: env.supabaseDbUrl || undefined,
  ssl: env.supabaseDbUrl ? { rejectUnauthorized: false } : undefined,
  max: env.pgPoolMax,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: env.pgConnectionTimeoutMs,
  /** Reduces idle disconnects through NATs / poolers that drop silent sockets. */
  keepAlive: true,
  keepAliveInitialDelayMillis: 10_000,
});
