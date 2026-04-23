import {
  ClipboardCheck,
  FileStack,
  Gavel,
  ScrollText,
  Stethoscope,
} from "lucide-react";

import type { MockActivity } from "@/data/mocks/dashboard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

function typeIcon(type: MockActivity["type"]) {
  switch (type) {
    case "query":
      return ScrollText;
    case "ingest":
      return FileStack;
    case "governance":
      return Gavel;
    case "verification":
      return ClipboardCheck;
    case "guideline":
      return Stethoscope;
    default:
      return ScrollText;
  }
}

function typeLabel(type: MockActivity["type"]) {
  switch (type) {
    case "query":
      return "Query";
    case "ingest":
      return "Ingestion";
    case "governance":
      return "Governance";
    case "verification":
      return "Verification";
    case "guideline":
      return "Guideline";
    default:
      return "Event";
  }
}

type ActivityPanelProps = {
  items: MockActivity[];
  className?: string;
  title?: string;
  description?: string;
  /** When set, only show activities of these types (e.g. student: query-only). */
  filterTypes?: MockActivity["type"][];
};

export function ActivityPanel({
  items,
  className,
  title = "Live activity stream",
  description = "Intelligence audit — queries, ingestion, governance, verification, and guideline events (mock).",
  filterTypes,
}: ActivityPanelProps) {
  const visible = filterTypes?.length
    ? items.filter((i) => filterTypes.includes(i.type))
    : items;

  return (
    <Card className={cn("border-white/10", className)}>
      <CardHeader className="border-b border-white/10 pb-4">
        <CardTitle className="text-lg font-semibold tracking-tight text-foreground">{title}</CardTitle>
        <CardDescription className="text-sm text-muted-foreground">{description}</CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        {visible.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">No matching activity for this view.</p>
        ) : null}
        <ul className="divide-y divide-border">
          {visible.map((item, index) => {
            const Icon = typeIcon(item.type);
            return (
              <li key={item.id} className="flex gap-4 py-4 first:pt-2">
                <div className="flex w-28 shrink-0 flex-col items-end gap-1 text-right sm:w-32">
                  <span className="text-xs font-medium tabular-nums text-muted-foreground">{item.timeLabel}</span>
                  <span className="hidden text-[10px] uppercase tracking-wide text-muted-foreground/80 sm:inline">
                    {typeLabel(item.type)}
                  </span>
                </div>
                <div
                  className={cn(
                    "relative flex shrink-0 flex-col items-center pt-0.5",
                    index < visible.length - 1 &&
                      "before:absolute before:left-1/2 before:top-8 before:h-[calc(100%+0.5rem)] before:w-px before:-translate-x-1/2 before:bg-border"
                  )}
                >
                  <span className="relative z-[1] flex size-9 items-center justify-center rounded-full border border-border bg-muted/40 text-muted-foreground shadow-sm">
                    <Icon className="size-4 shrink-0 stroke-[1.5]" aria-hidden />
                  </span>
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="font-medium leading-snug text-foreground">{item.title}</p>
                  {item.detail ? (
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.detail}</p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
