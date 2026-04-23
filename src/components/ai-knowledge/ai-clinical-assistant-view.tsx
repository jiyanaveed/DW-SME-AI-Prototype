"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookMarked,
  ChevronDown,
  ClipboardList,
  GraduationCap,
  Loader2,
  Search,
  Shield,
  Sparkles,
  Stethoscope,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usePlatformData } from "@/context/platform-data-context";
import { mockDefaultQuestion, type GovernedCitation, type MockAiConsoleOutput } from "@/data/mocks/ai-console";
import { structureAnswerForDisplay } from "@/lib/assistant-answer-format";
import { moduleCardClass, moduleCardHeaderBorderClass, moduleSelectFieldClass } from "@/lib/module-ui";
import { cn } from "@/lib/utils";

const sourceTypeOptions = [
  { value: "", label: "All source types" },
  { value: "pdf", label: "PDF" },
  { value: "url", label: "URL" },
  { value: "text", label: "Pasted text" },
] as const;

const authorityTierOptions = ["", "Highest", "High", "Medium", "Low"] as const;
const sourceCategoryOptions = ["", "Guideline Source", "Fact Source (Textbook)", "Internal DW-SME Knowledge"] as const;
const specialtyOptions = ["", "cardiology", "internal_medicine", "endocrinology", "emergency", "family", "neurology"] as const;
const examProgramOptions = ["", "ABIM Internal Medicine", "Royal College (UK)", "USMLE Step 2 CK", "MCCQE Part I"] as const;
const courseOptions = ["", "Core Clinical Medicine", "Cardiovascular block", "Ambulatory care", "Board review intensive"] as const;
const moduleOptions = ["", "CVS — hypertension", "CVS — heart failure", "Endocrine — diabetes", "Renal — CKD"] as const;
const topicOptions = ["", "Hypertension", "Lipid management", "Heart failure", "Type 2 diabetes", "CKD"] as const;

const EXAMPLE_QUESTIONS = [
  "What are first-line antihypertensive options for an uncomplicated adult?",
  "Outline metformin positioning in type 2 diabetes when eGFR is reduced.",
  "How is HFrEF pharmacotherapy typically layered after diagnosis?",
];

function CitationEvidenceRow({ c, index }: { c: GovernedCitation; index: number }) {
  const headline = c.sourceName ?? `Source ${index + 1}`;
  const meta = [c.authorityLevel, c.pageLabel].filter(Boolean).join(" · ");
  const detail = c.text.trim();
  const detailRedundant =
    !detail ||
    detail === headline ||
    (c.sectionTitle && detail === `${c.sectionTitle}${c.pageLabel ? ` · ${c.pageLabel}` : ""}`);
  return (
    <li className="rounded-lg border border-border/70 bg-muted/20 px-3 py-2.5">
      <div className="flex flex-wrap items-start gap-2">
        <span className="font-mono text-[11px] text-muted-foreground">[{index + 1}]</span>
        <Badge variant="outline" className="shrink-0 text-[10px] font-normal">
          {c.tier}
        </Badge>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-medium leading-snug text-foreground">{headline}</p>
          {c.sectionTitle ? (
            <p className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground/90">Section:</span> {c.sectionTitle}
            </p>
          ) : null}
          {meta ? <p className="text-xs text-muted-foreground">{meta}</p> : null}
          {!detailRedundant ? <p className="text-xs leading-relaxed text-muted-foreground">{detail}</p> : null}
        </div>
      </div>
    </li>
  );
}

