"use client";

import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  BookOpen,
  Bot,
  ClipboardList,
  GraduationCap,
  History,
  Sparkles,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { GuidelineUpdateRecord, GuidelineWorkflowStatus } from "@/data/mocks/guidelines";
import { changeTypeLabel, workflowStatusLabel } from "@/data/mocks/guidelines";
import { formatDateTime } from "@/lib/format";
import { aiAssistantDualGuidanceHint, isDualKnowledgeWindowActive } from "@/lib/guideline-dual-knowledge";
import { cn } from "@/lib/utils";

function workflowBadge(s: GuidelineWorkflowStatus) {
  switch (s) {
    case "new":
      return <Badge variant="destructive">New</Badge>;
    case "under_review":
      return <Badge variant="warning">Under review</Badge>;
    case "acknowledged":
      return <Badge variant="secondary">Acknowledged</Badge>;
    case "sent_content_review":
      return <Badge variant="warning">Content review</Badge>;
    case "ready_ingestion":
      return <Badge className="border-deck-cyan/40 bg-deck-cyan/10 text-deck-cyan">Ready for ingestion</Badge>;
    case "ingested":
      return <Badge variant="success">Ingested</Badge>;
    case "archived":
      return <Badge variant="outline">Archived</Badge>;
    default:
      return <Badge variant="secondary">{s}</Badge>;
  }
}

function severityBadge(s: GuidelineUpdateRecord["severity"]) {
  switch (s) {
    case "critical":
      return <Badge variant="destructive">Critical</Badge>;
    case "high":
      return <Badge variant="destructive">High</Badge>;
    case "medium":
      return <Badge variant="warning">Medium</Badge>;
    case "low":
      return <Badge variant="secondary">Low</Badge>;
    default:
      return <Badge variant="outline">{s}</Badge>;
  }
}

type Props = {
  record: GuidelineUpdateRecord | null;
  onClose: () => void;
  onUpdateRecord?: (id: string, patch: Partial<GuidelineUpdateRecord>) => void | Promise<void>;
};

