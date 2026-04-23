"use client";

import { useMemo, type ReactNode } from "react";

import { AIBriefingPanel } from "@/components/command-deck/ai-briefing-panel";
import { CommandDeckBottomInsights } from "@/components/command-deck/command-deck-bottom-insights";
import { MissionStatusBar } from "@/components/command-deck/mission-status-bar";
import { CommandCoreHeroV2, type CommandCoreHeroV2Props } from "@/components/dashboard/command-core-hero-v2";
import { ActivityPanel } from "@/components/dashboard/activity-panel";
import { RecentQueriesCard } from "@/components/dashboard/recent-queries-card";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAppUi } from "@/context/app-ui-context";
import { usePlatformData } from "@/context/platform-data-context";
import { buildHubAgentModules, getMonolithHubLabel } from "@/config/dashboard-hub";
import { getRoleDashboardCopy } from "@/lib/app-ui-config";
import type { DashboardKpiId, MockDashboardKpi } from "@/data/mocks/dashboard";
import type { MockActivity } from "@/data/mocks/dashboard";

function kpiMap(kpis: MockDashboardKpi[]) {
  return Object.fromEntries(kpis.map((k) => [k.id, k])) as Record<DashboardKpiId, MockDashboardKpi>;
}

function SuperAdminRoadmapCard() {
  return (
    <Card className="border-border/70 bg-card/50">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Roadmap & future modules</CardTitle>
        <CardDescription className="text-xs">
          Placeholder list for executive review — not a delivery commitment.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>Policy packs across cohorts · enterprise audit exports · subscription & entitlements UI.</p>
        <ul className="list-inside list-disc space-y-1 text-[13px]">
          <li>Cross-tenant governance snapshots</li>
          <li>Automated compliance reporting</li>
          <li>Deep integration with program LMS (future)</li>
        </ul>
      </CardContent>
    </Card>
  );
}

function KpiTelemetryPanel({
  k,
  title,
  lead,
  badge,
  children,
}: {
  k: Record<DashboardKpiId, MockDashboardKpi>;
  title: string;
  lead: string;
  badge: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5 backdrop-blur-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-foreground">{title}</h2>
          <p className="text-xs text-muted-foreground">{lead}</p>
        </div>
        <span className="shrink-0 rounded-full bg-deck-cyan/15 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-deck-cyan">
          {badge}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border/50 bg-background/50 p-3">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Governed queries (sample)</p>
          <p className="text-lg font-semibold text-foreground">{k.queriesToday?.value ?? "—"}</p>
          <p className="text-[11px] text-muted-foreground">{k.queriesToday?.delta ?? ""}</p>
        </div>
        <div className="rounded-xl border border-border/50 bg-background/50 p-3">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Active sources (sample)</p>
          <p className="text-lg font-semibold text-foreground">{k.activeSources?.value ?? "—"}</p>
          <p className="text-[11px] text-muted-foreground">{k.activeSources?.hint ?? ""}</p>
        </div>
        <div className="rounded-xl border border-border/50 bg-background/50 p-3">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">MCQ verification queue</p>
          <p className="text-lg font-semibold text-foreground">{k.verificationQueue?.value ?? "—"}</p>
          <p className="text-[11px] text-muted-foreground">{k.verificationQueue?.hint ?? ""}</p>
        </div>
        <div className="rounded-xl border border-border/50 bg-background/50 p-3">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Guideline alerts</p>
          <p className="text-lg font-semibold text-foreground">{k.guidelineAlerts?.value ?? "—"}</p>
          <p className="text-[11px] text-muted-foreground">{k.guidelineAlerts?.hint ?? ""}</p>
        </div>
      </div>

      {children}
    </div>
  );
}

function TutorTeachingSnapshot({ k }: { k: Record<DashboardKpiId, MockDashboardKpi> }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5 backdrop-blur-sm">
      <div className="mb-4">
        <h2 className="text-sm font-semibold tracking-tight text-foreground">Teaching & review snapshot</h2>
        <p className="text-xs text-muted-foreground">
          What needs attention before your next session — sample queue values, not live LMS data.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border/50 bg-background/50 p-3">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">MCQ items awaiting review</p>
          <p className="text-lg font-semibold text-foreground">{k.verificationQueue?.value ?? "—"}</p>
          <p className="text-[11px] text-muted-foreground">{k.verificationQueue?.hint ?? ""}</p>
        </div>
        <div className="rounded-xl border border-border/50 bg-background/50 p-3">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Guideline deltas (sample)</p>
          <p className="text-lg font-semibold text-foreground">{k.guidelineAlerts?.value ?? "—"}</p>
          <p className="text-[11px] text-muted-foreground">{k.guidelineAlerts?.hint ?? ""}</p>
        </div>
        <div className="rounded-xl border border-border/50 bg-background/50 p-3 sm:col-span-2">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Cohort topic signal (placeholder)</p>
          <p className="text-sm text-foreground">
            Renal acid–base cases are over-represented in recent learner queries — consider a targeted review session
            (illustrative).
          </p>
        </div>
      </div>
      <CommandDeckBottomInsights className="mt-5 border-t border-border/40 pt-4" />
    </div>
  );
}

