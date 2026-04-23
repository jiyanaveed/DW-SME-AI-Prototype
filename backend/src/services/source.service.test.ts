/**
 * Local smoke tests — run: npx ts-node src/services/source.service.test.ts
 * (from backend root, with SUPABASE_DB_URL in .env)
 */
import { dbPool } from "../db/client";
import {
  listSources,
  toggleSourceActive,
  updateSourceAuthority,
  updateSourcePriority,
} from "./source.service";

async function run(): Promise<void> {
  console.log("[source.service.test] listSources …");
  const all = await listSources();
  console.log("[source.service.test] count:", all.length);
  if (all.length > 0) {
    console.log("[source.service.test] first row id:", all[0]!.id, "status:", all[0]!.status);
  }

  if (all.length === 0) {
    console.log("[source.service.test] skip mutations (no rows)");
    return;
  }

  const id = all[0]!.id;
  const originalAuthority = all[0]!.authority_level;
  const originalPriority = all[0]!.priority;
  const originalStatus = all[0]!.status;

  console.log("[source.service.test] updateSourceAuthority …");
  const authRow = await updateSourceAuthority(id, originalAuthority);
  console.log("[source.service.test] authority unchanged row:", authRow?.authority_level);

  console.log("[source.service.test] updateSourcePriority …");
  const priRow = await updateSourcePriority(id, originalPriority);
  console.log("[source.service.test] priority:", priRow?.priority);

  console.log("[source.service.test] toggleSourceActive …");
  const t1 = await toggleSourceActive(id);
  console.log("[source.service.test] after toggle:", t1?.status);
  const t2 = await toggleSourceActive(id);
  console.log("[source.service.test] after second toggle:", t2?.status);

  if (t2?.status !== originalStatus) {
    console.error("[source.service.test] WARNING: status did not round-trip");
  }
}

void (async () => {
  try {
    await run();
  } catch (e) {
    console.error("[source.service.test] ERROR:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  } finally {
    await dbPool.end();
  }
})();
