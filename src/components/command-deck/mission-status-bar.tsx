"use client";

import { Activity, AlertTriangle, Brain, ClipboardCheck, Crosshair, HeartPulse, ShieldCheck, User } from "lucide-react";

import { useAppUi } from "@/context/app-ui-context";
import { usePlatformData } from "@/context/platform-data-context";
import { mockAlerts } from "@/data/mocks/dashboard";
import { getMissionCopyForRole, getMissionMetricsForRole } from "@/lib/app-ui-config";
import { cn } from "@/lib/utils";

export type MissionStatusBarVariant = "full" | "learning" | "tutor";

export function MissionStatusBar({
  className,
  variant = "full",
}: {
  className?: string;
  variant?: MissionStatusBarVariant;
}) {
  const { role } = useAppUi();
  const { dashboardKpis } = usePlatformData();
  const copy = getMissionCopyForRole(role);
  const metrics = getMissionMetricsForRole(role);
  const alertCount = mockAlerts.length;
  const hasWarning = mockAlerts.some((a) => a.severity === "warning");
  const verificationKpi = dashboardKpis.find((k) => k.id === "verificationQueue");

  const showOpsColumn = variant === "full";
  const showTutorQueue = variant === "tutor";

  return (
    <div
      className={cn(
        "deck-panel flex h-auto flex-col gap-4 px-0 py-[14px] sm:flex-row sm:items-center sm:justify-between sm:gap-6",
        className
      )}
    >
      <p className="sr-only">Workspace snapshot for {role} role</p>
      <div className="flex min-w-0 flex-wrap items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-2 rounded-lg border border-border/80 bg-background/25 px-[18px] py-[14px] transition-colors duration-[150ms] ease-[ease] hover:bg-[var(--b1)]">
          <Activity className="size-4 text-deck-cyan" aria-hidden />
          <div>
            <p className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground">{copy.streakLabel}</p>
            <p className="text-[18px] font-light tabular-nums text-foreground">{metrics.streak}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-border/80 bg-background/25 px-[18px] py-[14px] transition-colors duration-[150ms] ease-[ease] hover:bg-[var(--b1)]">
          <Brain className="size-4 text-deck-gold" aria-hidden />
          <div>
            <p className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground">{copy.masteryLabel}</p>
            <p className="text-[18px] font-light tabular-nums text-foreground">{metrics.mastery}</p>
          </div>
        </div>
        <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border/80 bg-background/25 px-[18px] py-[14px] transition-colors duration-[150ms] ease-[ease] hover:bg-[var(--b1)]">
          <Crosshair className="size-4 shrink-0 text-deck-cyan" aria-hidden />
          <div className="min-w-0">
            <p className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground">{copy.focusLabel}</p>
            <p className="truncate text-[18px] font-light text-foreground">{metrics.focus}</p>
          </div>
        </div>
      </div>

      {variant === "learning" ? (
        <p className="max-w-md text-[10px] leading-relaxed text-muted-foreground sm:text-right">
          Sample study snapshot — not connected to live platform or hospital systems.
        </p>
      ) : null}

      {showTutorQueue ? (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-border/80 bg-background/25 px-[18px] py-[14px] transition-colors duration-[150ms] ease-[ease] hover:bg-[var(--b1)]">
            <ClipboardCheck className="size-4 text-deck-cyan" aria-hidden />
            <div>
              <p className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground">MCQ review queue</p>
              <p className="text-[18px] font-light tabular-nums text-foreground">{verificationKpi?.value ?? "—"}</p>
              <p className="text-[10px] text-muted-foreground">{verificationKpi?.hint ?? "Sample count"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-border/80 bg-background/25 px-[18px] py-[14px] transition-colors duration-[150ms] ease-[ease] hover:bg-[var(--b1)]">
            <AlertTriangle
              className={cn("size-4", hasWarning ? "text-amber-400" : "text-muted-foreground")}
              aria-hidden
            />
            <div>
              <p className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground">Teaching notices</p>
              <p className="text-[18px] font-light tabular-nums text-foreground">{alertCount} items</p>
              <p className="text-[10px] text-muted-foreground">Guideline & queue (sample)</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-border/80 bg-background/40 px-2 py-1.5 pr-3">
            <span className="flex size-8 items-center justify-center rounded-full border border-border/80 bg-muted/40">
              <User className="size-4 text-muted-foreground" aria-hidden />
            </span>
            <div className="hidden text-left sm:block">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{copy.operatorLabel}</p>
              <p className="text-xs font-medium text-foreground">{copy.operatorSublabel}</p>
            </div>
            <HeartPulse className="size-4 text-deck-gold/80 sm:hidden" aria-hidden />
          </div>
        </div>
      ) : null}

      {showOpsColumn ? (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-border/80 bg-background/25 px-[18px] py-[14px] transition-colors duration-[150ms] ease-[ease] hover:bg-[var(--b1)]">
            <AlertTriangle
              className={cn("size-4", hasWarning ? "text-amber-400" : "text-muted-foreground")}
              aria-hidden
            />
            <div>
              <p className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground">Alerts</p>
              <p className="text-[18px] font-light tabular-nums text-foreground">{alertCount} open</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-deck-cyan/25 bg-primary/10 px-[18px] py-[14px] transition-colors duration-[150ms] ease-[ease] hover:bg-[var(--b1)]">
            <ShieldCheck className="size-4 text-deck-cyan" aria-hidden />
            <div>
              <p className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground">System health</p>
              <p className="text-[18px] font-light text-deck-cyan">Healthy</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-border/80 bg-background/40 px-2 py-1.5 pr-3">
            <span className="flex size-8 items-center justify-center rounded-full border border-border/80 bg-muted/40">
              <User className="size-4 text-muted-foreground" aria-hidden />
            </span>
            <div className="hidden text-left sm:block">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{copy.operatorLabel}</p>
              <p className="text-xs font-medium text-foreground">{copy.operatorSublabel}</p>
            </div>
            <HeartPulse className="size-4 text-deck-gold/80 sm:hidden" aria-hidden />
          </div>
        </div>
      ) : null}
    </div>
  );
}
