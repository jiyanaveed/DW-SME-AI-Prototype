"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  BookMarked,
  CalendarClock,
  ClipboardCheck,
  ExternalLink,
  Eye,
  Layers,
  ListChecks,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
} from "lucide-react";

import { GuidelineImpactDrawer } from "@/components/guideline-monitoring/guideline-impact-drawer";
import { GuidelineMonitoringFilters } from "@/components/guideline-monitoring/guideline-monitoring-filters";
import {
  MonitoredSourceModal,
  type MonitoredSourceFormValues,
} from "@/components/guideline-monitoring/monitored-source-modal";
import { DashboardMetricCard } from "@/components/dashboard/dashboard-metric-card";
import { ModuleStack } from "@/components/layout/module-stack";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import type { GuidelineUpdateRecord, MonitoredGuidelineSource } from "@/data/mocks/guidelines";
import { guidelineUpdateRecordInDateRange, severityLabel, totalImpactedContentCount } from "@/data/mocks/guidelines";
import {
  deleteMonitoredSource,
  fetchGuidelineUpdates,
  fetchMonitoredSources,
  patchGuidelineUpdateApi,
  patchMonitoredSource,
  postMonitoredSource,
} from "@/lib/guideline-monitoring-api";
import { formatDateTime } from "@/lib/format";
import { isDualKnowledgeWindowActive } from "@/lib/guideline-dual-knowledge";
import {
  mockActionBannerClass,
  moduleCardClass,
  moduleCardHeaderBorderClass,
  moduleTableHeaderRowClass,
} from "@/lib/module-ui";
import { cn } from "@/lib/utils";

function matchesSpecialty(r: GuidelineUpdateRecord, key: string): boolean {
  if (key === "all") return true;
  const blob = [...r.specialty_tags, ...r.impacted_topics, r.title].join(" ").toLowerCase();
  switch (key) {
    case "cardio":
      return /cardio|heart|ascvd|lipid|hf|vascular|prevention/.test(blob);
    case "htn":
      return /hypertension|\bbp\b|blood pressure|htn/.test(blob);
    case "diabetes":
      return /diabetes|t2dm|glycemic|hba1c|glucose|frailty/.test(blob);
    case "global":
      return /who|global|hearts/.test(blob);
    default:
      return true;
  }
}

function matchesDualFilter(r: GuidelineUpdateRecord, dual: string): boolean {
  if (dual === "all") return true;
  const active = isDualKnowledgeWindowActive(r.effective_date, r.show_dual_knowledge_until);
  if (dual === "active") return active;
  if (dual === "ended") return !active;
  return true;
}

