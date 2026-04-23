import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type PageHeaderProps = {
  title: string;
  description: string;
  actions?: ReactNode;
  /**
   * When the dashboard shell already shows the same page title (AppHeader), set this so the
   * visible H1 is not duplicated; the title remains for assistive tech (`sr-only`).
   */
  visuallyHideTitle?: boolean;
};

export function PageHeader({ title, description, actions, visuallyHideTitle }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 border-b border-deck-cyan/20 pb-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-2 border-l-2 border-deck-gold/40 pl-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">DW-SME · Command deck</p>
        <h1
          className={cn(
            visuallyHideTitle
              ? "sr-only"
              : "mb-[8px] text-[22px] font-normal tracking-tight text-foreground"
          )}
        >
          {title}
        </h1>
        <p className="max-w-3xl text-[13px] leading-relaxed text-[var(--t2)]">{description}</p>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
