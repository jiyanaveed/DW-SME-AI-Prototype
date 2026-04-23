import fs from "fs";
import path from "path";

import "../config/env";
import { dbPool } from "./client";

function resolveSchemaPath(): string {
  const nextToCompiled = path.join(__dirname, "schema.sql");
  if (fs.existsSync(nextToCompiled)) {
    return nextToCompiled;
  }
  const srcRelative = path.join(process.cwd(), "src", "db", "schema.sql");
  if (fs.existsSync(srcRelative)) {
    return srcRelative;
  }
  throw new Error(
    "schema.sql not found. Expected next to this script or at backend/src/db/schema.sql (run from backend root)."
  );
}

async function main(): Promise<void> {
  const schemaPath = resolveSchemaPath();
  let sql: string;
  try {
    sql = fs.readFileSync(schemaPath, "utf8");
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error(`[db:init] ERROR: could not read schema file: ${msg}`);
    process.exit(1);
    return;
  }

  let client;
  try {
    client = await dbPool.connect();
    await client.query(sql);
    console.log(`[db:init] SUCCESS: applied schema from ${schemaPath}`);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error(`[db:init] ERROR: failed to execute schema.sql — ${msg}`);
    process.exit(1);
  } finally {
    if (client) client.release();
    await dbPool.end();
  }
}

void main().catch((e) => {
  const msg = e instanceof Error ? e.message : String(e);
  console.error(`[db:init] ERROR: ${msg}`);
  process.exit(1);
});
