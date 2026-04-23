import { Brain, PieChart, Shuffle, TrendingUp, type LucideIcon } from "lucide-react";

import { DashboardMetricCard } from "@/components/dashboard/dashboard-metric-card";
import { ModuleStack } from "@/components/layout/module-stack";
import { ExamDatasetsTable } from "@/components/exam-intelligence/exam-datasets-table";
import { ExamIntelligenceFilters } from "@/components/exam-intelligence/exam-intelligence-filters";
import { RecallTrendChart } from "@/components/exam-intelligence/recall-trend-chart";
import { TopicDistributionChart } from "@/components/exam-intelligence/topic-distribution-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  mockDistractorLogicExamples,
  mockDifficultyInsights,
  mockExamSummaryMetrics,
  mockHighFrequencyRecallTopics,
  type ExamSummaryMetricId,
} from "@/data/mocks/exam-intelligence";
import { moduleCardClass, moduleCardHeaderBorderClass } from "@/lib/module-ui";
import { cn } from "@/lib/utils";

const SUMMARY_ICONS: Record<ExamSummaryMetricId, LucideIcon> = {
  recall: TrendingUp,
  topic: PieChart,
  difficulty: Brain,
  distractor: Shuffle,
};

const difficultySegmentClass = [
  "bg-primary",
  "bg-primary/75",
  "bg-primary/55",
  "bg-slate-400/70 dark:bg-muted-foreground/50",
];

export function ExamIntelligenceView() {
  return (
    <ModuleStack>
      <section aria-labelledby="ei-summary-heading">
        <h2 id="ei-summary-heading" className="sr-only">
          Summary metrics
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {mockExamSummaryMetrics.map((m) => (
            <DashboardMetricCard
              key={m.id}
              label={m.label}
              value={m.value}
              hint={m.hint}
              delta={m.delta}
              icon={SUMMARY_ICONS[m.id]}
            />
          ))}
        </div>
      </section>

      <ExamIntelligenceFilters />

      <section className="flex flex-col gap-6" aria-labelledby="ei-charts-heading">
        <h2 id="ei-charts-heading" className="sr-only">
          Analytics charts
        </h2>

        <Card className={cn(moduleCardClass, "overflow-hidden")}>
          <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-4")}>
            <CardTitle className="text-lg font-semibold tracking-tight">Recall trends over time</CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              Mock retrieval-aligned recall index by week — Phase-2 signal for longitudinal cohorts (not live data).
            </CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-6 pt-2 sm:px-6">
            <div className="min-h-[200px] sm:min-h-[220px]">
              <RecallTrendChart />
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className={cn(moduleCardClass, "overflow-hidden")}>
            <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-4")}>
              <CardTitle className="text-base font-semibold tracking-tight">Topic distribution</CardTitle>
              <CardDescription className="text-sm leading-relaxed">
                Share of tagged items across exam areas (mock mix).
              </CardDescription>
            </CardHeader>
            <CardContent className="px-4 pb-6 pt-2 sm:px-6">
              <TopicDistributionChart />
            </CardContent>
          </Card>

          <Card className={cn(moduleCardClass, "overflow-hidden")}>
            <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-4")}>
              <CardTitle className="text-base font-semibold tracking-tight">Difficulty pattern insights</CardTitle>
              <CardDescription className="text-sm leading-relaxed">
                Calibrated stem mix vs blueprint expectations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-4 pb-6 pt-2 sm:px-6">
              <div className="flex h-4 overflow-hidden rounded-full bg-muted">
                {mockDifficultyInsights.map((d, i) => {
                  const n = mockDifficultyInsights.length;
                  return (
                    <div
                      key={d.band}
                      className={cn(
                        "min-w-0",
                        difficultySegmentClass[i % difficultySegmentClass.length],
                        i === 0 && "rounded-l-full",
                        i === n - 1 && "rounded-r-full"
                      )}
                      style={{ width: `${d.pct}%` }}
                      title={`${d.band}: ${d.pct}%`}
                    />
                  );
                })}
              </div>
              <ul className="space-y-3">
                {mockDifficultyInsights.map((d) => (
                  <li key={d.band} className="flex gap-3 text-sm">
                    <span className="w-10 shrink-0 tabular-nums font-medium text-foreground">{d.pct}%</span>
                    <div>
                      <p className="font-medium text-foreground">{d.band}</p>
                      <p className="text-xs leading-relaxed text-muted-foreground">{d.note}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className={cn(moduleCardClass, "overflow-hidden")}>
            <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-4")}>
              <CardTitle className="text-base font-semibold tracking-tight">Common distractor logic</CardTitle>
              <CardDescription className="text-sm leading-relaxed">
                Patterns surfaced for SME review — not automated grading.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 px-4 pb-6 pt-2 sm:px-6">
              {mockDistractorLogicExamples.map((ex) => (
                <div
                  key={ex.title}
                  className="rounded-lg border border-border bg-muted/15 px-4 py-3 text-sm leading-relaxed"
                >
                  <p className="font-medium text-foreground">{ex.title}</p>
                  <p className="mt-1 text-muted-foreground">{ex.detail}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className={cn(moduleCardClass, "overflow-hidden")}>
            <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-4")}>
              <CardTitle className="text-base font-semibold tracking-tight">High-frequency recall topics</CardTitle>
              <CardDescription className="text-sm leading-relaxed">
                Mention-weighted from governed item bank metadata (mock).
              </CardDescription>
            </CardHeader>
            <CardContent className="px-4 pb-6 pt-2 sm:px-6">
              <ol className="space-y-3">
                {mockHighFrequencyRecallTopics.map((t, i) => (
                  <li
                    key={t.topic}
                    className="flex items-baseline justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0"
                  >
                    <span className="text-sm font-medium text-foreground">
                      <span className="mr-2 tabular-nums text-muted-foreground">{i + 1}.</span>
                      {t.topic}
                    </span>
                    <span className="shrink-0 tabular-nums text-xs text-muted-foreground">{t.mentions} ref.</span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </section>

      <Card className={cn(moduleCardClass, "overflow-hidden")}>
        <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-4")}>
          <CardTitle className="text-lg font-semibold tracking-tight">Exam intelligence datasets</CardTitle>
          <CardDescription className="text-sm leading-relaxed">
            Registered corpora feeding analytics — governance applies to production ingestion (mock table).
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0 pt-2">
          <ExamDatasetsTable />
        </CardContent>
      </Card>
    </ModuleStack>
  );
}
