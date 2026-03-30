import type { LucideIcon } from "lucide-react";
import { Activity, AlertCircle, CheckCircle2, Clock, Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { deriveIngestionQueueStats } from "@/lib/ingestion-queue-stats";
import type { IngestionJobDisplay } from "@/lib/ingestion-job-display";
import { formatDateTime } from "@/lib/format";
import { moduleCardClass, moduleCardHeaderBorderClass } from "@/lib/module-ui";
import { cn } from "@/lib/utils";

function jobStatusBadge(status: IngestionJobDisplay["status"]) {
  switch (status) {
    case "queued":
      return <Badge variant="secondary">Pending</Badge>;
    case "processing":
      return <Badge variant="warning">Processing</Badge>;
    case "complete":
      return <Badge variant="success">Completed</Badge>;
    case "failed":
      return <Badge variant="destructive">Failed</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

type StatTileProps = {
  label: string;
  value: number;
  barPct: number;
  icon: LucideIcon;
  barClass: string;
};

function StatTile({ label, value, barPct, icon: Icon, barClass }: StatTileProps) {
  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate text-xs font-medium text-muted-foreground">{label}</span>
        </div>
        <span className="tabular-nums text-lg font-semibold tracking-tight text-foreground">{value}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full transition-all", barClass)}
          style={{ width: `${Math.min(100, Math.max(4, barPct))}%` }}
        />
      </div>
    </div>
  );
}

type IngestionStatusPanelProps = {
  jobs: IngestionJobDisplay[];
  loading?: boolean;
  loadError?: string | null;
};

export function IngestionStatusPanel({
  jobs,
  loading = false,
  loadError = null,
}: IngestionStatusPanelProps) {
  const stats = deriveIngestionQueueStats(jobs);
  const total = stats.pending + stats.processing + stats.completed + stats.failed;
  const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

  const recent = [...jobs].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  const queueDescription = "Counts and list reflect GET /ingestion-jobs from the backend.";
  const listDescription = "Latest jobs returned by the ingestion service with backend status/error details.";

  return (
    <div className="flex flex-col gap-6">
      <Card className={cn(moduleCardClass, "overflow-hidden")}>
        <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-4")}>
          <CardTitle className="text-base font-semibold tracking-tight">Ingestion queue</CardTitle>
          <CardDescription className="text-sm leading-relaxed">{queueDescription}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 px-4 pb-6 sm:px-6">
          <div className="grid grid-cols-2 gap-3">
            <StatTile
              label="Pending jobs"
              value={stats.pending}
              barPct={pct(stats.pending)}
              icon={Clock}
              barClass="bg-slate-400/80 dark:bg-muted-foreground/60"
            />
            <StatTile
              label="Processing"
              value={stats.processing}
              barPct={pct(stats.processing)}
              icon={Activity}
              barClass="bg-amber-500/90 dark:bg-amber-500/80"
            />
            <StatTile
              label="Completed"
              value={stats.completed}
              barPct={pct(stats.completed)}
              icon={CheckCircle2}
              barClass="bg-emerald-600/85 dark:bg-emerald-500/75"
            />
            <StatTile
              label="Failed"
              value={stats.failed}
              barPct={pct(stats.failed)}
              icon={AlertCircle}
              barClass="bg-destructive/80"
            />
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Total tracked jobs: <span className="font-medium tabular-nums text-foreground">{total}</span> · Bars show
            relative share for triage visibility, not SLA.
          </p>
          <p className="text-[11px] leading-relaxed text-muted-foreground/90">
            {/* Phase 5B placeholder — real-time progress streams / worker events */}
            <span className="font-medium text-foreground/80">Future:</span> websocket or poll-based progress, retry
            actions, and per-stage timings (not implemented).
          </p>
        </CardContent>
      </Card>

      <Card className={cn(moduleCardClass, "overflow-hidden")}>
        <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-4")}>
          <CardTitle className="text-base font-semibold tracking-tight">Recent ingestion jobs</CardTitle>
          <CardDescription className="text-sm leading-relaxed">{listDescription}</CardDescription>
          {loadError ? (
            <p className="text-xs text-destructive">{loadError}</p>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-0 px-0 pb-4 pt-0">
          {loading ? (
            <div className="flex items-center gap-2 px-4 py-8 text-sm text-muted-foreground sm:px-6">
              <Loader2 className="size-4 animate-spin shrink-0" aria-hidden />
              Loading jobs…
            </div>
          ) : recent.length === 0 ? (
            <p className="px-4 py-8 text-sm text-muted-foreground sm:px-6">No ingestion jobs yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {recent.map((job) => (
                <li key={job.id} className="px-4 py-3 sm:px-6">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {job.sourceName || job.fileName}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {job.sourceType.toUpperCase()} · {job.category} · {job.authority} authority
                      </p>
                      <p className="mt-1 text-[11px] tabular-nums text-muted-foreground">
                        Created {formatDateTime(job.createdAt)}
                      </p>
                      {job.completedAt ? (
                        <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
                          Completed {formatDateTime(job.completedAt)}
                        </p>
                      ) : (
                        <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
                          Updated {formatDateTime(job.updatedAt)}
                        </p>
                      )}
                      {job.errorMessage ? (
                        <p className="mt-1 text-xs text-destructive line-clamp-2">{job.errorMessage}</p>
                      ) : null}
                      {job.metadataSummary ? (
                        <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">
                          {Object.entries(job.metadataSummary)
                            .slice(0, 3)
                            .map(([k, v]) => `${k}: ${String(v)}`)
                            .join(" · ")}
                        </p>
                      ) : null}
                    </div>
                    {jobStatusBadge(job.status)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
