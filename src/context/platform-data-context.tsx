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
import { stripModerateRelevanceNote } from "@/lib/assistant-answer-format";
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

const QUERY_API_URL = process.env.NEXT_PUBLIC_QUERY_API_URL?.trim() || "/query";

function mapAuthorityToTier(authority: string): SourceCategory {
  const a = authority.toLowerCase();
  if (a.includes("highest") || a.includes("high")) return "Guideline";
  if (a.includes("fact") || a.includes("medium")) return "Fact";
  if (a.includes("internal")) return "Internal DW-SME";
  if (a.includes("behav")) return "Behaviour";
  return "Guideline";
}

function formatPageLabel(
  pageNumber: number | null,
  pageStart: number | null,
  pageEnd: number | null
): string | undefined {
  if (pageNumber != null) return `p. ${pageNumber}`;
  if (pageStart != null) return pageEnd != null ? `pp. ${pageStart}–${pageEnd}` : `p. ${pageStart}`;
  return undefined;
}

/** Maps POST /query JSON to MockAiConsoleOutput for the AI Clinical Assistant UI. */
function mapBackendQueryToMockOutput(data: Record<string, unknown>): MockAiConsoleOutput {
  const answer = typeof data.answer === "string" ? data.answer : "";
  const refused = data.refused === true;
  const { moderateWarning } = stripModerateRelevanceNote(answer);
  const confidence =
    typeof data.confidence === "string"
      ? data.confidence
      : !refused && moderateWarning
        ? "moderate"
        : undefined;

  const asRecord = (v: unknown): Record<string, unknown> =>
    v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  const asNumber = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const asString = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

  const citationMetaRaw = Array.isArray(data.citation_metadata) ? data.citation_metadata : [];
  const backendCitationsRaw = Array.isArray(data.citations) ? data.citations : [];
  const citationsFromMetadata = citationMetaRaw.flatMap((entry, index) => {
    const row = asRecord(entry);
    const sourceName = asString(row.source_name);
    const authority = asString(row.authority_level);
    const metadata = asRecord(row.metadata);
    const sectionTitle = asString(row.section_title) || asString(metadata.section_title) || asString(metadata.section_heading);
    const pageNumber = asNumber(row.page_number) ?? asNumber(metadata.page_number);
    const pageStart = asNumber(row.page_start) ?? asNumber(metadata.page_start);
    const pageEnd = asNumber(row.page_end) ?? asNumber(metadata.page_end);
    const pageLabel = formatPageLabel(pageNumber, pageStart, pageEnd);
    const tier = authority ? mapAuthorityToTier(authority) : "Guideline";
    if (!sourceName) return [];
    const text = sectionTitle
      ? `${sectionTitle}${pageLabel ? ` · ${pageLabel}` : ""}`
      : [sourceName, pageLabel].filter(Boolean).join(" · ");
    return [{
      id: `c-${index + 1}`,
      text,
      tier,
      sourceName,
      authorityLevel: authority || undefined,
      pageLabel,
      sectionTitle: sectionTitle || undefined,
    }];
  });
  const citations =
    citationsFromMetadata.length > 0
      ? citationsFromMetadata
      : backendCitationsRaw.flatMap((entry, index) => {
          const row = asRecord(entry);
          const sourceId = asString(row.source_id);
          const documentId = asString(row.document_id);
          const chunkId = asString(row.chunk_id);
          if (!sourceId) return [];
          return [{
            id: `c-${index + 1}`,
            text: `Retrieved passage · ${sourceId}${documentId ? ` · document ${documentId}` : ""}${chunkId ? ` · passage ${chunkId}` : ""}`,
            tier: "Internal DW-SME" as SourceCategory,
            sourceName: sourceId,
          }];
        });
  const matchedSources = citationMetaRaw.flatMap((entry) => {
    const row = asRecord(entry);
    const sourceName = asString(row.source_name);
    const authority = asString(row.authority_level);
    if (!sourceName) return [];
    return [{
      name: sourceName,
      category: "governed",
      version: authority || "—",
      retrievalPriority: 0,
    }];
  });
  const uniqueMatchedSources = matchedSources.filter(
    (s, idx, arr) => arr.findIndex((x) => x.name === s.name && x.version === s.version) === idx
  );

  const guideline_updates = Array.isArray(data.guideline_updates)
    ? data.guideline_updates.filter((x): x is string => typeof x === "string")
    : [];

  const exam_notes = Array.isArray(data.exam_notes)
    ? data.exam_notes.filter((x): x is string => typeof x === "string")
    : [];

  const rs = data.retrieval_summary;
  let filtersApplied = "";
  let policyModeSummary = "";
  let metadataFilterDetails = "";
  if (rs && typeof rs === "object" && !Array.isArray(rs)) {
    const o = rs as Record<string, unknown>;
    const parts: string[] = [];
    if (typeof o.retrieved_count === "number") parts.push(`retrieved: ${o.retrieved_count}`);
    if (typeof o.used_count === "number") parts.push(`used: ${o.used_count}`);
    if (typeof o.mode === "string") parts.push(`mode: ${o.mode}`);
    if (Array.isArray(o.metadata_filters_applied) && o.metadata_filters_applied.length > 0) {
      const labels = o.metadata_filters_applied.filter((x): x is string => typeof x === "string");
      if (labels.length > 0) {
        parts.push(`metadata_filters: ${labels.join(", ")}`);
        metadataFilterDetails = `Optional filters narrowed results via: ${labels.join(", ")}`;
      }
    }
    if (o.metadata_widened === true) {
      parts.push("metadata widened");
    }
    filtersApplied = parts.join(" · ");
    policyModeSummary = metadataFilterDetails || "No optional filters narrowed retrieval.";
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
      appliedAuthorityLogic: "Evidence ranked from approved sources in the knowledge base.",
      filtersApplied: filtersApplied || "searching all eligible sources",
      policyModeSummary,
      eligibleSourcesSample: uniqueMatchedSources,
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
    const metadata_filters: Record<string, unknown> = {};
    if (input.sourceType) metadata_filters.source_type = input.sourceType;
    if (input.authorityTier) metadata_filters.authority_level = input.authorityTier;
    const tagsAny = [
      input.specialty?.trim(),
      input.examProgram?.trim(),
      input.course?.trim(),
      input.module?.trim(),
      input.topic?.trim(),
    ].filter((x): x is string => Boolean(x));
    if (tagsAny.length > 0) metadata_filters.tags_any = tagsAny;

    const categoryFromToggles = input.guidelineOnly
      ? "Guideline Source"
      : input.textbookOnly
        ? "Fact Source (Textbook)"
        : input.sourceCategory?.trim() || undefined;

    const response = await fetch(QUERY_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query_text: input.question,
        category: categoryFromToggles,
        metadata_filters: Object.keys(metadata_filters).length > 0 ? metadata_filters : undefined,
        strict_metadata: false,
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
        title: "Assistant answer ready",
        detail: `${preview} · ${log.detail.citationCount} source reference${log.detail.citationCount === 1 ? "" : "s"} · tier floor ${governance.retrievalPolicy.minTierForClinicalAnswers}`,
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