function workflowStatusBadge(status: GuidelineUpdateRecord["status"]) {
  switch (status) {
    case "new":
      return <Badge variant="destructive">New</Badge>;
    case "under_review":
      return <Badge variant="warning">Under review</Badge>;
    case "acknowledged":
      return <Badge variant="secondary">Acknowledged</Badge>;
    case "sent_content_review":
      return <Badge variant="warning">Content review</Badge>;
    case "ready_ingestion":
      return <Badge className="border-deck-cyan/40 bg-deck-cyan/10 text-deck-cyan">Ready ingestion</Badge>;
    case "ingested":
      return <Badge variant="success">Ingested</Badge>;
    case "archived":
      return <Badge variant="outline">Archived</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
}

function severityBadge(s: GuidelineUpdateRecord["severity"]) {
  switch (s) {
    case "critical":
    case "high":
      return <Badge variant="destructive">{severityLabel(s)}</Badge>;
    case "medium":
      return <Badge variant="warning">{severityLabel(s)}</Badge>;
    default:
      return <Badge variant="secondary">{severityLabel(s)}</Badge>;
  }
}

function formValuesToApiPayload(f: MonitoredSourceFormValues) {
  return {
    source_name: f.source_name.trim(),
    organization: f.organization.trim(),
    source_url: f.source_url.trim(),
    specialty_tags: f.specialty_tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    refresh_schedule: f.refresh_schedule.trim() || "Daily 4:00 AM",
    timezone: f.timezone.trim() || "UTC",
    auto_ingest_on_change: f.auto_ingest_on_change,
    active: f.active,
  };
}

export function GuidelineMonitoringView() {
  const [records, setRecords] = useState<GuidelineUpdateRecord[]>([]);
  const [sources, setSources] = useState<MonitoredGuidelineSource[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [source, setSource] = useState("all");
  const [specialty, setSpecialty] = useState("all");
  const [severity, setSeverity] = useState("all");
  const [workflowStatus, setWorkflowStatus] = useState("all");
  const [changeTypeFilter, setChangeTypeFilter] = useState("all");
  const [dateRange, setDateRange] = useState<string>("all");
  const [dualWindow, setDualWindow] = useState("all");
  const [selected, setSelected] = useState<GuidelineUpdateRecord | null>(null);
  const [sessionNote, setSessionNote] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [editTarget, setEditTarget] = useState<MonitoredGuidelineSource | null>(null);

  const loadData = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const [s, u] = await Promise.all([fetchMonitoredSources(), fetchGuidelineUpdates()]);
      setSources(s);
      setRecords(u);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load guideline monitoring data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const sourceOptions = useMemo(() => {
    const opts = [{ value: "all", label: "All monitored sources" }];
    for (const s of sources) {
      opts.push({ value: s.id, label: s.source_name });
    }
    return opts;
  }, [sources]);

  const filtered = useMemo(() => {
    const dr = dateRange as "7d" | "30d" | "90d" | "ytd" | "all";
    return records.filter((r) => {
      if (source !== "all" && r.monitoring_source_id !== source) return false;
      if (!matchesSpecialty(r, specialty)) return false;
      if (severity !== "all" && r.severity !== severity) return false;
      if (workflowStatus !== "all" && r.status !== workflowStatus) return false;
      if (changeTypeFilter !== "all" && r.change_type !== changeTypeFilter) return false;
      if (!guidelineUpdateRecordInDateRange(r, dr)) return false;
      if (!matchesDualFilter(r, dualWindow)) return false;
      return true;
    });
  }, [records, source, specialty, severity, workflowStatus, changeTypeFilter, dateRange, dualWindow]);

  const overview = useMemo(() => {
    const now = new Date();
    const pending = records.filter((r) =>
      ["new", "under_review", "sent_content_review"].includes(r.status)
    ).length;
    const highSev = records.filter((r) => r.severity === "high" || r.severity === "critical").length;
    const dualOpen = records.filter((r) =>
      isDualKnowledgeWindowActive(r.effective_date, r.show_dual_knowledge_until, now)
    ).length;
    const detectedRecent = records.filter((r) => guidelineUpdateRecordInDateRange(r, "30d")).length;
    return {
      monitored: sources.length,
      pending,
      highSev,
      dualOpen,
      detectedRecent,
    };
  }, [records, sources.length]);

  const openAdd = () => {
    setModalMode("add");
    setEditTarget(null);
    setModalOpen(true);
  };

  const openEdit = (s: MonitoredGuidelineSource) => {
    setModalMode("edit");
    setEditTarget(s);
    setModalOpen(true);
  };

  const submitModal = async (f: MonitoredSourceFormValues) => {
    const payload = formValuesToApiPayload(f);
    if (modalMode === "add") {
      await postMonitoredSource(payload);
      setSessionNote("Monitored source added.");
    } else if (editTarget) {
      await patchMonitoredSource(editTarget.id, payload);
      setSessionNote("Monitored source updated.");
    }
    await loadData();
  };

  const toggleSourceActive = async (s: MonitoredGuidelineSource, active: boolean) => {
    await patchMonitoredSource(s.id, { active });
    setSessionNote(active ? "Monitoring resumed." : "Monitoring paused.");
    await loadData();
  };

  const toggleSourceAutoIngest = async (s: MonitoredGuidelineSource, value: boolean) => {
    await patchMonitoredSource(s.id, { auto_ingest_on_change: value });
    setSessionNote(`Auto-ingest ${value ? "enabled" : "disabled"} — saved.`);
    await loadData();
  };

  const confirmDelete = async (s: MonitoredGuidelineSource) => {
    const ok = window.confirm(
      `Remove “${s.source_name}” from active monitoring?\n\nUpdate records stay in the database for audit history.`
    );
    if (!ok) return;
    await deleteMonitoredSource(s.id);
    setSessionNote("Source removed from active monitoring (history preserved).");
    if (source === s.id) setSource("all");
    await loadData();
  };

  const patchUpdate = async (id: string, patch: Partial<GuidelineUpdateRecord>) => {
    const updated = await patchGuidelineUpdateApi(id, patch);
    setRecords((prev) => prev.map((r) => (r.id === id ? updated : r)));
    setSelected((cur) => (cur?.id === id ? updated : cur));
    setSessionNote("Update record saved.");
  };

  return (
    <ModuleStack>
      {loadError ? (
        <div
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-foreground"
          role="alert"
        >
          <p className="font-medium">Could not load guideline monitoring</p>
          <p className="mt-1 text-xs text-muted-foreground">{loadError}</p>
          <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => void loadData()}>
            Retry
          </Button>
        </div>
      ) : null}

      <div
        className="flex gap-3 rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm leading-relaxed text-foreground"
        role="status"
      >
        <Shield className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <div>
          <p className="font-medium">Clinical guideline monitoring</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Monitored sources and update rows are loaded from the <strong>API</strong> (
            <code className="rounded bg-muted px-1 text-[10px]">/guideline-monitoring</code>). NICE, ESC, and WHO are
            seeded in the database on first startup — not hardcoded in the UI. Live crawling is not enabled in this
            build.
          </p>
        </div>
      </div>

      <section aria-labelledby="gm-overview-heading">
        <h2 id="gm-overview-heading" className="sr-only">
          Guideline monitoring overview
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <DashboardMetricCard
            label="Monitored sources"
            value={loading ? "…" : String(overview.monitored)}
            hint="Trusted org URLs (not bulk upload)"
            delta="Admin-managed"
            icon={BookMarked}
          />
          <DashboardMetricCard
            label="Updates (30d detected)"
            value={loading ? "…" : String(overview.detectedRecent)}
            hint="Records with detection in window"
            delta="From database"
            icon={RefreshCw}
          />
          <DashboardMetricCard
            label="Pending review"
            value={loading ? "…" : String(overview.pending)}
            hint="New, under review, or content review"
            delta="Workflow queue"
            icon={ClipboardCheck}
          />
          <DashboardMetricCard
            label="High / critical severity"
            value={loading ? "…" : String(overview.highSev)}
            hint="Requires curriculum attention"
            delta="Across all records"
            icon={Bell}
          />
          <DashboardMetricCard
            label="Dual-guidance window open"
            value={loading ? "…" : String(overview.dualOpen)}
            hint="Within 1 year of effective date"
            delta="Learner + AI dual display"
            icon={Layers}
          />
        </div>
      </section>

      <Card className={cn(moduleCardClass, "overflow-hidden")}>
        <CardHeader
          className={cn(
            moduleCardHeaderBorderClass,
            "flex flex-col gap-3 pb-3 sm:flex-row sm:items-start sm:justify-between"
          )}
        >
          <div className="flex min-w-0 items-start gap-2">
            <Eye className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <div>
              <CardTitle className="text-lg font-semibold tracking-tight">Monitored sources</CardTitle>
              <CardDescription className="text-sm leading-relaxed">
                Configured watch targets — separate from generic document ingestion. Daily refresh window is shown per
                source (conceptual 4:00–5:00 AM).
              </CardDescription>
            </div>
          </div>
          <Button type="button" size="sm" className="shrink-0 gap-1.5" onClick={openAdd}>
            <Plus className="size-4" aria-hidden />
            Add monitored source
          </Button>
        </CardHeader>
        <CardContent className="space-y-4 px-4 pb-5 sm:px-6">
          {loading && sources.length === 0 ? (
            <p className="text-sm text-muted-foreground">Loading sources…</p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-3">
              {sources.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-col rounded-xl border border-border/80 bg-background/60 p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted-foreground">{s.organization}</p>
                      <p className="font-semibold leading-snug text-foreground">{s.source_name}</p>
                    </div>
                    <Badge variant={s.monitoring_status === "active" ? "success" : "secondary"}>
                      {s.monitoring_status === "active" ? "Active" : "Paused"}
                    </Badge>
                  </div>
                  <a
                    href={s.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 break-all text-xs text-primary hover:underline"
                  >
                    {s.source_url}
                    <ExternalLink className="size-3 shrink-0 opacity-70" aria-hidden />
                  </a>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {s.specialty_tags.map((t) => (
                      <Badge key={t} variant="outline" className="text-[10px] font-normal">
                        {t}
                      </Badge>
                    ))}
                  </div>
                  <dl className="mt-4 space-y-2 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
                    <div className="flex justify-between gap-2">
                      <dt className="flex items-center gap-1">
                        <CalendarClock className="size-3.5" aria-hidden />
                        Schedule
                      </dt>
                      <dd className="text-right font-medium text-foreground">{s.refresh_schedule_label}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>Last checked</dt>
                      <dd className="tabular-nums text-foreground">{formatDateTime(s.last_checked_at)}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>Next refresh</dt>
                      <dd className="tabular-nums text-foreground">{formatDateTime(s.next_scheduled_refresh_at)}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/60 pt-3">
                    <div>
                      <p className="text-xs font-medium text-foreground">Auto-ingest on change</p>
                      <p className="text-[10px] text-muted-foreground">Optional handoff after SME review</p>
                    </div>
                    <Switch
                      checked={s.auto_ingest_on_change}
                      onCheckedChange={(v) => void toggleSourceAutoIngest(s, v)}
                      aria-label={`Auto-ingest for ${s.source_name}`}
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-border/60 pt-3">
                    <Button type="button" variant="outline" size="sm" className="h-8 gap-1" onClick={() => openEdit(s)}>
                      <Pencil className="size-3.5" aria-hidden />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="h-8"
                      onClick={() => void toggleSourceActive(s, s.monitoring_status !== "active")}
                    >
                      {s.monitoring_status === "active" ? "Pause" : "Resume"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 text-destructive hover:text-destructive"
                      onClick={() => void confirmDelete(s)}
                    >
                      <Trash2 className="mr-1 size-3.5" aria-hidden />
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <GuidelineMonitoringFilters
        sourceOptions={sourceOptions}
        source={source}
        specialty={specialty}
        severity={severity}
        workflowStatus={workflowStatus}
        changeType={changeTypeFilter}
        dateRange={dateRange}
        dualWindow={dualWindow}
        onSourceChange={setSource}
        onSpecialtyChange={setSpecialty}
        onSeverityChange={setSeverity}
        onWorkflowStatusChange={setWorkflowStatus}
        onChangeTypeChange={setChangeTypeFilter}
        onDateRangeChange={setDateRange}
        onDualWindowChange={setDualWindow}
      />

      {sessionNote ? <p className={mockActionBannerClass}>{sessionNote}</p> : null}

      <Card className={cn(moduleCardClass, "overflow-hidden")}>
        <CardHeader
          className={cn(
            moduleCardHeaderBorderClass,
            "flex flex-col gap-2 pb-4 sm:flex-row sm:items-start sm:justify-between"
          )}
        >
          <div className="flex min-w-0 items-start gap-2">
            <ListChecks className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0">
              <CardTitle className="text-lg font-semibold tracking-tight">Guideline update records</CardTitle>
              <CardDescription className="text-sm leading-relaxed">
                Detected changes from monitored sources (database-backed seed until live diff jobs exist).
              </CardDescription>
            </div>
          </div>
          <p className="shrink-0 text-xs text-muted-foreground">
            Showing <span className="font-medium tabular-nums text-foreground">{filtered.length}</span> of{" "}
            <span className="tabular-nums">{records.length}</span>
          </p>
        </CardHeader>
        <CardContent className="px-0 pb-0 pt-2">
          <div className="overflow-x-auto px-4 sm:px-6">
            <table className="w-full min-w-[1100px] border-collapse text-sm">
              <thead>
                <tr className={moduleTableHeaderRowClass}>
                  <th className="px-2 py-2 text-left font-medium">Source / title</th>
                  <th className="whitespace-nowrap px-2 py-2 text-left font-medium">Specialty</th>
                  <th className="whitespace-nowrap px-2 py-2 text-left font-medium">Effective</th>
                  <th className="whitespace-nowrap px-2 py-2 text-left font-medium">Detected</th>
                  <th className="whitespace-nowrap px-2 py-2 text-left font-medium">Severity</th>
                  <th className="whitespace-nowrap px-2 py-2 text-left font-medium">Status</th>
                  <th className="px-2 py-2 text-left font-medium">Recent</th>
                  <th className="whitespace-nowrap px-2 py-2 text-left font-medium">Dual until</th>
                  <th className="whitespace-nowrap px-2 py-2 text-left font-medium">Impact #</th>
                  <th className="w-[88px] px-2 py-2 text-right font-medium"> </th>
                </tr>
              </thead>
              <tbody>
                {loading && records.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-2 py-12 text-center text-muted-foreground">
                      Loading update records…
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-2 py-12 text-center text-muted-foreground">
                      No rows match filters. Clear filters or widen the detection date window.
                    </td>
                  </tr>
                ) : (
                  filtered.map((row) => {
                    const dualActive = isDualKnowledgeWindowActive(row.effective_date, row.show_dual_knowledge_until);
                    return (
                      <tr
                        key={row.id}
                        className={cn(
                          "cursor-pointer border-b border-border/60 transition-colors hover:bg-muted/30",
                          selected?.id === row.id && "bg-muted/40"
                        )}
                        onClick={() => setSelected(row)}
                      >
                        <td className="align-top px-2 py-3">
                          <p className="text-[11px] font-medium text-muted-foreground">{row.organization}</p>
                          <p className="font-medium leading-snug text-foreground">{row.title}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{row.id}</p>
                        </td>
                        <td className="max-w-[140px] align-top px-2 py-3 text-xs text-muted-foreground">
                          {row.specialty_tags.slice(0, 2).join(" · ")}
                          {row.specialty_tags.length > 2 ? "…" : ""}
                        </td>
                        <td className="whitespace-nowrap align-top px-2 py-3 text-xs tabular-nums text-muted-foreground">
                          {row.effective_date}
                        </td>
                        <td className="whitespace-nowrap align-top px-2 py-3 text-xs tabular-nums text-muted-foreground">
                          {row.detected_at.slice(0, 10)}
                        </td>
                        <td className="align-top px-2 py-3">{severityBadge(row.severity)}</td>
                        <td className="align-top px-2 py-3">{workflowStatusBadge(row.status)}</td>
                        <td className="align-top px-2 py-3">
                          {dualActive ? (
                            <Badge className="border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-50">
                              Recent update
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap align-top px-2 py-3 text-xs tabular-nums text-muted-foreground">
                          {row.show_dual_knowledge_until}
                        </td>
                        <td className="align-top px-2 py-3 tabular-nums text-xs text-muted-foreground">
                          {totalImpactedContentCount(row)}
                        </td>
                        <td className="align-top px-2 py-3 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelected(row);
                            }}
                          >
                            Detail
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card className={cn(moduleCardClass, "border-border/80")}>
        <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-3")}>
          <CardTitle className="text-base font-semibold tracking-tight">Production wiring (when ready)</CardTitle>
          <CardDescription className="text-sm leading-relaxed">
            Replace seeded rows with automated diff jobs; keep the same REST shapes for sources and updates.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-5 text-xs leading-relaxed text-muted-foreground sm:px-6">
          <ul className="list-inside list-disc space-y-1">
            <li>
              <span className="font-medium text-foreground/90">Endpoints:</span>{" "}
              <code className="text-[10px]">GET/PATCH /guideline-monitoring/updates</code>,{" "}
              <code className="text-[10px]">CRUD /guideline-monitoring/sources</code>
            </li>
            <li>
              <span className="font-medium text-foreground/90">Not implemented:</span> live HTTP monitoring or cron
              execution in this repo.
            </li>
          </ul>
        </CardContent>
      </Card>

      <MonitoredSourceModal
        open={modalOpen}
        mode={modalMode}
        initial={editTarget}
        onClose={() => setModalOpen(false)}
        onSubmit={submitModal}
      />

      <GuidelineImpactDrawer
        record={selected}
        onClose={() => setSelected(null)}
        onUpdateRecord={patchUpdate}
      />
    </ModuleStack>
  );
}
