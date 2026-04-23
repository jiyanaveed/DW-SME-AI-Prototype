import { env } from "../config/env";
import { dbPool } from "./client";
import { classifyGuidelineDbError } from "./pg-error-map";

/** One-time connectivity probe at startup. Does not throw — logs classification + optional raw detail in dev. */
export async function verifyPostgresAtStartup(): Promise<void> {
  if (!env.supabaseDbUrl?.trim()) {
    console.error(
      "[startup][db] Postgres URL missing — set SUPABASE_DB_URL, SUPABASE_DATABASE_URL, or DATABASE_URL in backend/.env"
    );
    return;
  }

  let client;
  try {
    client = await dbPool.connect();
    await client.query("SELECT 1 AS ok");
    console.info("[startup][db] connectivity OK (SELECT 1)");
  } catch (e) {
    const c = classifyGuidelineDbError(e);
    const detail = e instanceof Error ? e.message : String(e);
    console.error(`[startup][db] connectivity FAILED [${c.code}] ${c.publicMessage}`);
    if (env.nodeEnv !== "production") {
      console.error("[startup][db] raw detail (dev only):", detail);
    }
  } finally {
    if (client) client.release();
  }
}