export function AiClinicalAssistantView() {
  const { runGovernedQuery, governance } = usePlatformData();

  const [question, setQuestion] = useState(mockDefaultQuestion);
  const [examProgram, setExamProgram] = useState<string>("");
  const [course, setCourse] = useState<string>("");
  const [module, setModule] = useState<string>("");
  const [topic, setTopic] = useState<string>("");
  const [sourceType, setSourceType] = useState<"pdf" | "url" | "text" | "">("");
  const [sourceCategory, setSourceCategory] = useState<string>("");
  const [authorityTier, setAuthorityTier] = useState<string>("");
  const [specialty, setSpecialty] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<MockAiConsoleOutput | null>(null);

  const handleAsk = async () => {
    const q = question.trim();
    if (!q) {
      setError("Please enter a clinical or exam-focused question.");
      setOutput(null);
      return;
    }
    setError(null);
    setOutput(null);
    setLoading(true);
    try {
      const result = await runGovernedQuery({
        question: q,
        sourceType,
        sourceCategory: sourceCategory || undefined,
        authorityTier: authorityTier || undefined,
        specialty: specialty || undefined,
        examProgram: examProgram || undefined,
        course: course || undefined,
        module: module || undefined,
        topic: topic || undefined,
        guidelineOnly: sourceCategory === "Guideline Source",
        textbookOnly: sourceCategory === "Fact Source (Textbook)",
      });
      setOutput(result);
    } catch (e) {
      setOutput(null);
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const structured =
    output && !output.refused && output.mainExplanation.trim()
      ? structureAnswerForDisplay(output.mainExplanation)
      : null;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <section aria-labelledby="assistant-ask-heading" className="space-y-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Stethoscope className="size-5 text-deck-cyan shrink-0" aria-hidden />
          <h2 id="assistant-ask-heading" className="text-sm font-semibold tracking-tight text-foreground">
            Ask a question
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Answers use only approved sources in the knowledge base. By default, search is broad across eligible material;
          optional filters narrow scope when you need them.
        </p>

        <label htmlFor="assistant-question" className="sr-only">
          Your question
        </label>
        <textarea
          id="assistant-question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. first-line therapy for hypertension in an adult without pregnancy or compelling indications…"
          rows={5}
          disabled={loading}
          className="w-full resize-y rounded-lg border border-input bg-background px-4 py-3 text-[15px] leading-relaxed shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
        />

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={handleAsk} disabled={loading} className="min-w-[160px]">
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Preparing answer…
              </>
            ) : (
              <>
                <Search className="size-4" aria-hidden />
                Get answer
              </>
            )}
          </Button>
          <span className="text-xs text-muted-foreground">Grounded in retrieved passages, not open-web chat.</span>
        </div>

        <details className="group rounded-lg border border-border/80 bg-muted/15">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-medium text-foreground marker:content-none [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2">
              <ClipboardList className="size-4 text-muted-foreground" aria-hidden />
              Advanced — scope & filters
            </span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-4 border-t border-border/60 px-4 pb-4 pt-3">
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
                  {examProgramOptions.map((o) => (
                    <option key={o} value={o}>
                      {o || "All exam programs"}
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
                  {courseOptions.map((o) => (
                    <option key={o} value={o}>
                      {o || "All courses"}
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
                  {moduleOptions.map((o) => (
                    <option key={o} value={o}>
                      {o || "All modules"}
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
                  {topicOptions.map((o) => (
                    <option key={o} value={o}>
                      {o || "All topics"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="filter-source-type" className="text-xs font-medium text-muted-foreground">
                  Source type
                </label>
                <select
                  id="filter-source-type"
                  value={sourceType}
                  onChange={(e) => setSourceType(e.target.value as "pdf" | "url" | "text" | "")}
                  disabled={loading}
                  className={cn(moduleSelectFieldClass, "md:min-w-0")}
                >
                  {sourceTypeOptions.map((o) => (
                    <option key={o.value || "all"} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="filter-authority" className="text-xs font-medium text-muted-foreground">
                  Authority tier
                </label>
                <select
                  id="filter-authority"
                  value={authorityTier}
                  onChange={(e) => setAuthorityTier(e.target.value)}
                  disabled={loading}
                  className={cn(moduleSelectFieldClass, "md:min-w-0")}
                >
                  {authorityTierOptions.map((o) => (
                    <option key={o || "all"} value={o}>
                      {o || "All authority tiers"}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="filter-category" className="text-xs font-medium text-muted-foreground">
                  Source category
                </label>
                <select
                  id="filter-category"
                  value={sourceCategory}
                  onChange={(e) => setSourceCategory(e.target.value)}
                  disabled={loading}
                  className={cn(moduleSelectFieldClass, "md:min-w-0")}
                >
                  {sourceCategoryOptions.map((o) => (
                    <option key={o || "all"} value={o}>
                      {o || "All categories"}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="filter-specialty" className="text-xs font-medium text-muted-foreground">
                  Specialty tag
                </label>
                <select
                  id="filter-specialty"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  disabled={loading}
                  className={cn(moduleSelectFieldClass, "md:min-w-0")}
                >
                  {specialtyOptions.map((o) => (
                    <option key={o || "all"} value={o}>
                      {o || "All specialties"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-lg border border-border/60 bg-background/40 p-3">
              <div className="flex items-start gap-2">
                <Shield className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0 text-xs text-muted-foreground">
                  <p className="font-medium text-foreground">Source policies</p>
                  <p className="mt-1 leading-relaxed">
                    Guideline and exam addenda in answers follow your governance toggles.{" "}
                    <Link href="/governance-settings" className="text-primary underline-offset-4 hover:underline">
                      Review settings
                    </Link>
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge variant={governance.guidelineUpdatePolicyEnabled ? "success" : "secondary"} className="text-[10px]">
                      Guideline context: {governance.guidelineUpdatePolicyEnabled ? "on" : "off"}
                    </Badge>
                    <Badge variant={governance.examIntelligencePolicyEnabled ? "success" : "secondary"} className="text-[10px]">
                      Exam notes: {governance.examIntelligencePolicyEnabled ? "on" : "off"}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </details>
      </section>

      <section aria-labelledby="assistant-response-heading">
        <div className="mb-3 flex items-center gap-2">
          <GraduationCap className="size-5 text-deck-cyan shrink-0" aria-hidden />
          <h2 id="assistant-response-heading" className="text-sm font-semibold tracking-tight text-foreground">
            Evidence-based answer
          </h2>
        </div>

        <Card className={cn(moduleCardClass, "overflow-hidden")}>
          <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-3")}>
            <CardTitle className="text-base font-semibold">Clinical learning brief</CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              Structured for study — not a free-form chat log. Always verify against primary sources and local protocols.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 px-4 pb-6 pt-2 sm:px-6">
            {loading ? (
              <div
                className="rounded-xl border border-dashed border-border bg-muted/15 px-4 py-14 text-center"
                role="status"
                aria-live="polite"
              >
                <Loader2 className="mx-auto size-9 animate-spin text-deck-cyan" aria-hidden />
                <p className="mt-4 text-sm font-medium text-foreground">Searching approved sources…</p>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Retrieving passages, ranking by relevance and authority, then composing a grounded answer.
                </p>
              </div>
            ) : null}

            {!loading && !output && !error ? (
              <div className="rounded-xl border border-border/60 bg-muted/10 px-4 py-8">
                <p className="text-center text-sm font-medium text-foreground">Try an example question</p>
                <p className="mt-1 text-center text-xs text-muted-foreground">
                  Tap to insert — you can edit before asking.
                </p>
                <ul className="mt-4 flex flex-col gap-2">
                  {EXAMPLE_QUESTIONS.map((q) => (
                    <li key={q}>
                      <button
                        type="button"
                        onClick={() => {
                          setQuestion(q);
                          setError(null);
                        }}
                        className="w-full rounded-lg border border-border/70 bg-background/80 px-3 py-2.5 text-left text-sm leading-snug text-foreground transition-colors hover:border-primary/30 hover:bg-muted/30"
                      >
                        {q}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {!loading && error && !output ? (
              <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-8 text-center">
                <AlertTriangle className="mx-auto size-8 text-destructive" aria-hidden />
                <p className="mt-3 text-sm font-medium text-foreground">We couldn&apos;t complete this request</p>
                <p className="mt-1 text-xs text-muted-foreground">{error}</p>
              </div>
            ) : null}

            {!loading && output?.refused ? (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/5 px-4 py-6">
                <div className="flex gap-2">
                  <Shield className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-500" aria-hidden />
                  <div>
                    <p className="text-sm font-semibold text-foreground">Insufficient evidence in the knowledge base</p>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{output.mainExplanation}</p>
                    <p className="mt-3 text-xs text-muted-foreground">
                      Rephrase your question, broaden the topic, or confirm the material has been ingested for your
                      program.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {!loading && output && !output.refused ? (
              <>
                {output.confidence === "moderate" ? (
                  <div className="flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-950 dark:text-amber-100/90">
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                    <span>Moderate match strength — read the cited passages and confirm before applying clinically.</span>
                  </div>
                ) : null}

                {structured ? (
                  <>
                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Summary</h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-foreground">{structured.summary}</p>
                    </div>

                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Key points</h3>
                      <ul className="mt-2 list-inside list-disc space-y-1.5 text-sm leading-relaxed text-foreground">
                        {structured.keyPoints.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    </div>

                    <details className="rounded-lg border border-border/70 bg-muted/10">
                      <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-foreground marker:content-none [&::-webkit-details-marker]:hidden">
                        Full answer text
                      </summary>
                      <div className="border-t border-border/50 px-3 py-3 text-sm leading-relaxed text-foreground">
                        {structured.fullBody}
                      </div>
                    </details>
                  </>
                ) : (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Answer</h3>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">{output.mainExplanation}</p>
                  </div>
                )}

                {output.citations.length > 0 ? (
                  <div>
                    <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <BookMarked className="size-3.5" aria-hidden />
                      Source evidence
                    </h3>
                    <ol className="mt-3 list-none space-y-2">
                      {output.citations.map((c, i) => (
                        <CitationEvidenceRow key={c.id} c={c} index={i} />
                      ))}
                    </ol>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No source passages were cited for this answer.</p>
                )}

                {governance.guidelineUpdatePolicyEnabled &&
                output.recentGuidelineUpdate.summary &&
                !/^No guideline updates/i.test(output.recentGuidelineUpdate.summary) ? (
                  <div>
                    <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <BookMarked className="size-3.5 text-amber-800 dark:text-amber-500/90" aria-hidden />
                      Guideline note
                    </h3>
                    <div className="mt-2 rounded-lg border border-amber-200/80 bg-amber-50/40 p-3 text-sm dark:border-amber-900/40 dark:bg-amber-950/20">
                      {output.recentGuidelineUpdate.title !== "—" ? (
                        <p className="font-medium text-foreground">{output.recentGuidelineUpdate.title}</p>
                      ) : null}
                      {output.recentGuidelineUpdate.source ? (
                        <p className="text-xs text-muted-foreground">{output.recentGuidelineUpdate.source}</p>
                      ) : null}
                      <p className="mt-2 leading-relaxed text-muted-foreground">{output.recentGuidelineUpdate.summary}</p>
                    </div>
                  </div>
                ) : governance.guidelineUpdatePolicyEnabled ? (
                  <p className="text-xs text-muted-foreground">No guideline addendum for this response.</p>
                ) : null}

                {governance.examIntelligencePolicyEnabled &&
                output.examIntelligenceNotes.trim() &&
                !/^Exam intelligence notes are disabled/i.test(output.examIntelligenceNotes) ? (
                  <div>
                    <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <Sparkles className="size-3.5 text-violet-600 dark:text-violet-400" aria-hidden />
                      Exam & recall relevance
                    </h3>
                    <div className="mt-2 rounded-lg border border-violet-200/70 bg-violet-50/35 p-3 text-sm leading-relaxed text-foreground dark:border-violet-900/40 dark:bg-violet-950/25">
                      {output.examIntelligenceNotes}
                    </div>
                  </div>
                ) : governance.examIntelligencePolicyEnabled ? (
                  <p className="text-xs text-muted-foreground">No exam-style addendum for this response.</p>
                ) : null}

                <details className="rounded-lg border border-border/60 bg-muted/10 text-xs">
                  <summary className="cursor-pointer px-3 py-2 font-medium text-muted-foreground">
                    How this answer was scoped
                  </summary>
                  <div className="space-y-2 border-t border-border/50 px-3 py-3 text-muted-foreground">
                    <p>{output.retrievalSummary.appliedAuthorityLogic}</p>
                    <p>
                      <span className="font-medium text-foreground/90">Filters: </span>
                      {output.retrievalSummary.filtersApplied || "All eligible sources (no optional filters)."}
                    </p>
                    <p>{output.retrievalSummary.policyModeSummary}</p>
                    {output.retrievalSummary.eligibleSourcesSample.length > 0 ? (
                      <ul className="mt-1 list-inside list-disc space-y-0.5">
                        {output.retrievalSummary.eligibleSourcesSample.map((s) => (
                          <li key={`${s.name}-${s.version}`}>
                            {s.name}
                            {s.category ? ` · ${s.category}` : ""}
                            {s.version ? ` · ${s.version}` : ""}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </details>
              </>
            ) : null}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
