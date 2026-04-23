"use client";

import { Gavel } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usePlatformData } from "@/context/platform-data-context";
import { categoryActivationLabels } from "@/lib/governance-retrieval";
import { cn } from "@/lib/utils";

export function GovernanceStatusCard({ className }: { className?: string }) {
  const { governance } = usePlatformData();
  const { active, inactive } = categoryActivationLabels(governance);
  const p = governance.retrievalPolicy;

  return (
    <Card className={cn("border-white/10", className)}>
      <CardHeader className="border-b border-white/10 pb-4">
        <div className="flex items-center gap-2">
          <Gavel className="size-5 text-deck-cyan" aria-hidden />
          <div>
            <CardTitle className="text-lg font-semibold tracking-tight text-foreground">
              Governance control module
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground">
              Tier activation and retrieval posture from Governance Settings (session state).
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-4 text-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-muted/15 px-3 py-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Active tiers</p>
            <p className="mt-1 font-medium text-foreground">{active.length}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{active.join(", ") || "—"}</p>
          </div>
          <div className="rounded-lg border border-border bg-muted/15 px-3 py-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Inactive tiers</p>
            <p className="mt-1 font-medium text-foreground">{inactive.length}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{inactive.join(", ") || "—"}</p>
          </div>
        </div>
        <div className="rounded-lg border border-border px-3 py-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Retrieval mode</p>
          <p className="mt-1 leading-relaxed text-foreground">
            Clinical floor: <span className="font-medium">{p.minTierForClinicalAnswers}</span> · similarity ≥{" "}
            <span className="tabular-nums font-medium">{p.similarityThreshold.toFixed(2)}</span> · max chunks{" "}
            <span className="tabular-nums font-medium">{p.maxChunksTotal}</span>
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Guideline panels: {governance.guidelineUpdatePolicyEnabled ? "on" : "off"} · Exam intelligence:{" "}
            {governance.examIntelligencePolicyEnabled ? "on" : "off"} · Block unapproved:{" "}
            {p.blockUnapprovedSources ? "on" : "off"}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
