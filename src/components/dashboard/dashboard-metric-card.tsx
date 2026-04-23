import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type DashboardMetricCardProps = {
  label: string;
  value: string;
  hint: string;
  delta: string;
  icon: LucideIcon;
  className?: string;
};

export function DashboardMetricCard({
  label,
  value,
  hint,
  delta,
  icon: Icon,
  className,
}: DashboardMetricCardProps) {
  return (
    <Card
      className={cn(
        "overflow-hidden rounded-[var(--r-md)] border border-[var(--b1)] bg-[var(--bg-surface)] transition-all duration-[150ms] ease-[ease]",
        className
      )}
    >
      <CardContent className="px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-3">
            <p className="mb-[5px] font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-[var(--t3)]">{label}</p>
            <p className="text-[18px] font-light tabular-nums tracking-tight text-[var(--t1)]">{value}</p>
            <p className="text-[9px] leading-snug text-[var(--t3)]">{hint}</p>
            <p className="font-mono text-[10px] text-[var(--live)]">{delta}</p>
          </div>
          <div
            className="flex size-11 shrink-0 items-center justify-center rounded-[var(--r-md)] border border-[var(--b1)] bg-[var(--bg-raised)] text-[var(--t3)]"
            aria-hidden
          >
            <Icon className="size-5 stroke-[1.5]" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
