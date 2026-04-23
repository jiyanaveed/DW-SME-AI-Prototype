import { mockTopicDistribution } from "@/data/mocks/exam-intelligence";
import { cn } from "@/lib/utils";

export function TopicDistributionChart() {
  const max = Math.max(...mockTopicDistribution.map((d) => d.pct), 1);
  return (
    <div className="space-y-3">
      {mockTopicDistribution.map((row) => (
        <div key={row.area} className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="truncate text-muted-foreground">{row.area}</span>
            <span className="shrink-0 tabular-nums font-medium text-foreground">{row.pct}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className={cn("h-full rounded-full bg-primary/85")}
              style={{ width: `${(row.pct / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
