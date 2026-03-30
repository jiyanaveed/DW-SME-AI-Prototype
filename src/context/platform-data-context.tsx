"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import type { MockIngestionJob } from "@/data/mocks/ingestion-jobs";
import { mockIngestionJobs } from "@/data/mocks/ingestion-jobs";
import type { MockSourceRow } from "@/data/mocks/sources";
import { mockSources } from "@/data/mocks/sources";
import { mockActivity, mockDashboardKpis, type MockActivity, type MockDashboardKpi } from "@/data/mocks/dashboard";
import type { MockAiConsoleOutput } from "@/data/mocks/ai-console";
import type { SourceCategory } from "@/data/mocks/sources";
import type { MockQueryLog } from "@/data/mocks/query-logs";
import { mockQueryLogs } from "@/data/mocks/query-logs";
import { cloneDefaultGovernance, type GovernanceState } from "@/data/mocks/governance";
import {
  BASE_QUERIES_TODAY,
  buildQueryLogFromRun,
  type GovernedQueryInput,
} from "@/lib/governed-query";
import { listEligibleSources } from "@/lib/governance-retrieval";
import type { IngestionSubmissionPayload } from "@/lib/map-ingestion-submission";
import { buildJobFromSubmission, buildSourceFromSubmission, newClientId } from "@/lib/map-ingestion-submission";

type PlatformDataContextValue = {
  sources: MockSourceRow[];
  ingestionJobs: MockIngestionJob[];
  queryLogs: MockQueryLog[];
  activity: MockActivity[];
  governance: GovernanceState;
  dashboardKpis: MockDashboardKpi[];
  setGovernance: (patch: Partial<GovernanceState>) => void;
  resetGovernance: () => void;
  updateSource: (id: string, patch: Partial<MockSourceRow>) => void;
  addIngestionSubmission: (payload: IngestionSubmissionPayload) => void;
  toggleSourceActive: (id: string) => void;
  runGovernedQuery: (input: GovernedQueryInput) => Promise<MockAiConsoleOutput>;
};

const PlatformDataContext = createContext<PlatformDataContextValue | null>(null);

const QUERY_API_URL = "http://localhost:3001/query";

/** Maps POST /query JSON to MockAiConsoleOutput until the console UI is refactored. */
function mapBackendQueryToMockOutput(data: Record<string, unknown>): MockAiConsoleOutput {
  const answer = typeof data.answer === "string" ? data.answer : "";
  const confidence = typeof data.confidence === "string" ? data.confidence : undefined;
  const refused = data.refused === true;

  const citationsRaw = Array.isArray(data.citations) ? data.citations : [];
  const citations = citationsRaw.flatMap((entry, index) => {
    const row = entry as Record<string, unknown>;
    const source = typeof row.source === "string" ? row.source.trim() : "";
    const chapter = typeof row.chapter === "string" ? row.chapter.trim() : "";
    const pageRaw = row.page;
    const page =
      typeof pageRaw === "string" && pageRaw.trim()
        ? pageRaw.trim()
        : typeof pageRaw === "number"
          ? String(pageRaw)
          : "";
    if (!source || !chapter || !page) {
      return [];
    }
    return [{
      id: `c-${index + 1}`,
      text: `Source: ${source} — ${chapter}, p.${page}`,
      /** Backend has no tier yet; placeholder until API sends authority/tier per citation. */
      tier: "Guideline" as SourceCategory,
    }];
  });

  const guideline_updates = Array.isArray(data.guideline_updates)
    ? data.guideline_updates.filter((x): x is string => typeof x === "string")
    : [];

  const exam_notes = Array.isArray(data.exam_notes)
    ? data.exam_notes.filter((x): x is string => typeof x === "string")
    : [];

  const rs = data.retrieval_summary;
  let filtersApplied = "";
  if (rs && typeof rs === "object" && !Array.isArray(rs)) {
    const o = rs as Record<string, unknown>;
    const parts: string[] = [];
    if (typeof o.retrieved_count === "number") parts.push(`retrieved: ${o.retrieved_count}`);
    if (typeof o.used_count === "number") parts.push(`used: ${o.used_count}`);
    if (typeof o.mode === "string") parts.push(`mode: ${o.mode}`);
    filtersApplied = parts.join(" · ");
  }

  const recentGuidelineUpdate =
    guideline_updates.length > 0
      ? {
          title: "Guideline Update",
          source: "Backend",
          effectiveDate: "",
          summary: guideline_updates[0]!,
        }
      : {
          title: "—",
          source: "",
          effectiveDate: "",
          summary: "No guideline updates in this response.",
        };

  return {
    mainExplanation: answer,
    citations,
    confidence,
    refused,
    recentGuidelineUpdate,
    examIntelligenceNotes: exam_notes.join("\n"),
    retrievalSummary: {
      activeSourceCategories: [],
      inactiveSourceCategories: [],
      appliedAuthorityLogic: "Vector RAG",
      filtersApplied,
      policyModeSummary: "",
      eligibleSourcesSample: [],
    },
  };
}

function computeDashboardKpis(
  sources: MockSourceRow[],
  jobs: MockIngestionJob[],
  sessionQueryCount: number
): MockDashboardKpi[] {
  const activeCount = sources.filter((s) => s.status === "active").length;
  const pendingPipeline = jobs.filter((j) => j.status === "queued" || j.status === "processing").length;

  return mockDashboardKpis.map((k) => {
    if (k.id === "activeSources") {
      return { ...k, value: String(activeCount) };
    }
    if (k.id === "pendingIngestion") {
      return { ...k, value: String(pendingPipeline) };
    }
    if (k.id === "queriesToday") {
      return {
        ...k,
        value: String(BASE_QUERIES_TODAY + sessionQueryCount),
        delta: sessionQueryCount > 0 ? `+${sessionQueryCount} governed query${sessionQueryCount === 1 ? "" : "ies"} this session` : k.delta,
      };
    }
    return k;
  });
}

