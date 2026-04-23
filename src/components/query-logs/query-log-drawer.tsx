"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { MockQueryLog } from "@/data/mocks/query-logs";
import { formatDateTime } from "@/lib/format";

function statusBadgeVariant(s: MockQueryLog["answerStatus"]) {
  switch (s) {
    case "success":
      return "success";
    case "partial":
      return "warning";
    case "failed":
      return "destructive";
    case "blocked":
      return "outline";
    case "no_sources":
      return "secondary";
    default:
      return "secondary";
  }
}

function statusLabel(s: MockQueryLog["answerStatus"]) {
  const map: Record<MockQueryLog["answerStatus"], string> = {
    success: "Success",
    partial: "Partial",
    failed: "Failed",
    blocked: "Blocked",
    no_sources: "No sources",
  };
  return map[s];
}

type QueryLogDrawerProps = {
  log: MockQueryLog | null;
  onClose: () => void;
};

export function QueryLogDrawer({ log, onClose }: QueryLogDrawerProps) {
  useEffect(() => {
    if (!log) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [log, onClose]);

  useEffect(() => {
    if (!log) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [log]);

  if (!log) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px]"
        aria-hidden
        onClick={onClose}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="query-log-drawer-title"
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col border-l border-border bg-background shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Query detail</p>
            <h2 id="query-log-drawer-title" className="mt-1 text-lg font-semibold leading-snug">
              Log {log.id}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(log.timestamp)}</p>
          </div>
          <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={onClose} aria-label="Close">
            <X className="size-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="space-y-6 text-sm">
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Query text</h3>
              <p className="mt-2 leading-relaxed text-foreground">{log.queryText}</p>
            </section>

            <section className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Answer status</span>
              <Badge variant={statusBadgeVariant(log.answerStatus)}>{statusLabel(log.answerStatus)}</Badge>
            </section>

            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Filters (summary)</h3>
              <p className="mt-2 whitespace-pre-wrap rounded-md border border-border bg-muted/30 p-3 text-muted-foreground">
                {log.filters}
              </p>
            </section>

            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Filters (expanded)</h3>
              <p className="mt-2 whitespace-pre-wrap rounded-md border border-border bg-muted/30 p-3 text-muted-foreground">
                {log.detail.filtersExpanded}
              </p>
            </section>

            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Source categories used</h3>
              <p className="mt-2 text-foreground">{log.sourceCategoriesUsed}</p>
            </section>

            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Retrieval</h3>
              <ul className="mt-2 space-y-1 text-muted-foreground">
                <li>
                  <span className="text-foreground">Chunks retrieved:</span> {log.detail.chunksRetrieved}
                </li>
                <li>
                  <span className="text-foreground">Citations:</span> {log.detail.citationCount}
                </li>
                <li>
                  <span className="text-foreground">Latency:</span> {log.detail.latencyMs} ms
                </li>
                <li>
                  <span className="text-foreground">Model:</span> {log.detail.model}
                </li>
              </ul>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{log.detail.retrievalSummary}</p>
            </section>

            {log.detail.sourcesUsed.length > 0 ? (
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Sources used</h3>
                <ul className="mt-2 space-y-2">
                  {log.detail.sourcesUsed.map((s) => (
                    <li
                      key={`${s.name}-${s.version}`}
                      className="rounded-md border border-border px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-foreground">{s.name}</span>
                      <span className="text-muted-foreground">
                        {" "}
                        · {s.category} · v{s.version}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {log.detail.answerExcerpt ? (
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Answer excerpt</h3>
                <p className="mt-2 rounded-md border border-border bg-muted/20 p-3 leading-relaxed text-foreground">
                  {log.detail.answerExcerpt}
                </p>
              </section>
            ) : null}

            {log.detail.errorMessage ? (
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-destructive">Error / notice</h3>
                <p className="mt-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-destructive">
                  {log.detail.errorMessage}
                </p>
              </section>
            ) : null}
          </div>
        </div>
      </aside>
    </>
  );
}
