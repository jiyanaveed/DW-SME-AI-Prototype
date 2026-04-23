"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usePlatformData } from "@/context/platform-data-context";
import { isSourceEligibleForRetrieval } from "@/lib/governance-retrieval";
import { cn } from "@/lib/utils";

export function SourceActivationPanel() {
  const { sources, governance, toggleSourceActive } = usePlatformData();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">Per-source activation</CardTitle>
        <CardDescription>
          Registry status gates retrieval together with tier toggles above. Inactive sources stay visible but are excluded
          from governed RAG eligibility (session state).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <ul className="divide-y divide-border rounded-md border border-border">
          {sources.map((row) => {
            const eligible = isSourceEligibleForRetrieval(row, governance);
            return (
              <li key={row.id} className="flex flex-col gap-2 px-3 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <span className="block truncate font-medium">{row.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {row.category} · P{row.retrievalPriority} ·{" "}
                    <span className={cn(eligible ? "text-emerald-700 dark:text-emerald-400" : "text-amber-800 dark:text-amber-400")}>
                      {eligible ? "Retrieval-eligible" : "Not eligible"}
                    </span>
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={row.status === "active" ? "default" : "outline"}
                  className="shrink-0"
                  onClick={() => toggleSourceActive(row.id)}
                >
                  {row.status === "active" ? "Active" : "Inactive"}
                </Button>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground">
          Mirrors Source Registry — toggles here update the same registry status field used across the platform.
        </p>
      </CardContent>
    </Card>
  );
}
