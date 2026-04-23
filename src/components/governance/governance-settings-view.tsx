"use client";

import Link from "next/link";
import {
  ArrowDownNarrowWide,
  BookOpen,
  GraduationCap,
  Layers,
  Scale,
  Search,
  Shield,
  ToggleLeft,
} from "lucide-react";

import { SourceActivationPanel } from "@/components/governance/source-activation-panel";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { usePlatformData } from "@/context/platform-data-context";
import { mockHierarchyTiers, mockMinTierOptions } from "@/data/mocks/governance";
import { sourceCategories, type SourceCategory } from "@/data/mocks/sources";
import { moduleCardClass, moduleCardHeaderBorderClass } from "@/lib/module-ui";
import { cn } from "@/lib/utils";

export function GovernanceSettingsView() {
  const { governance, setGovernance, resetGovernance } = usePlatformData();

  const setWeight = (id: string, weight: number) => {
    setGovernance({
      authorityWeights: governance.authorityWeights.map((w) => (w.id === id ? { ...w, weight } : w)),
    });
  };

  const setTierEnabled = (cat: SourceCategory, enabled: boolean) => {
    setGovernance({
      categoryRetrievalEnabled: { ...governance.categoryRetrievalEnabled, [cat]: enabled },
    });
  };

  return (
    <div className="space-y-8">
      <Card className={cn(moduleCardClass)}>
        <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-4")}>
          <div className="flex items-center gap-2">
            <ArrowDownNarrowWide className="size-5 text-primary" aria-hidden />
            <div>
              <CardTitle className="text-base font-semibold">Source hierarchy rules</CardTitle>
              <CardDescription>
                Tie-breaking order when evidence conflicts. Lower rank = higher precedence. Weights below are stored in
                shared session state.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ol className="space-y-4">
            {mockHierarchyTiers.map((tier) => (
              <li
                key={tier.rank}
                className="flex gap-4 rounded-lg border border-slate-200/80 bg-slate-50/50 p-4 dark:border-border dark:bg-muted/20"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {tier.rank}
                </span>
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{tier.category}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{tier.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <Card className={cn(moduleCardClass)}>
        <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-4")}>
          <div className="flex items-center gap-2">
            <Layers className="size-5 text-primary" aria-hidden />
            <div>
              <CardTitle className="text-base font-semibold">Source tier activation (retrieval)</CardTitle>
              <CardDescription>
                Disable a tier to exclude it from governed RAG mock retrieval and AI Knowledge Console summaries (in
                addition to per-source registry status).
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {sourceCategories.map((cat) => (
              <div
                key={cat}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/15 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">{cat}</p>
                  <p className="text-xs text-muted-foreground">Tier eligible for retrieval</p>
                </div>
                <Switch
                  checked={governance.categoryRetrievalEnabled[cat]}
                  onCheckedChange={(v) => setTierEnabled(cat, v)}
                  aria-label={`Toggle ${cat} tier for retrieval`}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className={cn(moduleCardClass)}>
          <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-4")}>
            <div className="flex items-center gap-2">
              <Scale className="size-5 text-primary" aria-hidden />
              <div>
                <CardTitle className="text-base font-semibold">Authority weights</CardTitle>
                <CardDescription>Relative blend for ranking retrieved chunks (session state).</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 px-4 pb-6 sm:px-6">
            {governance.authorityWeights.map((w) => (
              <div key={w.id} className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium">{w.label}</span>
                  <span className="tabular-nums text-muted-foreground">{w.weight}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={w.weight}
                  onChange={(e) => setWeight(w.id, Number(e.target.value))}
                  className={cn(
                    "h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary",
                    "[&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
                  )}
                  aria-label={`Weight for ${w.label}`}
                />
              </div>
            ))}
            <p className="text-xs text-muted-foreground">
              Weights inform scoring when multiple tiers match; hierarchy rules still cap behaviour vs fact.
            </p>
          </CardContent>
        </Card>

        <Card className={cn(moduleCardClass)}>
          <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-4")}>
            <div className="flex items-center gap-2">
              <Search className="size-5 text-primary" aria-hidden />
              <div>
                <CardTitle className="text-base font-semibold">Retrieval policy</CardTitle>
                <CardDescription>Thresholds and guards applied before and after vector search.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 px-4 pb-6 sm:px-6">
            <div className="space-y-1.5">
              <label htmlFor="min-tier" className="text-sm font-medium">
                Minimum authority tier (clinical answers)
              </label>
              <select
                id="min-tier"
                value={governance.retrievalPolicy.minTierForClinicalAnswers}
                onChange={(e) =>
                  setGovernance({
                    retrievalPolicy: {
                      ...governance.retrievalPolicy,
                      minTierForClinicalAnswers: e.target.value,
                    },
                  })
                }
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {mockMinTierOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">
                Chunks below this tier are down-ranked or excluded for clinical stems (simulated).
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="sim-threshold" className="text-sm font-medium">
                  Similarity threshold
                </label>
                <input
                  id="sim-threshold"
                  type="number"
                  min={0.5}
                  max={0.99}
                  step={0.01}
                  value={governance.retrievalPolicy.similarityThreshold}
                  onChange={(e) =>
                    setGovernance({
                      retrievalPolicy: {
                        ...governance.retrievalPolicy,
                        similarityThreshold: Number(e.target.value),
                      },
                    })
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="max-chunks" className="text-sm font-medium">
                  Max chunks total
                </label>
                <input
                  id="max-chunks"
                  type="number"
                  min={4}
                  max={32}
                  step={1}
                  value={governance.retrievalPolicy.maxChunksTotal}
                  onChange={(e) =>
                    setGovernance({
                      retrievalPolicy: {
                        ...governance.retrievalPolicy,
                        maxChunksTotal: Number(e.target.value),
                      },
                    })
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="max-behaviour" className="text-sm font-medium">
                  Max behaviour-tier chunks per answer
                </label>
                <input
                  id="max-behaviour"
                  type="number"
                  min={0}
                  max={8}
                  step={1}
                  value={governance.retrievalPolicy.maxBehaviourChunks}
                  onChange={(e) =>
                    setGovernance({
                      retrievalPolicy: {
                        ...governance.retrievalPolicy,
                        maxBehaviourChunks: Number(e.target.value),
                      },
                    })
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
                />
              </div>
            </div>

            <div className="space-y-4 rounded-lg border border-border bg-muted/20 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium" id="lbl-conflict">
                    Enforce guideline when conflict detected
                  </p>
                  <p className="text-xs text-muted-foreground">Prefer guideline excerpts on disputed facts (mock).</p>
                </div>
                <Switch
                  checked={governance.retrievalPolicy.enforceGuidelineWhenConflict}
                  onCheckedChange={(v) =>
                    setGovernance({
                      retrievalPolicy: { ...governance.retrievalPolicy, enforceGuidelineWhenConflict: v },
                    })
                  }
                  aria-labelledby="lbl-conflict"
                />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                <div>
                  <p className="text-sm font-medium" id="lbl-block">
                    Block unapproved sources
                  </p>
                  <p className="text-xs text-muted-foreground">Indexed / stale only when enabled (mock).</p>
                </div>
                <Switch
                  checked={governance.retrievalPolicy.blockUnapprovedSources}
                  onCheckedChange={(v) =>
                    setGovernance({
                      retrievalPolicy: { ...governance.retrievalPolicy, blockUnapprovedSources: v },
                    })
                  }
                  aria-labelledby="lbl-block"
                />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                <div>
                  <p className="text-sm font-medium" id="lbl-version">
                    Version-aware guideline matching
                  </p>
                  <p className="text-xs text-muted-foreground">Match ingested snapshot to declared version.</p>
                </div>
                <Switch
                  checked={governance.retrievalPolicy.versionAwareGuidelines}
                  onCheckedChange={(v) =>
                    setGovernance({
                      retrievalPolicy: { ...governance.retrievalPolicy, versionAwareGuidelines: v },
                    })
                  }
                  aria-labelledby="lbl-version"
                />
              </div>
            </div>

            <div className="space-y-4 rounded-lg border border-border bg-muted/20 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-start gap-2">
                  <BookOpen className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  <div>
                    <p className="text-sm font-medium" id="lbl-guideline-policy">
                      Guideline update policy
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Surfaces guideline delta context in AI Knowledge Console outputs.
                    </p>
                  </div>
                </div>
                <Switch
                  checked={governance.guidelineUpdatePolicyEnabled}
                  onCheckedChange={(v) => setGovernance({ guidelineUpdatePolicyEnabled: v })}
                  aria-labelledby="lbl-guideline-policy"
                />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                <div className="flex items-start gap-2">
                  <GraduationCap className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  <div>
                    <p className="text-sm font-medium" id="lbl-exam-policy">
                      Exam intelligence mode policy
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Controls high-yield exam commentary panels in governed outputs.
                    </p>
                  </div>
                </div>
                <Switch
                  checked={governance.examIntelligencePolicyEnabled}
                  onCheckedChange={(v) => setGovernance({ examIntelligencePolicyEnabled: v })}
                  aria-labelledby="lbl-exam-policy"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                onClick={() => resetGovernance()}
              >
                Reset governance to defaults
              </button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <div className="mb-2 flex items-center gap-2">
            <ToggleLeft className="size-5 text-primary" aria-hidden />
            <h2 className="text-base font-semibold">Activation controls</h2>
          </div>
          <SourceActivationPanel />
        </div>

        <Card className={cn(moduleCardClass, "lg:col-span-2")}>
          <CardHeader className={cn(moduleCardHeaderBorderClass, "pb-4")}>
            <div className="flex items-center gap-2">
              <Layers className="size-5 text-primary" aria-hidden />
              <div>
                <CardTitle className="text-base font-semibold">Audit & oversight</CardTitle>
                <CardDescription>Cross-link to governed query history (mock navigation).</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3 px-4 pb-6 sm:px-6">
            <p className="text-sm text-muted-foreground">
              Review Query Logs alongside governance events for human oversight readiness.
            </p>
            <Link href="/query-logs" className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}>
              Open query logs
            </Link>
          </CardContent>
        </Card>
      </div>

      <p className="flex items-start gap-2 rounded-lg border border-dashed border-border bg-muted/15 px-4 py-3 text-xs text-muted-foreground">
        <Shield className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        <span>
          Prototype: governance and registry state are shared in this browser session only. Production would persist
          policies in PostgreSQL, enforce server-side, and emit audit events on change.
        </span>
      </p>
    </div>
  );
}
