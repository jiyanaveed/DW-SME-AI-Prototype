"use client";

import { ArrowRight, Bell, BookMarked, GraduationCap, Lightbulb, Radar } from "lucide-react";

import { useAppUi } from "@/context/app-ui-context";
import { mockAlerts } from "@/data/mocks/dashboard";
import { getBriefingContentForRole } from "@/lib/app-ui-config";
import { cn } from "@/lib/utils";

export type AIBriefingPanelVariant = "full" | "student" | "tutor";

export function AIBriefingPanel({
  className,
  variant = "full",
}: {
  className?: string;
  variant?: AIBriefingPanelVariant;
}) {
  const { role } = useAppUi();
  const briefing = getBriefingContentForRole(role);

  const headerIcon =
    variant === "student" ? (
      <GraduationCap className="size-5 text-deck-cyan" aria-hidden />
    ) : (
      <Radar className="size-5 text-deck-cyan motion-safe:animate-pulse" aria-hidden />
    );

  return (
    <aside
      className={cn(
        "deck-panel relative flex max-h-[min(100vh-8rem,760px)] flex-col gap-4 overflow-hidden p-4 xl:sticky xl:top-24",
        "before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-primary/40 before:to-transparent",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border/80 pb-3">
        <div className="flex items-center gap-2">
          {headerIcon}
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              {variant === "student" ? "Study priorities" : "AI Briefing"}
            </h2>
            <p className="text-[11px] text-muted-foreground">
              {variant === "student"
                ? "Sample guidance — not personalized from your performance data yet"
                : variant === "tutor"
                  ? "Teaching signals and review queue context (sample)"
                  : "Role-weighted priorities (sample)"}
            </p>
          </div>
        </div>
      </div>

      {variant !== "student" ? (
        <section aria-labelledby="briefing-guidelines-heading" className="space-y-2">
          <h3
            id="briefing-guidelines-heading"
            className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
          >
            <Bell className="size-3.5" aria-hidden />
            {variant === "tutor" ? "Guideline & teaching signals" : "Guideline & platform signals"}
          </h3>
          <ul className="space-y-2">
            {mockAlerts.map((a) => (
              <li
                key={a.id}
                className={cn(
                  "rounded-lg border px-3 py-2 text-xs leading-relaxed transition-colors",
                  a.severity === "warning"
                    ? "border-amber-500/35 bg-amber-500/10 text-foreground"
                    : "border-border/80 bg-background/30 text-foreground/95"
                )}
              >
                <p className="font-medium">{a.title}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{a.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section aria-labelledby="briefing-reminders-heading" className="space-y-2 rounded-lg border border-border/60 bg-muted/10 px-3 py-2.5">
          <h3 id="briefing-reminders-heading" className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Course & exam reminders
          </h3>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Integrated calendar and deadline tracking are not wired yet. Use your program schedule alongside this
            workspace.
          </p>
        </section>
      )}

      <section aria-labelledby="briefing-weak-heading" className="space-y-2">
        <h3
          id="briefing-weak-heading"
          className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
        >
          <BookMarked className="size-3.5" aria-hidden />
          {briefing.priorityLabel}
        </h3>
        <ul className="space-y-1.5">
          {briefing.weakAreas.map((w) => (
            <li
              key={w}
              className="flex items-start gap-2 rounded-md border border-border/60 bg-background/25 px-2.5 py-1.5 text-[11px] text-foreground/95"
            >
              <span className="mt-1 size-1.5 shrink-0 rounded-full bg-deck-gold/80" aria-hidden />
              {w}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="briefing-actions-heading" className="space-y-2">
        <h3
          id="briefing-actions-heading"
          className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
        >
          <Lightbulb className="size-3.5" aria-hidden />
          Recommended actions
        </h3>
        <ul className="space-y-2">
          {briefing.recommended.map((line) => (
            <li
              key={line}
              className="flex gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-[11px] leading-relaxed text-foreground"
            >
              <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-deck-cyan" aria-hidden />
              {line}
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
