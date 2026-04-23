/**
 * Sources API (Phase 3.1)
 *
 * Manual checks (server on PORT from .env, default 3001):
 *
 *   curl -s http://localhost:3001/sources | jq .
 *
 *   curl -s -X PATCH http://localhost:3001/sources/<UUID> \
 *     -H "Content-Type: application/json" \
 *     -d '{"authority_level":"High","priority":2}' | jq .
 *
 *   curl -s -X PATCH http://localhost:3001/sources/<UUID> \
 *     -H "Content-Type: application/json" \
 *     -d '{"status":"inactive"}' | jq .
 */
import { Router } from "express";

import {
  listSources,
  toggleSourceActive,
  updateSourceAuthority,
  updateSourcePriority,
} from "../services/source.service";
import { AUTHORITY_LEVELS_DESC } from "../types/governance";
import type { SourceRecord } from "../types/source";

export const sourcesRouter = Router();

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type PatchFields = {
  authority_level?: string;
  priority?: number;
  status?: "active" | "inactive";
};

function parsePatchBody(body: unknown): { ok: true; fields: PatchFields } | { ok: false; message: string } {
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, message: "Request body must be a JSON object" };
  }
  const b = body as Record<string, unknown>;
  const hasAny =
    b.authority_level !== undefined ||
    b.priority !== undefined ||
    b.status !== undefined;
  if (!hasAny) {
    return {
      ok: false,
      message: "Provide at least one of: authority_level, priority, status",
    };
  }

  const fields: PatchFields = {};

  if (b.authority_level !== undefined) {
    if (typeof b.authority_level !== "string") {
      return { ok: false, message: "authority_level must be a string" };
    }
    if (!(AUTHORITY_LEVELS_DESC as readonly string[]).includes(b.authority_level)) {
      return {
        ok: false,
        message: `authority_level must be one of: ${AUTHORITY_LEVELS_DESC.join(", ")}`,
      };
    }
    fields.authority_level = b.authority_level;
  }

  if (b.priority !== undefined) {
    if (typeof b.priority !== "number" || !Number.isInteger(b.priority)) {
      return { ok: false, message: "priority must be an integer" };
    }
    fields.priority = b.priority;
  }

  if (b.status !== undefined) {
    if (b.status !== "active" && b.status !== "inactive") {
      return { ok: false, message: 'status must be "active" or "inactive"' };
    }
    fields.status = b.status;
  }

  return { ok: true, fields };
}

sourcesRouter.get("/", async (_req, res, next) => {
  try {
    const sources = await listSources();
    res.status(200).json(sources);
  } catch (e) {
    next(e);
  }
});

sourcesRouter.patch("/:id", async (req, res, next) => {
  try {
    const id = req.params.id;
    if (!id || !UUID_RE.test(id)) {
      res.status(400).json({ error: "Invalid source id (UUID required)" });
      return;
    }

    const parsed = parsePatchBody(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.message });
      return;
    }
    const { fields } = parsed;

    const all = await listSources();
    const existing = all.find((s) => s.id === id);
    if (!existing) {
      res.status(404).json({ error: "Source not found" });
      return;
    }

    let row: SourceRecord = existing;

    if (fields.authority_level !== undefined) {
      const updated = await updateSourceAuthority(id, fields.authority_level);
      if (!updated) {
        res.status(404).json({ error: "Source not found" });
        return;
      }
      row = updated;
    }

    if (fields.priority !== undefined) {
      const updated = await updateSourcePriority(id, fields.priority);
      if (!updated) {
        res.status(404).json({ error: "Source not found" });
        return;
      }
      row = updated;
    }

    if (fields.status !== undefined && row.status !== fields.status) {
      const updated = await toggleSourceActive(id);
      if (!updated) {
        res.status(404).json({ error: "Source not found" });
        return;
      }
      row = updated;
    }

    res.status(200).json(row);
  } catch (e) {
    next(e);
  }
});
