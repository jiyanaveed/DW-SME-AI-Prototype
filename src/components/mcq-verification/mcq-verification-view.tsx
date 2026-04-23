"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  CheckCircle2,
  ClipboardCheck,
  Hourglass,
  KeyRound,
} from "lucide-react";

import { McqVerificationDrawer } from "@/components/mcq-verification/mcq-verification-drawer";
import { McqVerificationFilters } from "@/components/mcq-verification/mcq-verification-filters";
import { DashboardMetricCard } from "@/components/dashboard/dashboard-metric-card";
import { ModuleStack } from "@/components/layout/module-stack";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { McqReviewStatus, MockMcqVerificationItem } from "@/data/mocks/mcq-verification";
import {
  mockMcqSummary,
  mockMcqVerificationQueue,
} from "@/data/mocks/mcq-verification";
import { formatDateTime } from "@/lib/format";
import {
  mockActionBannerClass,
  moduleCardClass,
  moduleCardHeaderBorderClass,
  moduleTableHeaderRowClass,
} from "@/lib/module-ui";
import { cn } from "@/lib/utils";

function statusBadge(s: McqReviewStatus) {
  switch (s) {
    case "pending":
      return <Badge variant="secondary">Pending</Badge>;
    case "in_review":
      return <Badge variant="warning">In review</Badge>;
    case "resolved":
      return <Badge variant="success">Resolved</Badge>;
    case "escalated":
      return <Badge variant="destructive">Escalated</Badge>;
    default:
      return <Badge variant="outline">{s}</Badge>;
  }
}

export function McqVerificationView() {
  const [status, setStatus] = useState("all");
  const [issueType, setIssueType] = useState("all");
  const [reviewer, setReviewer] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<MockMcqVerificationItem | null>(null);
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mockMcqVerificationQueue.filter((row) => {
      if (status !== "all" && row.status !== status) return false;
      if (issueType !== "all" && row.issueType !== issueType) return false;
      if (reviewer !== "all" && row.assignedReviewer !== reviewer) return false;
      if (!q) return true;
      const hay = [row.id, row.questionSnippet, row.evidenceSummary, row.issueType, row.assignedReviewer]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [status, issueType, reviewer, search]);

  const handleDrawerAction = (action: "review" | "approve" | "reject" | "escalate") => {
    const labels: Record<typeof action, string> = {
      review: "Review",
      approve: "Approve",
      reject: "Reject",
      escalate: "Escalate",
    };
    setActionBanner(`${labels[action]} recorded (mock only) for ${selected?.id ?? ""}.`);
  };

  return (
    <ModuleStack>
      <section aria-labelledby="mcq-summary-heading">
        <h2 id="mcq-summary-heading" className="sr-only">
          Queue summary
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashboardMetricCard
            label="Pending Review"
            value={String(mockMcqSummary.pendingReview)}
            hint="Items awaiting assignment or first pass"
            delta="Queue depth (mock)"
            icon={Hourglass}
          />
          <DashboardMetricCard
            label="Possible Key Errors"
            value={String(mockMcqSummary.possibleKeyErrors)}
            hint="Flagged key / option mismatches"
            delta="AI-assisted triage (mock)"
            icon={KeyRound}
          />
          <DashboardMetricCard
            label="Source Conflicts"
            value={String(mockMcqSummary.sourceConflicts)}
            hint="Conflicting authoritative citations"
            delta="Needs SME reconciliation"
            icon={ArrowLeftRight}
          />
          <DashboardMetricCard
            label="Resolved Cases"
            value={String(mockMcqSummary.resolvedCases)}
            hint="Closed in last 90 days (mock window)"
            delta="Includes auto-archived"
            icon={CheckCircle2}
          />
        </div>
      </section>

      <McqVerificationFilters
        status={status}
        issueType={issueType}
        reviewer={reviewer}
        search={search}
        onStatusChange={setStatus}
        onIssueTypeChange={setIssueType}
        onReviewerChange={setReviewer}
        onSearchChange={setSearch}
      />

      {actionBanner ? <p className={mockActionBannerClass}>{actionBanner}</p> : null}

      <Card className={cn(moduleCardClass, "overflow-hidden")}>
        <CardHeader
          className={cn(
            moduleCardHeaderBorderClass,
            "flex flex-col gap-4 pb-4 sm:flex-row sm:items-start sm:justify-between"
          )}
        >
          <div className="flex items-start gap-2 min-w-0">
            <ClipboardCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0">
              <CardTitle className="text-lg font-semibold tracking-tight">Verification queue</CardTitle>
              <CardDescription className="text-sm leading-relaxed">
                Human-in-the-loop editorial review — cross-check items against governed sources (mock data).
              </CardDescription>
            </div>
          </div>
          <p className="shrink-0 text-xs text-muted-foreground tabular-nums">
            Showing {filtered.length} of {mockMcqVerificationQueue.length}
          </p>
        </CardHeader>
        <CardContent className="px-0 pb-0 pt-2">
          <div className="overflow-x-auto px-4 sm:px-6">
            <Table>
              <TableHeader>
                <TableRow className={moduleTableHeaderRowClass}>
                  <TableHead className="min-w-[200px]">Question snippet</TableHead>
                  <TableHead className="whitespace-nowrap">Issue type</TableHead>
                  <TableHead className="min-w-[200px]">Evidence summary</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="whitespace-nowrap">Assigned reviewer</TableHead>
                  <TableHead className="whitespace-nowrap">Last updated</TableHead>
                  <TableHead className="w-[120px] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                      No items match your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((row) => (
                    <TableRow
                      key={row.id}
                      className={cn("cursor-pointer", selected?.id === row.id && "bg-muted/40")}
                      onClick={() => setSelected(row)}
                    >
                      <TableCell className="max-w-[280px] align-top">
                        <span className="font-medium leading-snug text-foreground">{row.questionSnippet}</span>
                        <span className="mt-1 block font-mono text-[10px] text-muted-foreground">{row.id}</span>
                      </TableCell>
                      <TableCell className="align-top text-sm text-muted-foreground">{row.issueType}</TableCell>
                      <TableCell className="align-top text-sm leading-relaxed text-muted-foreground">
                        {row.evidenceSummary}
                      </TableCell>
                      <TableCell className="align-top">{statusBadge(row.status)}</TableCell>
                      <TableCell className="align-top text-sm">{row.assignedReviewer}</TableCell>
                      <TableCell className="whitespace-nowrap align-top text-xs text-muted-foreground">
                        {formatDateTime(row.lastUpdated)}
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
                          Open
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <McqVerificationDrawer
        item={selected}
        onClose={() => setSelected(null)}
        onAction={handleDrawerAction}
      />
    </ModuleStack>
  );
}
