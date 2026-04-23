"use client";

import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  mcqIssueTypeFilterOptions,
  mcqReviewerFilterOptions,
  mcqStatusFilterOptions,
} from "@/data/mocks/mcq-verification";
import { moduleFilterBarClass, moduleSelectFieldClass } from "@/lib/module-ui";
import { cn } from "@/lib/utils";

type Props = {
  status: string;
  issueType: string;
  reviewer: string;
  search: string;
  onStatusChange: (v: string) => void;
  onIssueTypeChange: (v: string) => void;
  onReviewerChange: (v: string) => void;
  onSearchChange: (v: string) => void;
};

export function McqVerificationFilters({
  status,
  issueType,
  reviewer,
  search,
  onStatusChange,
  onIssueTypeChange,
  onReviewerChange,
  onSearchChange,
}: Props) {
  return (
    <div className={cn(moduleFilterBarClass)}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1">
          <label htmlFor="mcq-f-status" className="text-xs font-medium text-muted-foreground">
            Status
          </label>
          <select
            id="mcq-f-status"
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className={cn(moduleSelectFieldClass)}
          >
            {mcqStatusFilterOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="mcq-f-issue" className="text-xs font-medium text-muted-foreground">
            Issue type
          </label>
          <select
            id="mcq-f-issue"
            value={issueType}
            onChange={(e) => onIssueTypeChange(e.target.value)}
            className={cn(moduleSelectFieldClass)}
          >
            {mcqIssueTypeFilterOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="mcq-f-rev" className="text-xs font-medium text-muted-foreground">
            Assigned reviewer
          </label>
          <select
            id="mcq-f-rev"
            value={reviewer}
            onChange={(e) => onReviewerChange(e.target.value)}
            className={cn(moduleSelectFieldClass)}
          >
            {mcqReviewerFilterOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1 sm:col-span-2 lg:col-span-1">
          <label htmlFor="mcq-f-search" className="text-xs font-medium text-muted-foreground">
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="mcq-f-search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Question, evidence, ID…"
              className="h-10 pl-9"
              aria-label="Search verification queue"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