export function PlatformDataProvider({ children }: { children: ReactNode }) {
  const [sources, setSources] = useState<MockSourceRow[]>(() => [...mockSources]);
  const [ingestionJobs, setIngestionJobs] = useState<MockIngestionJob[]>(() => [...mockIngestionJobs]);
  const [queryLogs, setQueryLogs] = useState<MockQueryLog[]>(() => [...mockQueryLogs]);
  const [sessionQueryCount, setSessionQueryCount] = useState(0);
  const [activity, setActivity] = useState<MockActivity[]>(() => [...mockActivity]);
  const [governance, setGovernanceState] = useState<GovernanceState>(() => cloneDefaultGovernance());

  const dashboardKpis = useMemo(
    () => computeDashboardKpis(sources, ingestionJobs, sessionQueryCount),
    [sources, ingestionJobs, sessionQueryCount]
  );

  const setGovernance = useCallback((patch: Partial<GovernanceState>) => {
    setGovernanceState((prev) => ({
      ...prev,
      ...patch,
      categoryRetrievalEnabled: patch.categoryRetrievalEnabled
        ? { ...prev.categoryRetrievalEnabled, ...patch.categoryRetrievalEnabled }
        : prev.categoryRetrievalEnabled,
      authorityWeights:
        patch.authorityWeights !== undefined ? patch.authorityWeights.map((w) => ({ ...w })) : prev.authorityWeights,
      retrievalPolicy:
        patch.retrievalPolicy !== undefined
          ? { ...prev.retrievalPolicy, ...patch.retrievalPolicy }
          : prev.retrievalPolicy,
    }));
  }, []);

  const resetGovernance = useCallback(() => {
    setGovernanceState(cloneDefaultGovernance());
  }, []);

  const updateSource = useCallback((id: string, patch: Partial<MockSourceRow>) => {
    setSources((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }, []);

  const addIngestionSubmission = useCallback((payload: IngestionSubmissionPayload) => {
    const sourceId = newClientId("src");
    const jobId = newClientId("job");
    const updatedAt = new Date().toISOString();

    const newSource = buildSourceFromSubmission(payload, sourceId);
    const newJob = buildJobFromSubmission(payload, jobId, updatedAt);

    setSources((prev) => [newSource, ...prev]);
    setIngestionJobs((prev) => [newJob, ...prev]);

    const title = newSource.name;
    setActivity((prev) => [
      {
        id: newClientId("a"),
        timeLabel: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
        title: "Ingestion queued",
        detail: `${title} — ${newJob.category}; authority ${payload.authority}. Job ${newJob.id}.`,
        type: "ingest",
      },
      ...prev,
    ]);
  }, []);

  const toggleSourceActive = useCallback((id: string) => {
    setSources((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, status: s.status === "active" ? "inactive" : "active" } : s
      )
    );
  }, []);

  const runGovernedQuery = useCallback(async (input: GovernedQueryInput): Promise<MockAiConsoleOutput> => {
    const response = await fetch(QUERY_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query_text: input.question,
        category: input.topic || undefined,
      }),
    });

    let data: Record<string, unknown>;
    try {
      data = (await response.json()) as Record<string, unknown>;
    } catch {
      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }
      throw new Error("Invalid JSON response from query API");
    }

    if (!response.ok) {
      const msg = typeof data.error === "string" ? data.error : `Request failed (${response.status})`;
      throw new Error(msg);
    }

    const output = mapBackendQueryToMockOutput(data);
    const eligible = listEligibleSources(sources, governance);
    const log = buildQueryLogFromRun(input, output, governance, eligible);
    setQueryLogs((prev) => [log, ...prev]);
    setSessionQueryCount((c) => c + 1);
    const preview = log.queryText.length > 110 ? `${log.queryText.slice(0, 110)}…` : log.queryText;
    setActivity((prev) => [
      {
        id: newClientId("a"),
        timeLabel: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
        title: "Governed RAG query completed",
        detail: `${preview} · ${log.detail.citationCount} citations · governance: ${governance.retrievalPolicy.minTierForClinicalAnswers} floor`,
        type: "query",
      },
      ...prev,
    ]);
    return output;
  }, [governance, sources]);

  const value = useMemo<PlatformDataContextValue>(
    () => ({
      sources,
      ingestionJobs,
      queryLogs,
      activity,
      governance,
      dashboardKpis,
      setGovernance,
      resetGovernance,
      updateSource,
      addIngestionSubmission,
      toggleSourceActive,
      runGovernedQuery,
    }),
    [
      sources,
      ingestionJobs,
      queryLogs,
      activity,
      governance,
      dashboardKpis,
      setGovernance,
      resetGovernance,
      updateSource,
      addIngestionSubmission,
      toggleSourceActive,
      runGovernedQuery,
    ]
  );

  return <PlatformDataContext.Provider value={value}>{children}</PlatformDataContext.Provider>;
}

export function usePlatformData(): PlatformDataContextValue {
  const ctx = useContext(PlatformDataContext);
  if (!ctx) {
    throw new Error("usePlatformData must be used within PlatformDataProvider");
  }
  return ctx;
}
