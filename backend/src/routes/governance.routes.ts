/**
 * Governance API (Phase 3.2)
 *
 *   curl -s http://localhost:3001/governance | jq .
 *
 *   curl -s -X PATCH http://localhost:3001/governance \
 *     -H "Content-Type: application/json" \
 *     -d '{"authority_weights":[{"tier":"Fact","weight":100}],"retrieval_policy":{},"category_rules":{}}' | jq .
 */
import { Router } from "express";

import { getGovernanceConfig, upsertGovernanceConfig } from "../services/governance.service";
import type { GovernanceConfigUpsert } from "../types/governance";

export const governanceRouter = Router();

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function parsePatchBody(body: unknown): { ok: true; data: GovernanceConfigUpsert } | { ok: false; message: string } {
  if (!isPlainObject(body)) {
    return { ok: false, message: "Request body must be a JSON object" };
  }
  const b = body;
  const hasAny =
    b.authority_weights !== undefined ||
    b.retrieval_policy !== undefined ||
    b.category_rules !== undefined;
  if (!hasAny) {
    return {
      ok: false,
      message: "Provide at least one of: authority_weights, retrieval_policy, category_rules",
    };
  }

  const data: GovernanceConfigUpsert = {};

  if (b.authority_weights !== undefined) {
    if (!Array.isArray(b.authority_weights)) {
      return { ok: false, message: "authority_weights must be an array" };
    }
    data.authority_weights = b.authority_weights;
  }

  if (b.retrieval_policy !== undefined) {
    if (!isPlainObject(b.retrieval_policy)) {
      return { ok: false, message: "retrieval_policy must be an object" };
    }
    data.retrieval_policy = b.retrieval_policy;
  }

  if (b.category_rules !== undefined) {
    if (!isPlainObject(b.category_rules)) {
      return { ok: false, message: "category_rules must be an object" };
    }
    data.category_rules = b.category_rules;
  }

  return { ok: true, data };
}

governanceRouter.get("/", async (_req, res, next) => {
  try {
    const config = await getGovernanceConfig();
    res.status(200).json(config);
  } catch (e) {
    next(e);
  }
});

governanceRouter.patch("/", async (req, res, next) => {
  try {
    const parsed = parsePatchBody(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.message });
      return;
    }
    const saved = await upsertGovernanceConfig(parsed.data);
    res.status(200).json(saved);
  } catch (e) {
    next(e);
  }
});
