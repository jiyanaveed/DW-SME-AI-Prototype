"use client";

import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { AgentOrbId } from "@/lib/app-ui-config";

import { AgentOrbAvatar } from "./agent-orb-avatar";
import { type StationStatus, StatusLight } from "./status-light";

export type AgentStationCardProps = {
  title: string;
  href: string;
  agentId: AgentOrbId;
  status: StationStatus;
  statusLabel: string;
  activity: string;
  insight: string;
  metricLine?: string;
  actionLabel?: string;
};

const stationAccent: Record<AgentOrbId, { ring: string; glow: string; label: string }> = {
  "clinical-tutor": { ring: "ring-deck-cyan/45", glow: "bg-deck-cyan/40", label: "text-deck-cyan" },
  "evidence-analyst": { ring: "ring-blue-400/40", glow: "bg-blue-500/25", label: "text-blue-300" },
  "exam-strategist": { ring: "ring-violet-400/40", glow: "bg-violet-500/25", label: "text-violet-300" },
  "verification-guardian": { ring: "ring-amber-400/45", glow: "bg-amber-500/30", label: "text-amber-200" },
  "guideline-sentinel": { ring: "ring-amber-300/35", glow: "bg-amber-200/20", label: "text-amber-200" },
};

export function AgentStationCard({
  title,
  href,
  agentId,
  status,
  statusLabel,
  activity,
  insight,
  metricLine,
  actionLabel = "View details",
}: AgentStationCardProps) {
  const accent = stationAccent[agentId] ?? stationAccent["clinical-tutor"];

  return (
    <article
      className={cn(
        "group relative overflow-hidden rounded-xl border bg-card text-card-foreground transition-all duration-300 hover:-translate-y-0.5",
        accent.ring,
        status === "active" && "border-deck-cyan/40",
        status === "alert" && "border-amber-400/45",
        status === "idle" && "border-border/60"
      )}
    >
      <span className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 bg-[radial-gradient(circle_at_40%_30%,rgba(34,214,255,0.25),transparent_45%)]" />
      <span className="pointer-events-none absolute -left-6 -top-4 h-16 w-16 rounded-full bg-deck-cyan/20 blur-[8px] animate-pulse" />
      <span className="pointer-events-none absolute -right-5 bottom-2 h-14 w-14 rounded-full bg-deck-gold/20 blur-[9px] animate-pulse" />
      <div className="relative z-10 flex items-start gap-3">
        <AgentOrbAvatar agentId={agentId} status={status} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold leading-snug tracking-tight text-foreground">{title}</h3>
            <StatusLight status={status} label={statusLabel} />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{activity}</p>
        </div>
      </div>
      {metricLine ? (
        <p className="text-[11px] tabular-nums text-deck-gold/90">{metricLine}</p>
      ) : null}
      <p className="mt-auto text-xs font-medium leading-snug text-foreground/90">{insight}</p>
      <Link
        href={href}
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "w-full border-border/80 bg-background/30 text-xs hover:border-primary/40 hover:bg-primary/10"
        )}
      >
        {actionLabel}
      </Link>
    </article>
  );
}
