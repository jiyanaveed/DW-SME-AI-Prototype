"use client";

import { useState } from "react";
import Link from "next/link";
import { BookMarked, FileText, Gavel, Loader2, Sparkles } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usePlatformData } from "@/context/platform-data-context";
import {
  mockDefaultQuestion,
  mockFilterOptions,
  type MockAiConsoleOutput,
} from "@/data/mocks/ai-console";
import { moduleCardClass, moduleCardHeaderBorderClass, moduleSelectFieldClass } from "@/lib/module-ui";
import { cn } from "@/lib/utils";

export function AiKnowledgeConsoleView() {
  const { runGovernedQuery, governance } = usePlatformData();

  const [question, setQuestion] = useState(mockDefaultQuestion);
  const [examProgram, setExamProgram] = useState<string>(mockFilterOptions.examPrograms[0]);
  const [course, setCourse] = useState<string>(mockFilterOptions.courses[0]);
  const [module, setModule] = useState<string>(mockFilterOptions.modules[0]);
  const [topic, setTopic] = useState<string>(mockFilterOptions.topics[0]);
  const [sourceType, setSourceType] = useState<string>(mockFilterOptions.sourceTypes[1]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<MockAiConsoleOutput | null>(null);
  const [runCount, setRunCount] = useState(0);

  const handleRun = async () => {
    const q = question.trim();
    if (!q) {
      setError("Enter a clinical or exam-focused question before running retrieval.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const result = await runGovernedQuery({
        question: q,
        examProgram,
        course,
        module,
        topic,
        sourceType,
      });
      setOutput(result);
      setRunCount((c) => c + 1);
    } catch {
      setError("Retrieval failed (mock). Retry.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-5">
      <Card className={cn(moduleCardClass, "xl:col-span-2")}>
        <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-4")}>
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Sparkles className="size-4 text-primary" aria-hidden />
            Query & retrieval filters
          </CardTitle>
          <CardDescription className="text-sm leading-relaxed">
            Governed retrieval — approved sources only; filters narrow context before embedding search.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 px-4 pb-6 sm:px-6">
          <div className="space-y-1.5">
            <label htmlFor="ai-question" className="text-sm font-medium">
              Question
            </label>
            <textarea
              id="ai-question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a clinical or exam-focused question…"
              rows={5}
              disabled={loading}
              className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            />
          </div>

          {error ? (
            <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="filter-exam" className="text-xs font-medium text-muted-foreground">
                Exam program
              </label>
              <select
                id="filter-exam"
                value={examProgram}
                onChange={(e) => setExamProgram(e.target.value)}
                disabled={loading}
                className={cn(moduleSelectFieldClass, "md:min-w-0")}
              >
                {mockFilterOptions.examPrograms.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="filter-course" className="text-xs font-medium text-muted-foreground">
                Course
              </label>
              <select
                id="filter-course"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                disabled={loading}
                className={cn(moduleSelectFieldClass, "md:min-w-0")}
              >
                {mockFilterOptions.courses.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="filter-module" className="text-xs font-medium text-muted-foreground">
                Module
              </label>
              <select
                id="filter-module"
                value={module}
                onChange={(e) => setModule(e.target.value)}
                disabled={loading}
                className={cn(moduleSelectFieldClass, "md:min-w-0")}
              >
                {mockFilterOptions.modules.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="filter-topic" className="text-xs font-medium text-muted-foreground">
                Topic
              </label>
              <select
                id="filter-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                disabled={loading}
                className={cn(moduleSelectFieldClass, "md:min-w-0")}
              >
                {mockFilterOptions.topics.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-source-type" className="text-xs font-medium text-muted-foreground">
              Source type
            </label>
            <select
              id="filter-source-type"
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value)}
              disabled={loading}
              className={cn(moduleSelectFieldClass, "md:min-w-0")}
            >
              {mockFilterOptions.sourceTypes.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
            <div className="flex items-start gap-2">
              <Gavel className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Governance policies</p>
                <p className="text-xs text-muted-foreground">
                  Guideline updates and exam intelligence panels are controlled in Governance Settings (shared session
                  state).
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge variant={governance.guidelineUpdatePolicyEnabled ? "success" : "secondary"}>
                    Guideline updates: {governance.guidelineUpdatePolicyEnabled ? "on" : "off"}
                  </Badge>
                  <Badge variant={governance.examIntelligencePolicyEnabled ? "success" : "secondary"}>
                    Exam intelligence: {governance.examIntelligencePolicyEnabled ? "on" : "off"}
                  </Badge>
                </div>
                <Link
                  href="/governance-settings"
                  className={cn(buttonVariants({ variant: "link", size: "sm" }), "mt-2 h-auto px-0 text-xs")}
                >
                  Edit governance policies →
                </Link>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={handleRun} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  Retrieving…
                </>
              ) : (
                "Run retrieval"
              )}
            </Button>
            <span className="text-xs text-muted-foreground">
              Governed runs: <span className="tabular-nums font-medium text-foreground">{runCount}</span> · local state
              only
            </span>
          </div>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Filters: {examProgram} · {course} · {module} · {topic} · {sourceType}
          </p>
        </CardContent>
      </Card>

      <Card className={cn(moduleCardClass, "xl:col-span-3")}>
        <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-4")}>
          <CardTitle className="text-base font-semibold">Structured output</CardTitle>
          <CardDescription className="text-sm leading-relaxed">
            Citation-first layout — not a chat transcript. Retrieval summary reflects governance tier activation, authority
            weights, and registry-eligible sources (mock).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-8 px-4 pb-6 pt-2 sm:px-6">
          {loading ? (
            <div
              className="rounded-lg border border-dashed border-border bg-muted/20 px-4 py-12 text-center"
              role="status"
              aria-live="polite"
            >
              <Loader2 className="mx-auto size-8 animate-spin text-primary" aria-hidden />
              <p className="mt-4 text-sm font-medium text-foreground">Retrieving from approved sources…</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Applying authority ranking and assembling citations (simulated delay).
              </p>
            </div>
          ) : null}

          {!loading && !output ? (
            <p className="rounded-lg border border-dashed border-border bg-muted/15 px-4 py-8 text-center text-sm text-muted-foreground">
              Run retrieval to populate governed output. Results are written to Query Logs and Dashboard activity
              (session only).
            </p>
          ) : null}

          {!loading && output ? (
            <>
              <section aria-labelledby="sec-retrieval-summary">
                <h3
                  id="sec-retrieval-summary"
                  className="flex items-center gap-2 text-sm font-semibold tracking-tight text-slate-900 dark:text-foreground"
                >
                  <Gavel className="size-4 text-primary" aria-hidden />
                  Retrieval summary
                </h3>
                <div className="mt-3 space-y-3 rounded-lg border border-border bg-muted/30 p-4 text-sm">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Active source categories
                    </p>
                    <p className="mt-1 text-foreground">
                      {output.retrievalSummary.activeSourceCategories.length > 0
                        ? output.retrievalSummary.activeSourceCategories.join(", ")
                        : "—"}
                    </p>
                    {output.retrievalSummary.inactiveSourceCategories.length > 0 ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Inactive tiers (excluded from mock retrieval):{" "}
                        {output.retrievalSummary.inactiveSourceCategories.join(", ")}
                      </p>
                    ) : null}
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Applied authority logic
                    </p>
                    <p className="mt-1 leading-relaxed text-foreground">{output.retrievalSummary.appliedAuthorityLogic}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Filters used</p>
                    <p className="mt-1 text-muted-foreground">{output.retrievalSummary.filtersApplied}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Policy mode</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {output.retrievalSummary.policyModeSummary}
                    </p>
                  </div>
                  {output.retrievalSummary.eligibleSourcesSample.length > 0 ? (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Sources used (mock, governance-filtered)
                      </p>
                      <ul className="mt-2 space-y-1.5">
                        {output.retrievalSummary.eligibleSourcesSample.map((s) => (
                          <li
                            key={`${s.name}-${s.version}`}
                            className="text-xs leading-relaxed text-foreground"
                          >
                            <span className="font-medium">{s.name}</span>{" "}
                            <span className="text-muted-foreground">
                              · {s.category} · v{s.version} · P{s.retrievalPriority}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="text-xs text-amber-800 dark:text-amber-400">
                      No eligible sources under current governance rules — adjust tier toggles or registry status.
                    </p>
                  )}
                </div>
              </section>

              <section aria-labelledby="sec-explanation">
                <h3
                  id="sec-explanation"
                  className="flex items-center gap-2 text-sm font-semibold tracking-tight text-slate-900 dark:text-foreground"
                >
                  <FileText className="size-4 text-primary" aria-hidden />
                  Main Explanation
                </h3>
                <div
                  className={cn(
                    "mt-3 rounded-lg border border-slate-200/90 bg-slate-50/50 p-4 text-sm leading-relaxed shadow-sm dark:border-border dark:bg-muted/20",
                    output.refused ? "text-muted-foreground" : "text-slate-800 dark:text-foreground"
                  )}
                >
                  {output.mainExplanation}
                </div>
                {output.confidence === "moderate" ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Note: Retrieved sources have moderate relevance. Please verify independently.
                  </p>
                ) : null}
              </section>

              {!output.refused ? (
                <section aria-labelledby="sec-citations">
                  <h3
                    id="sec-citations"
                    className="text-sm font-semibold tracking-tight text-slate-900 dark:text-foreground"
                  >
                    Citations
                  </h3>
                  <ol className="mt-3 list-none space-y-2 border-l-2 border-primary/30 pl-4">
                    {output.citations.map((c) => (
                      <li key={c.id} className="text-sm text-muted-foreground">
                        <span className="font-mono text-xs text-primary">[{c.id}]</span>{" "}
                        <Badge variant="outline" className="mr-1 align-middle text-[10px] font-normal">
                          {c.tier}
                        </Badge>{" "}
                        {c.text}
                      </li>
                    ))}
                  </ol>
                </section>
              ) : null}

              {governance.guidelineUpdatePolicyEnabled ? (
                <section aria-labelledby="sec-guideline">
                  <h3
                    id="sec-guideline"
                    className="flex items-center gap-2 text-sm font-semibold tracking-tight text-slate-900 dark:text-foreground"
                  >
                    <BookMarked className="size-4 text-amber-700 dark:text-amber-500/90" aria-hidden />
                    Recent Guideline Update
                  </h3>
                  <div className="mt-3 rounded-lg border border-amber-200/80 bg-amber-50/50 p-4 text-sm dark:border-amber-900/40 dark:bg-amber-950/20">
                    <p className="font-medium text-slate-900 dark:text-foreground">
                      {output.recentGuidelineUpdate.title}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {output.recentGuidelineUpdate.source} · Effective {output.recentGuidelineUpdate.effectiveDate}
                    </p>
                    <p className="mt-3 leading-relaxed text-slate-700 dark:text-muted-foreground">
                      {output.recentGuidelineUpdate.summary}
                    </p>
                  </div>
                </section>
              ) : (
                <p className="rounded-md border border-dashed border-border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                  Guideline update panels are disabled by governance policy. Enable under Governance Settings.
                </p>
              )}

              {governance.examIntelligencePolicyEnabled ? (
                <section aria-labelledby="sec-exam">
                  <h3
                    id="sec-exam"
                    className="flex items-center gap-2 text-sm font-semibold tracking-tight text-slate-900 dark:text-foreground"
                  >
                    <Sparkles className="size-4 text-violet-600 dark:text-violet-400" aria-hidden />
                    Exam Intelligence Notes
                  </h3>
                  <div className="mt-3 rounded-lg border border-violet-200/80 bg-violet-50/40 p-4 text-sm leading-relaxed text-slate-800 dark:border-violet-900/40 dark:bg-violet-950/25 dark:text-muted-foreground">
                    {output.examIntelligenceNotes}
                  </div>
                </section>
              ) : (
                <p className="rounded-md border border-dashed border-border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                  Exam intelligence is disabled by governance policy. Enable under Governance Settings.
                </p>
              )}
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
