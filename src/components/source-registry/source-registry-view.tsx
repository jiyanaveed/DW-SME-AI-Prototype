"use client";

import { useMemo, useState } from "react";
import { Pencil, RefreshCw, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  sourceCategories,
  sourceStatusesFilter,
  type AuthorityLevel,
  type MockSourceRow,
  type SourceStatus,
} from "@/data/mocks/sources";
import { usePlatformData } from "@/context/platform-data-context";
import { isSourceEligibleForRetrieval } from "@/lib/governance-retrieval";
import { moduleTableHeaderRowClass } from "@/lib/module-ui";
import { cn } from "@/lib/utils";

const authorityOptions: AuthorityLevel[] = ["Highest", "High", "Medium", "Low"];
const priorityOptions = [1, 2, 3, 4, 5];

function statusBadgeVariant(status: SourceStatus) {
  return status === "active" ? "success" : "muted";
}

function ingestionBadgeVariant(s: MockSourceRow["ingestionStatus"]) {
  switch (s) {
    case "indexed":
      return "success";
    case "processing":
      return "warning";
    case "queued":
      return "secondary";
    case "failed":
      return "destructive";
    case "stale":
      return "outline";
    default:
      return "secondary";
  }
}

function ingestionLabel(s: MockSourceRow["ingestionStatus"]) {
  const map: Record<MockSourceRow["ingestionStatus"], string> = {
    indexed: "Indexed",
    processing: "Processing",
    queued: "Pending",
    failed: "Failed",
    stale: "Stale",
  };
  return map[s];
}

export function SourceRegistryView() {
  const { sources, governance, toggleSourceActive, updateSource } = usePlatformData();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | SourceStatus>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sources.filter((row) => {
      if (category !== "all" && row.category !== category) return false;
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        row.name,
        row.version,
        row.category,
        row.authorityLevel,
        String(row.retrievalPriority),
        row.ingestionStatus,
        ...row.examTags,
        ingestionLabel(row.ingestionStatus),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [sources, query, category, statusFilter]);

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="space-y-1 border-b border-border pb-4">
        <CardTitle className="text-base font-semibold">Sources</CardTitle>
        <CardDescription>
          Search and filter the knowledge CMS. Authority and priority update shared session state used by governance and
          RAG mock outputs.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="relative max-w-md flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              placeholder="Search by name, version, tags, category…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-10 pl-9"
              aria-label="Search sources"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <label htmlFor="filter-category" className="text-xs font-medium text-muted-foreground">
                Category
              </label>
              <select
                id="filter-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={cn(
                  "flex h-10 w-full min-w-[12rem] rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                )}
              >
                <option value="all">All categories</option>
                {sourceCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="filter-status" className="text-xs font-medium text-muted-foreground">
                Status
              </label>
              <select
                id="filter-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as "all" | SourceStatus)}
                className={cn(
                  "flex h-10 w-full min-w-[12rem] rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                )}
              >
                {sourceStatusesFilter.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Showing <span className="font-medium text-foreground">{filtered.length}</span> of{" "}
          <span className="font-medium tabular-nums text-foreground">{sources.length}</span> sources (session state +
          seed mock)
        </p>

        <div className="overflow-x-auto rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow className={moduleTableHeaderRowClass}>
                <TableHead className="min-w-[200px]">Source Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="whitespace-nowrap">Authority</TableHead>
                <TableHead className="whitespace-nowrap">Priority</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="whitespace-nowrap">Version</TableHead>
                <TableHead className="min-w-[160px]">Exam Tags</TableHead>
                <TableHead>Ingestion</TableHead>
                <TableHead className="whitespace-nowrap">RAG eligible</TableHead>
                <TableHead className="min-w-[240px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="py-12 text-center text-muted-foreground">
                    No sources match your search or filters.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((row) => {
                  const eligible = isSourceEligibleForRetrieval(row, governance);
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="max-w-[280px] font-medium leading-snug">{row.name}</TableCell>
                      <TableCell className="text-muted-foreground">{row.category}</TableCell>
                      <TableCell className="align-top">
                        <select
                          value={row.authorityLevel}
                          onChange={(e) =>
                            updateSource(row.id, { authorityLevel: e.target.value as AuthorityLevel })
                          }
                          className="h-8 max-w-[7.5rem] rounded-md border border-input bg-background px-2 text-xs shadow-sm"
                          aria-label={`Authority for ${row.name}`}
                        >
                          {authorityOptions.map((a) => (
                            <option key={a} value={a}>
                              {a}
                            </option>
                          ))}
                        </select>
                      </TableCell>
                      <TableCell className="align-top">
                        <select
                          value={row.retrievalPriority}
                          onChange={(e) =>
                            updateSource(row.id, { retrievalPriority: Number(e.target.value) })
                          }
                          className="h-8 w-14 rounded-md border border-input bg-background px-2 text-xs shadow-sm tabular-nums"
                          aria-label={`Retrieval priority for ${row.name}`}
                        >
                          {priorityOptions.map((n) => (
                            <option key={n} value={n}>
                              P{n}
                            </option>
                          ))}
                        </select>
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusBadgeVariant(row.status)}>{row.status}</Badge>
                      </TableCell>
                      <TableCell className="tabular-nums text-muted-foreground">{row.version}</TableCell>
                      <TableCell>
                        <div className="flex max-w-[220px] flex-wrap gap-1">
                          {row.examTags.map((tag) => (
                            <Badge key={tag} variant="outline" className="font-normal">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={ingestionBadgeVariant(row.ingestionStatus)}>
                          {ingestionLabel(row.ingestionStatus)}
                        </Badge>
                      </TableCell>
                      <TableCell className="align-top">
                        <Badge variant={eligible ? "success" : "warning"}>
                          {eligible ? "Yes" : "No"}
                        </Badge>
                        {!governance.categoryRetrievalEnabled[row.category] ? (
                          <span className="mt-1 block text-[10px] text-muted-foreground">Tier off</span>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-wrap justify-end gap-1">
                          <Button type="button" variant="outline" size="sm" className="h-8 px-2 text-xs">
                            <Pencil className="size-3.5" aria-hidden />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            className="h-8 px-2 text-xs"
                            onClick={() => toggleSourceActive(row.id)}
                          >
                            {row.status === "active" ? "Deactivate" : "Activate"}
                          </Button>
                          <Button type="button" variant="outline" size="sm" className="h-8 px-2 text-xs">
                            <RefreshCw className="size-3.5" aria-hidden />
                            Reindex
                          </Button>
                          <Button type="button" variant="ghost" size="sm" className="h-8 px-2 text-xs">
                            View
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