export function GuidelineImpactDrawer({ record, onClose, onUpdateRecord }: Props) {
  const [noteDraft, setNoteDraft] = useState("");
  const [ownerDraft, setOwnerDraft] = useState("");

  useEffect(() => {
    if (!record) return;
    setNoteDraft(record.reviewer_notes);
    setOwnerDraft(record.review_owner ?? "");
  }, [record]);

  useEffect(() => {
    if (!record) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [record, onClose]);

  useEffect(() => {
    if (!record) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [record]);

  if (!record) return null;

  const dualActive = isDualKnowledgeWindowActive(record.effective_date, record.show_dual_knowledge_until);
  const aiHint = aiAssistantDualGuidanceHint(
    record.recent_update_active,
    record.effective_date,
    record.show_dual_knowledge_until
  );

  const applyStatus = async (status: GuidelineWorkflowStatus) => {
    const patch: Partial<GuidelineUpdateRecord> = { status };
    if (status === "ingested") patch.ingested_to_knowledge_base = true;
    await onUpdateRecord?.(record.id, patch);
  };

  const saveNotes = async () => {
    await onUpdateRecord?.(record.id, {
      reviewer_notes: noteDraft,
      review_owner: ownerDraft.trim() || null,
    });
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px]" aria-hidden onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="gm-drawer-title"
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l border-border bg-background shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              Guideline update record
            </p>
            <p className="text-xs font-medium text-muted-foreground">{record.organization}</p>
            <h2 id="gm-drawer-title" className="text-lg font-semibold leading-snug text-foreground">
              {record.title}
            </h2>
            <p className="break-all text-xs text-muted-foreground">{record.source_url}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              {workflowBadge(record.status)}
              {severityBadge(record.severity)}
              <Badge variant="outline" className="font-normal">
                {changeTypeLabel(record.change_type)}
              </Badge>
              {dualActive ? (
                <Badge className="border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-100">
                  Recent update (dual-guidance)
                </Badge>
              ) : (
                <Badge variant="outline" className="font-normal">
                  Dual window ended
                </Badge>
              )}
            </div>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Close panel">
            <X className="size-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {dualActive ? (
            <div className="mb-5 rounded-lg border border-amber-500/30 bg-amber-500/[0.07] px-3 py-2.5 text-sm">
              <p className="font-medium text-foreground">1-year dual-knowledge window active</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Effective <span className="tabular-nums font-medium text-foreground">{record.effective_date}</span> · Dual
                guidance visible until{" "}
                <span className="tabular-nums font-medium text-foreground">{record.show_dual_knowledge_until}</span>.
                Learner-facing views should show the <strong>updated</strong> recommendation as primary, with{" "}
                <strong>prior guidance</strong> still available during this period.
              </p>
            </div>
          ) : (
            <div className="mb-5 rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-sm">
              <p className="font-medium text-foreground">Outside dual-guidance window</p>
              <p className="mt-1 text-xs text-muted-foreground">
                By default, learner-facing content should show the <strong>updated</strong> recommendation only. Prior
                wording may remain in <strong>admin / history</strong> for audit.
              </p>
            </div>
          )}

          <div className="mb-5 rounded-lg border border-primary/20 bg-primary/[0.04] px-3 py-2.5">
            <div className="flex items-center gap-2 text-primary">
              <Bot className="size-4 shrink-0" aria-hidden />
              <p className="text-xs font-semibold uppercase tracking-wide">AI Clinical Assistant (design contract)</p>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{aiHint.label}</p>
            {record.ai_dual_guidance_topics.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1">
                {record.ai_dual_guidance_topics.map((t) => (
                  <Badge key={t} variant="outline" className="text-[10px] font-normal">
                    {t}
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>

          <dl className="space-y-6 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Effective date
                </dt>
                <dd className="mt-1 font-medium tabular-nums text-foreground">{record.effective_date}</dd>
              </div>
              <div>
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Detected at
                </dt>
                <dd className="mt-1 text-xs tabular-nums text-muted-foreground">{formatDateTime(record.detected_at)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Dual guidance until
                </dt>
                <dd className="mt-1 tabular-nums text-foreground">{record.show_dual_knowledge_until}</dd>
              </div>
            </div>

            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Change summary</dt>
              <dd className="mt-2 leading-relaxed text-foreground">{record.summary}</dd>
            </div>

            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Difference summary
              </dt>
              <dd className="mt-2 flex items-start gap-2 text-xs text-muted-foreground">
                <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
                <span>
                  Compare prior vs updated excerpts below; full reconciliation uses ingested source snapshots in
                  production.
                </span>
              </dd>
            </div>

            <div>
              <dt className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Recommendation comparison
              </dt>
              <dd className="grid gap-3 md:grid-cols-2">
                <div className="rounded-lg border border-border bg-muted/25 p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <History className="size-3" aria-hidden />
                    Prior guidance
                  </p>
                  <p className="mt-2 leading-relaxed text-foreground">{record.old_recommendation_summary}</p>
                </div>
                <div className="rounded-lg border border-primary/30 bg-primary/[0.06] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-primary">Current (primary)</p>
                  <p className="mt-2 leading-relaxed text-foreground">{record.new_recommendation_summary}</p>
                </div>
              </dd>
              <p className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
                <ArrowRight className="size-3" aria-hidden />
                In dual window: surface <strong>new</strong> first in learner UI; keep prior visible as context.
              </p>
            </div>

            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Impacted topics / specialties
              </dt>
              <dd className="mt-2 flex flex-wrap gap-1">
                {record.specialty_tags.map((t) => (
                  <Badge key={t} variant="outline" className="font-normal">
                    {t}
                  </Badge>
                ))}
              </dd>
              <dd className="mt-2 flex flex-wrap gap-1">
                {record.impacted_topics.map((t) => (
                  <Badge key={t} variant="secondary" className="font-normal">
                    {t}
                  </Badge>
                ))}
              </dd>
            </div>

            <div>
              <dt className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Impact on learning content
              </dt>
              <dd className="space-y-4">
                <ImpactedBlock
                  icon={ClipboardList}
                  label="MCQs & assessments"
                  summary={record.impacted_mcqs.summary}
                  items={record.impacted_mcqs.items}
                />
                <ImpactedBlock
                  icon={BookOpen}
                  label="Explanations & media"
                  summary={record.impacted_explanations.summary}
                  items={record.impacted_explanations.items}
                />
                <ImpactedBlock
                  icon={GraduationCap}
                  label="Courses & modules"
                  summary={record.impacted_courses.summary}
                  items={record.impacted_courses.items}
                />
              </dd>
            </div>

            <div className="grid gap-3 rounded-lg border border-border bg-muted/15 p-3">
              <div className="flex flex-wrap gap-3 text-xs">
                <span>
                  <span className="text-muted-foreground">Auto-ingest on change: </span>
                  <strong>{record.auto_ingest_on_change ? "On" : "Off"}</strong>
                </span>
                <span>
                  <span className="text-muted-foreground">Ingested to knowledge base: </span>
                  <strong>{record.ingested_to_knowledge_base ? "Yes" : "No"}</strong>
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                After review, updates may be handed off to ingestion as a <strong>separate</strong> governed pipeline —
                not via generic bulk upload.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground" htmlFor="gm-owner">
                Review owner
              </label>
              <Input
                id="gm-owner"
                value={ownerDraft}
                onChange={(e) => setOwnerDraft(e.target.value)}
                placeholder="Assign SME or role"
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground" htmlFor="gm-notes">
                Review notes
              </label>
              <textarea
                id="gm-notes"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                rows={4}
                className={cn(
                  "w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm",
                  "ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                )}
                placeholder="SME comments, curriculum decisions…"
              />
              <Button type="button" variant="secondary" size="sm" onClick={saveNotes}>
                Save notes & owner
              </Button>
            </div>

            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Workflow</dt>
              <dd className="mt-2 flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => applyStatus("under_review")}>
                  Mark under review
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => applyStatus("acknowledged")}>
                  Acknowledge
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => applyStatus("sent_content_review")}>
                  Send to content review
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => applyStatus("ready_ingestion")}>
                  Ready for ingestion
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => applyStatus("ingested")}>
                  Mark ingested
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => applyStatus("archived")}>
                  Archive
                </Button>
              </dd>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Current status: <strong>{workflowStatusLabel(record.status)}</strong> — session-only until API wiring.
              </p>
            </div>
          </dl>
        </div>

        <div className="border-t border-border bg-muted/15 px-5 py-4">
          <p className="mb-3 text-[11px] leading-relaxed text-muted-foreground">
            Prototype: no live crawler or scheduler — schedule and &quot;detected&quot; timestamps are sample data for
            workflow review.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </aside>
    </>
  );
}

function ImpactedBlock({
  icon: Icon,
  label,
  summary,
  items,
}: {
  icon: LucideIcon;
  label: string;
  summary: string;
  items: string[];
}) {
  return (
    <div className="rounded-lg border border-border/70 bg-background/50 p-3">
      <div className="flex items-center gap-2">
        <Icon className="size-4 text-primary" aria-hidden />
        <span className="text-xs font-semibold text-foreground">{label}</span>
        <span className="ml-auto text-[11px] tabular-nums text-muted-foreground">{summary}</span>
      </div>
      {items.length > 0 ? (
        <ul className="mt-2 list-inside list-disc space-y-0.5 text-xs text-muted-foreground">
          {items.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">None linked in prototype data.</p>
      )}
    </div>
  );
}
