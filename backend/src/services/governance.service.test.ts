/**
 * Local smoke tests — run: npx ts-node src/services/governance.service.test.ts
 */
import { dbPool } from "../db/client";
import type { SourceRecord } from "../types/source";
import { authorityRank, AUTHORITY_LEVELS_DESC } from "../types/governance";
import {
  enforceAuthorityHierarchy,
  getEligibleSources,
  getGovernanceConfig,
  upsertGovernanceConfig,
} from "./governance.service";

function assert(cond: boolean, msg: string): void {
  if (!cond) {
    throw new Error(`ASSERT: ${msg}`);
  }
}

async function testDefaultAndUpsert(): Promise<void> {
  console.log("[governance.test] getGovernanceConfig (may be defaults or persisted) …");
  const before = await getGovernanceConfig();
  console.log("[governance.test] id:", before.id, "weights type:", Array.isArray(before.authority_weights));
  if (before.id === null) {
    assert(
      JSON.stringify(before.authority_weights) === "[]",
      "default authority_weights should be []"
    );
    assert(
      JSON.stringify(before.retrieval_policy) === "{}",
      "default retrieval_policy should be {}"
    );
  }

  console.log("[governance.test] upsertGovernanceConfig …");
  const upserted = await upsertGovernanceConfig({
    authority_weights: [{ tier: "Fact", weight: 100 }],
    retrieval_policy: { minTier: "Guideline", testMarker: "governance.service.test" },
    category_rules: { Fact: true },
  });
  assert(upserted.id !== null, "after upsert, id should be set");

  const after = await getGovernanceConfig();
  assert(after.id === upserted.id, "get after upsert should match row");
  const pol = after.retrieval_policy as { testMarker?: string };
  assert(pol?.testMarker === "governance.service.test", "retrieval_policy should persist marker");
}

async function testEligibleSources(): Promise<void> {
  const prefix = "gov_svc_test_";
  try {
    await dbPool.query(
      `INSERT INTO sources (name, category, authority_level, priority, status, version, ingestion_status)
       VALUES
         ($1, 'Fact', 'High', 1, 'inactive', '1.0', 'indexed'),
         ($2, 'Fact', 'Low', 2, 'active', '1.0', 'indexed'),
         ($3, 'Fact', 'High', 2, 'active', '1.0', 'indexed')`,
      [`${prefix}inactive`, `${prefix}low`, `${prefix}high`]
    );

    const allActive = await getEligibleSources();
    const names = allActive.map((s) => s.name);
    assert(names.includes(`${prefix}low`), "active low should appear in unfiltered eligible");
    assert(names.includes(`${prefix}high`), "active high should appear");
    assert(!names.includes(`${prefix}inactive`), "inactive must not appear");

    const highFloor = await getEligibleSources({ category: "Fact", minAuthorityLevel: "High" });
    assert(
      highFloor.some((s) => s.name === `${prefix}high`),
      "min High should include active High"
    );
    assert(
      !highFloor.some((s) => s.name === `${prefix}low`),
      "min High should exclude active Low"
    );

    console.log("[governance.test] eligible sources checks OK");
  } finally {
    await dbPool.query("DELETE FROM sources WHERE name LIKE $1", [`${prefix}%`]);
  }
}

function testAuthoritySort(): void {
  console.log("[governance.test] enforceAuthorityHierarchy …");
  const mixed: SourceRecord[] = [
    {
      id: "00000000-0000-4000-8000-000000000001",
      name: "z-low",
      category: "Fact",
      authority_level: "Low",
      priority: 1,
      status: "active",
      version: "1",
      tags: [],
      ingestion_status: "indexed",
      created_at: new Date(),
    },
    {
      id: "00000000-0000-4000-8000-000000000002",
      name: "a-highest",
      category: "Fact",
      authority_level: "Highest",
      priority: 2,
      status: "active",
      version: "1",
      tags: [],
      ingestion_status: "indexed",
      created_at: new Date(),
    },
    {
      id: "00000000-0000-4000-8000-000000000003",
      name: "m-medium",
      category: "Fact",
      authority_level: "Medium",
      priority: 1,
      status: "active",
      version: "1",
      tags: [],
      ingestion_status: "indexed",
      created_at: new Date(),
    },
  ];
  const sorted = enforceAuthorityHierarchy(mixed);
  assert(sorted[0]!.name === "a-highest", "first should be Highest");
  assert(sorted[1]!.name === "m-medium", "second should be Medium");
  assert(sorted[2]!.name === "z-low", "third should be Low");

  assert(authorityRank("Highest") > authorityRank("Low"), "rank Highest > Low");
  assert(
    AUTHORITY_LEVELS_DESC[0] === "Highest" && AUTHORITY_LEVELS_DESC[3] === "Low",
    "AUTHORITY_LEVELS_DESC order"
  );
}

void (async () => {
  try {
    testAuthoritySort();
    await testDefaultAndUpsert();
    await testEligibleSources();
    console.log("[governance.test] all checks passed");
  } catch (e) {
    console.error("[governance.test] ERROR:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  } finally {
    await dbPool.end();
  }
})();
