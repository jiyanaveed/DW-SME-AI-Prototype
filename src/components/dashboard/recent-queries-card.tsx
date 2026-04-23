import { ScrollText } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MockQueryLog } from "@/data/mocks/query-logs";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

type RecentQueriesCardProps = {
  logs: MockQueryLog[];
  className?: string;
  maxItems?: number;
  title?: string;
  description?: string;
};

export function RecentQueriesCard({
  logs,
  className,
  maxItems = 4,
  title = "Query intelligence trail",
  description = "Newest governed queries first — same entries as Query Logs (local state).",
}: RecentQueriesCardProps) {
  const slice = logs.slice(0, maxItems);

  return (
    <Card className={cn("border-white/10", className)}>
      <CardHeader className="border-b border-white/10 pb-4">
        <CardTitle className="text-lg font-semibold tracking-tight text-foreground">{title}</CardTitle>
        <CardDescription className="text-sm text-muted-foreground">{description}</CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        {slice.length === 0 ? (
          <p className="text-sm text-muted-foreground">No queries recorded yet.</p>
        ) : (
          <ul className="space-y-3">
            {slice.map((row) => (
              <li
                key={row.id}
                className="rounded-lg border border-border bg-muted/15 px-3 py-2.5 text-sm"
              >
                <div className="flex items-start gap-2">
                  <ScrollText className="mt-0.5 size-4 shrink-0 text-deck-cyan/90" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-medium leading-snug text-foreground">{row.queryText}</p>
                    <p className="mt-1 text-xs tabular-nums text-muted-foreground">{formatDateTime(row.timestamp)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
