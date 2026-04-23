"use client";

import { LineChart, Target } from "lucide-react";

import { useAppUi } from "@/context/app-ui-context";
import { getBottomInsightsCopyForRole } from "@/lib/app-ui-config";
import { cn } from "@/lib/utils";

const TOPICS = [
  { label: "Cardiology · heart failure", value: 72 },
  { label: "Pulmonary · obstructive disease", value: 58 },
  { label: "GI · liver & biliary", value: 81 },
];

export function CommandDeckBottomInsights({ className }: { className?: string }) {
  const { role } = useAppUi();
  const copy = getBottomInsightsCopyForRole(role);

  return (
    <section
      aria-labelledby="insights-heading"
      className={cn(
        "deck-panel relative grid gap-6 p-4 lg:grid-cols-3",
        "before:pointer-events-none before:absolute before:inset-x-4 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-border before:to-transparent",
        className
      )}
    >
      <div className="space-y-3 pt-1">
        <div className="flex items-center gap-2">
          <Target className="size-4 text-deck-cyan" aria-hidden />
          <h2 id="insights-heading" className="text-sm font-semibold tracking-tight text-foreground">
            {copy.masteryHeading}
          </h2>
        </div>
        <ul className="space-y-3">
          {TOPICS.map((t) => (
            <li key={t.label}>
              <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
                <span className="truncate pr-2">{t.label}</span>
                <span className="tabular-nums text-foreground">{t.value}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted/50">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-deck-cyan/80 to-deck-gold/70 transition-[width] duration-500"
                  style={{ width: `${t.value}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-3 border-t border-border/80 pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-1">
        <div className="flex items-center gap-2">
          <LineChart className="size-4 text-deck-gold" aria-hidden />
          <h3 className="text-sm font-semibold tracking-tight text-foreground">{copy.trendHeading}</h3>
        </div>
        <div className="flex h-28 items-end justify-between gap-1 rounded-lg border border-border/60 bg-background/30 px-3 pb-2 pt-4">
          {[42, 55, 48, 61, 58, 67, 72, 69, 74, 78].map((h, i) => (
            <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1">
              <div
                className="w-full max-w-[14px] rounded-sm bg-gradient-to-t from-primary/25 to-primary/85 motion-safe:transition-all motion-safe:duration-500"
                style={{ height: `${h}%` }}
              />
            </div>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">{copy.trendCaption}</p>
      </div>

      <div className="space-y-3 border-t border-border/80 pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-1">
        <h3 className="text-sm font-semibold tracking-tight text-foreground">{copy.actionsHeading}</h3>
        <ul className="space-y-2 text-[11px] leading-relaxed text-muted-foreground">
          {copy.actions.map((text) => (
            <li key={text} className="rounded-md border border-border/60 bg-background/25 px-3 py-2">
              {text}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
