"use client";

import { SlidersHorizontal } from "lucide-react";

import { mockExamFilterOptions } from "@/data/mocks/exam-intelligence";
import { moduleFilterBarClass, moduleSelectFieldClass } from "@/lib/module-ui";
import { cn } from "@/lib/utils";

export function ExamIntelligenceFilters() {
  return (
    <div
      className={cn(
        moduleFilterBarClass,
        "flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between"
      )}
    >
      <div className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-foreground">
        <SlidersHorizontal className="size-4 shrink-0 text-primary" aria-hidden />
        Filters
      </div>
      <div className="grid w-full grid-cols-1 gap-3 sm:max-w-none sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        <div className="space-y-1">
          <label htmlFor="ei-exam" className="text-xs font-medium text-muted-foreground">
            Exam program
          </label>
          <select id="ei-exam" className={cn(moduleSelectFieldClass)} defaultValue={mockExamFilterOptions.examPrograms[0]}>
            {mockExamFilterOptions.examPrograms.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="ei-subject" className="text-xs font-medium text-muted-foreground">
            Subject
          </label>
          <select id="ei-subject" className={cn(moduleSelectFieldClass)} defaultValue={mockExamFilterOptions.subjects[0]}>
            {mockExamFilterOptions.subjects.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1 sm:col-span-2 lg:col-span-1">
          <label htmlFor="ei-range" className="text-xs font-medium text-muted-foreground">
            Time range
          </label>
          <select id="ei-range" className={cn(moduleSelectFieldClass)} defaultValue={mockExamFilterOptions.timeRanges[2]}>
            {mockExamFilterOptions.timeRanges.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
