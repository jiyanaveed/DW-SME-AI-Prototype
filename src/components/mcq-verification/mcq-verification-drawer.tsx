"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { MockMcqVerificationItem, McqReviewStatus } from "@/data/mocks/mcq-verification";
import { formatDateTime } from "@/lib/format";

function statusBadgeVariant(s: McqReviewStatus) {
  switch (s) {
    case "pending":
      return "secondary";
    case "in_review":
      return "warning";
    case "resolved":
      return "success";
    case "escalated":
      return "destructive";
    default:
      return "secondary";
  }
}

function statusLabel(s: McqReviewStatus) {
  const map: Record<McqReviewStatus, string> = {
    pending: "Pending",
    in_review: "In review",
    resolved: "Resolved",
    escalated: "Escalated",
  };
  return map[s];
}

type McqVerificationDrawerProps = {
  item: MockMcqVerificationItem | null;
  onClose: () => void;
  onAction?: (action: "review" | "approve" | "reject" | "escalate") => void;
};

export function McqVerificationDrawer({ item, onClose, onAction }: McqVerificationDrawerProps) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  useEffect(() => {
    if (!item) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [item]);

  if (!item) return null;

  const run = (action: "review" | "approve" | "reject" | "escalate") => {
    onAction?.(action);
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px]" aria-hidden onClick={onClose} />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="mcq-drawer-title"
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l border-border bg-background shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Verification item</p>
            <h2 id="mcq-drawer-title" className="mt-1 font-mono text-sm font-semibold text-foreground">
              {item.id}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge variant={statusBadgeVariant(item.status)}>{statusLabel(item.status)}</Badge>
              <span className="text-xs text-muted-foreground">{item.issueType}</span>
            </div>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Close panel">
            <X className="size-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <dl className="space-y-6 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Full question</dt>
              <dd className="mt-2 leading-relaxed text-foreground">{item.detail.fullQuestion}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Current answer key</dt>
              <dd className="mt-2 rounded-md border border-border bg-muted/25 px-3 py-2 font-medium text-foreground">
                {item.detail.currentAnswerKey}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Possible alternative answer
              </dt>
              <dd className="mt-2 rounded-md border border-dashed border-border bg-muted/15 px-3 py-2 text-muted-foreground">
                {item.detail.possibleAlternativeAnswer}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Evidence sources</dt>
              <dd className="mt-2">
                <ul className="list-inside list-disc space-y-1.5 text-muted-foreground">
                  {item.detail.evidenceSources.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Suggested correction</dt>
              <dd className="mt-2 leading-relaxed text-foreground">{item.detail.suggestedCorrection}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Review notes</dt>
              <dd className="mt-2 min-h-[3rem] whitespace-pre-wrap rounded-md border border-border bg-slate-50/80 px-3 py-2 text-muted-foreground dark:bg-muted/30">
                {item.detail.reviewNotes || "—"}
              </dd>
            </div>
            <div className="grid grid-cols-2 gap-4 border-t border-border pt-4 text-xs text-muted-foreground">
              <div>
                <p className="font-medium text-foreground">Assigned reviewer</p>
                <p className="mt-1">{item.assignedReviewer}</p>
              </div>
              <div>
                <p className="font-medium text-foreground">Last updated</p>
                <p className="mt-1 tabular-nums">{formatDateTime(item.lastUpdated)}</p>
              </div>
            </div>
          </dl>
        </div>

        <div className="border-t border-border bg-muted/20 px-5 py-4">
          <p className="mb-3 text-[11px] text-muted-foreground">
            Actions are UI-only — no workflow persistence.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => run("review")}>
              Review
            </Button>
            <Button type="button" size="sm" onClick={() => run("approve")}>
              Approve
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => run("reject")}>
              Reject
            </Button>
            <Button type="button" variant="destructive" size="sm" onClick={() => run("escalate")}>
              Escalate
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}
