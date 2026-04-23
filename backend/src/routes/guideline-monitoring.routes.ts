import { Router } from "express";

import { guidelineMonitoringSourcesErrorResponse } from "../db/pg-error-map";
import {
  createMonitoredSource,
  listGuidelineUpdates,
  listMonitoredSources,
  patchGuidelineUpdate,
  softDeleteMonitoredSource,
  updateMonitoredSource,
} from "../services/guideline-monitoring.service";

export const guidelineMonitoringRouter = Router();

guidelineMonitoringRouter.get("/sources", async (_req, res) => {
  try {
    const rows = await listMonitoredSources();
    res.json({ sources: rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e instanceof Error ? e.message : "Failed to list sources" });
  }
});

guidelineMonitoringRouter.post("/sources", async (req, res) => {
  try {
    const b = req.body as Record<string, unknown>;
    const specialty_tags = Array.isArray(b.specialty_tags)
      ? (b.specialty_tags as unknown[]).map(String)
      : typeof b.specialty_tags === "string"
        ? b.specialty_tags
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
    const row = await createMonitoredSource({
      source_name: String(b.source_name ?? "").trim() || "Untitled source",
      organization: String(b.organization ?? "").trim(),
      source_url: String(b.source_url ?? "").trim() || "https://",
      specialty_tags,
      refresh_schedule: String(b.refresh_schedule ?? "Daily 4:00 AM").trim(),
      timezone: String(b.timezone ?? "UTC").trim(),
      auto_ingest_on_change: Boolean(b.auto_ingest_on_change),
      active: b.active === undefined ? true : Boolean(b.active),
    });
    res.status(201).json({ source: row });
  } catch (e) {
    console.error("[guideline-monitoring] POST /sources", e);
    const { status, body } = guidelineMonitoringSourcesErrorResponse(e);
    res.status(status).json(body);
  }
});

guidelineMonitoringRouter.patch("/sources/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const b = req.body as Record<string, unknown>;
    const patch: Parameters<typeof updateMonitoredSource>[1] = {};
    if (b.source_name !== undefined) patch.source_name = String(b.source_name);
    if (b.organization !== undefined) patch.organization = String(b.organization);
    if (b.source_url !== undefined) patch.source_url = String(b.source_url);
    if (b.specialty_tags !== undefined) {
      patch.specialty_tags = Array.isArray(b.specialty_tags)
        ? (b.specialty_tags as unknown[]).map(String)
        : String(b.specialty_tags)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
    }
    if (b.refresh_schedule !== undefined) patch.refresh_schedule = String(b.refresh_schedule);
    if (b.timezone !== undefined) patch.timezone = String(b.timezone);
    if (b.auto_ingest_on_change !== undefined) patch.auto_ingest_on_change = Boolean(b.auto_ingest_on_change);
    if (b.active !== undefined) patch.active = Boolean(b.active);
    if (b.last_checked_at !== undefined)
      patch.last_checked_at = b.last_checked_at === null ? null : String(b.last_checked_at);
    if (b.next_refresh_at !== undefined)
      patch.next_refresh_at = b.next_refresh_at === null ? null : String(b.next_refresh_at);

    const row = await updateMonitoredSource(id, patch);
    if (!row) {
      res.status(404).json({ error: "Source not found" });
      return;
    }
    res.json({ source: row });
  } catch (e) {
    console.error("[guideline-monitoring] PATCH /sources/:id", e);
    const { status, body } = guidelineMonitoringSourcesErrorResponse(e);
    res.status(status).json(body);
  }
});

guidelineMonitoringRouter.delete("/sources/:id", async (req, res) => {
  try {
    const ok = await softDeleteMonitoredSource(req.params.id);
    if (!ok) {
      res.status(404).json({ error: "Source not found or already removed" });
      return;
    }
    res.json({ ok: true, message: "Source removed from active monitoring. Update history is preserved." });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e instanceof Error ? e.message : "Failed to delete source" });
  }
});

guidelineMonitoringRouter.get("/updates", async (_req, res) => {
  try {
    const rows = await listGuidelineUpdates();
    res.json({ updates: rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e instanceof Error ? e.message : "Failed to list updates" });
  }
});

guidelineMonitoringRouter.patch("/updates/:id", async (req, res) => {
  try {
    const row = await patchGuidelineUpdate(req.params.id, req.body as Record<string, unknown>);
    if (!row) {
      res.status(404).json({ error: "Update record not found" });
      return;
    }
    res.json({ update: row });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e instanceof Error ? e.message : "Failed to patch update" });
  }
});
