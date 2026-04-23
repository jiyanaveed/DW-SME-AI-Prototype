"use client";

import { SlidersHorizontal } from "lucide-react";

import { guidelineMonitoringFilterOptions } from "@/data/mocks/guidelines";
import { moduleFilterBarClass, moduleSelectFieldClass } from "@/lib/module-ui";
import { cn } from "@/lib/utils";

type Props = {
  sourceOptions: { value: string; label: string }[];
  source: string;
  specialty: string;
  severity: string;
  workflowStatus: string;
  changeType: string;
  dateRange: string;
  dualWindow: string;
  onSourceChange: (v: string) => void;
  onSpecialtyChange: (v: string) => void;
  onSeverityChange: (v: string) => void;
  onWorkflowStatusChange: (v: string) => void;
  onChangeTypeChange: (v: string) => void;
  onDateRangeChange: (v: string) => void;
  onDualWindowChange: (v: string) => void;
};

export function GuidelineMonitoringFilters({
  sourceOptions,
  source,
  specialty,
  severity,
  workflowStatus,
  changeType,
  dateRange,
  dualWindow,
  onSourceChange,
  onSpecialtyChange,
  onSeverityChange,
  onWorkflowStatusChange,
  onChangeTypeChange,
  onDateRangeChange,
  onDualWindowChange,
}: Props) {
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
      <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-8 2xl:gap-3">
        <div className="space-y-1">
          <label htmlFor="gm-src" className="text-xs font-medium text-muted-foreground">
            Monitored source
          </label>
          <select
            id="gm-src"
            value={source}
            onChange={(e) => onSourceChange(e.target.value)}
            className={cn(moduleSelectFieldClass)}
          >
            {sourceOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="gm-spec" className="text-xs font-medium text-muted-foreground">
            Topic / specialty
          </label>
          <select
            id="gm-spec"
            value={specialty}
            onChange={(e) => onSpecialtyChange(e.target.value)}
            className={cn(moduleSelectFieldClass)}
          >
            {guidelineMonitoringFilterOptions.specialties.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="gm-sev" className="text-xs font-medium text-muted-foreground">
            Severity
          </label>
          <select
            id="gm-sev"
            value={severity}
            onChange={(e) => onSeverityChange(e.target.value)}
            className={cn(moduleSelectFieldClass)}
          >
            {guidelineMonitoringFilterOptions.severities.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="gm-wf" className="text-xs font-medium text-muted-foreground">
            Workflow status
          </label>
          <select
            id="gm-wf"
            value={workflowStatus}
            onChange={(e) => onWorkflowStatusChange(e.target.value)}
            className={cn(moduleSelectFieldClass)}
          >
            {guidelineMonitoringFilterOptions.workflowStatuses.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="gm-ctype" className="text-xs font-medium text-muted-foreground">
            Change type
          </label>
          <select
            id="gm-ctype"
            value={changeType}
            onChange={(e) => onChangeTypeChange(e.target.value)}
            className={cn(moduleSelectFieldClass)}
          >
            {guidelineMonitoringFilterOptions.changeTypes.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="gm-range" className="text-xs font-medium text-muted-foreground">
            Detected date
          </label>
          <select
            id="gm-range"
            value={dateRange}
            onChange={(e) => onDateRangeChange(e.target.value)}
            className={cn(moduleSelectFieldClass)}
          >
            {guidelineMonitoringFilterOptions.dateRanges.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="gm-dual" className="text-xs font-medium text-muted-foreground">
            1-year dual-guidance
          </label>
          <select
            id="gm-dual"
            value={dualWindow}
            onChange={(e) => onDualWindowChange(e.target.value)}
            className={cn(moduleSelectFieldClass)}
          >
            {guidelineMonitoringFilterOptions.dualWindow.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
