"use client";

import { useState } from "react";

import { QueryLogDrawer } from "@/components/query-logs/query-log-drawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { usePlatformData } from "@/context/platform-data-context";
import type { MockQueryLog } from "@/data/mocks/query-logs";
import { formatDateTime } from "@/lib/format";
import { moduleTableHeaderRowClass } from "@/lib/module-ui";
import { cn } from "@/lib/utils";

function statusBadgeVariant(s: MockQueryLog["answerStatus"]) {
  switch (s) {
    case "success":
      return "success";
    case "partial":
      return "warning";
    case "failed":
      return "destructive";
    case "blocked":
      return "outline";
    case "no_sources":
      return "secondary";
    default:
      return "secondary";
  }
}

function statusLabel(s: MockQueryLog["answerStatus"]) {
  const map: Record<MockQueryLog["answerStatus"], string> = {
    success: "Success",
    partial: "Partial",
    failed: "Failed",
    blocked: "Blocked",
    no_sources: "No sources",
  };
  return map[s];
}

export function QueryLogsView() {
  const { queryLogs } = usePlatformData();
  const [selected, setSelected] = useState<MockQueryLog | null>(null);

  return (
    <>
      <Card className="border-border shadow-sm">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="text-base font-semibold">Query logs</CardTitle>
          <CardDescription>
            Audit trail for governed RAG — seed data plus queries from this session (newest first). Open a row for
            detail.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-2 pt-4">
          <div className="overflow-x-auto px-4 sm:px-6">
            <Table>
              <TableHeader>
                <TableRow className={moduleTableHeaderRowClass}>
                  <TableHead className="min-w-[220px]">Query text</TableHead>
                  <TableHead className="whitespace-nowrap">Timestamp</TableHead>
                  <TableHead className="min-w-[180px]">Filters used</TableHead>
                  <TableHead className="min-w-[160px]">Source categories used</TableHead>
                  <TableHead>Answer status</TableHead>
                  <TableHead className="w-[100px] text-right"> </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {queryLogs.map((row) => (
                  <TableRow
                    key={row.id}
                    className={cn("cursor-pointer", selected?.id === row.id && "bg-muted/40")}
                    onClick={() => setSelected(row)}
                  >
                    <TableCell className="max-w-[320px] align-top font-medium leading-snug">{row.queryText}</TableCell>
                    <TableCell className="whitespace-nowrap align-top text-muted-foreground">
                      {formatDateTime(row.timestamp)}
                    </TableCell>
                    <TableCell className="align-top text-sm text-muted-foreground">{row.filters}</TableCell>
                    <TableCell className="align-top text-sm">{row.sourceCategoriesUsed}</TableCell>
                    <TableCell className="align-top">
                      <Badge variant={statusBadgeVariant(row.answerStatus)}>{statusLabel(row.answerStatus)}</Badge>
                    </TableCell>
                    <TableCell className="text-right align-top">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(row);
                        }}
                      >
                        Detail
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <QueryLogDrawer log={selected} onClose={() => setSelected(null)} />
    </>
  );
}
