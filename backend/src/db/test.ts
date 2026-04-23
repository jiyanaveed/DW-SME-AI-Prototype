import { env } from "../config/env";
import { dbPool } from "./client";

async function main(): Promise<void> {
  if (!env.supabaseDbUrl) {
    console.error("Error: SUPABASE_DB_URL is not set. Add it to backend/.env");
    process.exit(1);
  }

  try {
    const { rows } = await dbPool.query<{ now: Date }>("SELECT NOW() AS now");
    const ts = rows[0]?.now;
    console.log("Success — database time:", ts?.toISOString?.() ?? ts);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Database connection failed:", message);
    if (/ENOTFOUND|ENODATA/i.test(message)) {
      console.error(
        "Hint: Host db.<project>.supabase.co is often IPv6-only. If your network has no IPv6 route, use the Session or Transaction pooler URI from Supabase (host like *.pooler.supabase.com, IPv4)."
      );
    }
    if (/Connection terminated unexpectedly/i.test(message)) {
      console.error(
        "Hint: Pooler closed the socket early (TLS/auth/backend). Try: (1) Password reset + paste URI from Supabase Database settings. (2) If password has @ # % etc., URL-encode it. (3) Use Transaction pooler port 6543 with ?pgbouncer=true (auto-added by backend for 6543). (4) Confirm project is not paused."
      );
    }
    process.exit(1);
  } finally {
    await dbPool.end();
  }
}

void main();