const tutorActivityFilter: MockActivity["type"][] = ["query", "verification", "guideline"];

export function DashboardHome() {
  const { dashboardKpis, activity, queryLogs } = usePlatformData();
  const { role } = useAppUi();
  const k = kpiMap(dashboardKpis);
  const copy = getRoleDashboardCopy(role);

  const hubModules = useMemo(() => buildHubAgentModules(role, k), [role, k]);

  const hubMode = useMemo((): NonNullable<CommandCoreHeroV2Props["hubMode"]> => {
    switch (role) {
      case "student":
        return "learning";
      case "tutor":
        return "teaching";
      case "admin":
        return "knowledge";
      case "superAdmin":
        return "governance";
      default:
        return "learning";
    }
  }, [role]);

  const heroTone = role === "student" ? "learning" : "operations";

  return (
    <div className="relative z-10 mx-auto max-w-7xl space-y-8">
      <header className="border-b border-border/80 px-[28px] pb-[20px] pt-[28px]">
        <PageHeader title={copy.pageTitle} description={copy.pageHeaderDescription} />
      </header>

      <CommandCoreHeroV2
        eyebrow={copy.heroEyebrow}
        title={copy.heroTitle}
        lead={copy.heroLead}
        agentModules={hubModules}
        heroTone={heroTone}
        hubLabel={getMonolithHubLabel(role)}
        hubMode={hubMode}
      />

      <MissionStatusBar
        variant={role === "student" ? "learning" : role === "tutor" ? "tutor" : "full"}
      />

      {role === "student" ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_minmax(21rem,24rem)] xl:gap-8">
          <CommandDeckBottomInsights className="deck-panel p-4" />
          <AIBriefingPanel className="w-full shrink-0" variant="student" />
        </div>
      ) : null}

      {role === "tutor" ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_minmax(21rem,24rem)] xl:gap-8">
          <TutorTeachingSnapshot k={k} />
          <AIBriefingPanel className="w-full shrink-0" variant="tutor" />
        </div>
      ) : null}

      {role === "admin" || role === "superAdmin" ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_minmax(21rem,24rem)] xl:gap-8">
          <div className="space-y-4">
            <KpiTelemetryPanel
              k={k}
              title={copy.kpiPanelTitle}
              lead={copy.kpiPanelLead}
              badge={role === "superAdmin" ? "Oversight" : "Operations"}
            >
              {role === "superAdmin" ? <SuperAdminRoadmapCard /> : null}
              <CommandDeckBottomInsights className="mt-5 border-t border-border/40 pt-4" />
            </KpiTelemetryPanel>
          </div>
          <AIBriefingPanel className="w-full shrink-0" variant="full" />
        </div>
      ) : null}

      <section aria-labelledby="telemetry-heading" className="space-y-3">
        <div className="flex flex-col gap-1 border-b border-border/80 pb-3">
          <h2 id="telemetry-heading" className="text-sm font-semibold tracking-tight text-foreground">
            {copy.telemetryTitle}
          </h2>
          <p className="text-xs text-muted-foreground">{copy.telemetryLead}</p>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          {role === "student" ? (
            <ActivityPanel
              items={activity}
              filterTypes={["query"]}
              title="Recent assistant activity"
              description="Governed queries from this workspace (sample timeline — not a full EHR audit)."
            />
          ) : role === "tutor" ? (
            <ActivityPanel
              items={activity}
              filterTypes={tutorActivityFilter}
              title="Teaching-relevant activity"
              description="Queries, verification, and guideline events that may need instructional follow-up (sample)."
            />
          ) : (
            <ActivityPanel
              items={activity}
              title="Platform activity stream"
              description="Queries, ingestion, governance, verification, and guideline events (sample)."
            />
          )}
          {role === "student" ? (
            <RecentQueriesCard
              logs={queryLogs}
              title="Recent study questions"
              description="Same governed query list as Query Logs where you have access — local prototype state."
            />
          ) : (
            <RecentQueriesCard
              logs={queryLogs}
              title={role === "tutor" ? "Recent learner queries (sample)" : "Query audit trail (sample)"}
              description={
                role === "tutor"
                  ? "Newest governed queries — use alongside MCQ review (prototype)."
                  : "Newest governed queries — aligns with Query Logs module when enabled."
              }
            />
          )}
        </div>
      </section>

      <p className="text-center text-[11px] text-muted-foreground/90">
        Authority order for retrieval: Fact sources → Guidelines → Internal DW-SME → Behaviour training (behaviour cannot
        override facts).
      </p>
    </div>
  );
}
