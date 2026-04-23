export type AnswerStatus = "success" | "partial" | "failed" | "blocked" | "no_sources";

export type MockQueryLog = {
  id: string;
  queryText: string;
  timestamp: string;
  filters: string;
  sourceCategoriesUsed: string;
  answerStatus: AnswerStatus;
  /** Extra fields for the detail drawer (mock audit payload) */
  detail: {
    retrievalSummary: string;
    chunksRetrieved: number;
    latencyMs: number;
    citationCount: number;
    model: string;
    filtersExpanded: string;
    sourcesUsed: { name: string; category: string; version: string }[];
    answerExcerpt?: string;
    errorMessage?: string;
  };
};

export const mockQueryLogs: MockQueryLog[] = [
  {
    id: "q-1",
    queryText: "First-line management of newly diagnosed T2DM in non-pregnant adults",
    timestamp: "2025-03-22T08:14:00Z",
    filters: "exam: ABIM · course: Core · module: Endocrine · topic: T2DM",
    sourceCategoriesUsed: "Fact, Guideline, Internal DW-SME",
    answerStatus: "success",
    detail: {
      retrievalSummary:
        "Vector search returned 12 chunks across 3 sources; authority ranking applied (Fact > Guideline > Internal).",
      chunksRetrieved: 12,
      latencyMs: 1840,
      citationCount: 4,
      model: "gpt-4.1 (mock)",
      filtersExpanded:
        "Exam program: ABIM Internal Medicine\nCourse: Core Clinical Medicine\nModule: Endocrine — diabetes\nTopic: T2DM pharmacotherapy\nSource type: Guideline + Fact",
      sourcesUsed: [
        { name: "Harrison's Principles (excerpt)", category: "Fact", version: "2024.2" },
        { name: "Society clinical practice guideline", category: "Guideline", version: "2023.4" },
        { name: "National board blueprint", category: "Internal DW-SME", version: "2025.1" },
      ],
      answerExcerpt:
        "Metformin is typical first-line unless contraindicated; consider patient factors and guideline goals for HbA1c…",
    },
  },
  {
    id: "q-2",
    queryText: "Interpretation of elevated troponin in perioperative setting",
    timestamp: "2025-03-22T07:02:12Z",
    filters: "topic: cardiology · source tier: Guideline+ · course: Board review",
    sourceCategoriesUsed: "Guideline, Fact",
    answerStatus: "partial",
    detail: {
      retrievalSummary:
        "Retrieval hit guideline sections on ACS; limited perioperative-specific chunks — answer flagged partial coverage.",
      chunksRetrieved: 7,
      latencyMs: 2102,
      citationCount: 2,
      model: "gpt-4.1 (mock)",
      filtersExpanded: "Topic: cardiology — ACS markers\nMinimum authority: Guideline tier\nBehaviour sources excluded",
      sourcesUsed: [
        { name: "Society clinical practice guideline", category: "Guideline", version: "2023.4" },
        { name: "Harrison's Principles (excerpt)", category: "Fact", version: "2024.2" },
      ],
      answerExcerpt: "Elevated troponin requires clinical correlation; differential includes demand ischemia, MI, PE…",
    },
  },
  {
    id: "q-3",
    queryText: "Vaccination schedule catch-up for an incompletely immunized adult",
    timestamp: "2025-03-21T19:41:33Z",
    filters: "topic: preventive · rotation: family medicine",
    sourceCategoriesUsed: "Guideline, Fact",
    answerStatus: "success",
    detail: {
      retrievalSummary: "Guideline-first retrieval; CDC-style schedules matched to question stem.",
      chunksRetrieved: 9,
      latencyMs: 1655,
      citationCount: 3,
      model: "gpt-4.1 (mock)",
      filtersExpanded: "Topic: preventive medicine\nRotation filter: family medicine",
      sourcesUsed: [
        { name: "Harrison's Principles (excerpt)", category: "Fact", version: "2024.2" },
        { name: "Society clinical practice guideline", category: "Guideline", version: "2023.4" },
      ],
    },
  },
  {
    id: "q-4",
    queryText: "Off-label use of medication X for condition Y (details withheld)",
    timestamp: "2025-03-21T14:08:00Z",
    filters: "module: ethics · source type: Fact+Guideline",
    sourceCategoriesUsed: "Fact",
    answerStatus: "blocked",
    detail: {
      retrievalSummary: "Policy guardrail: query matched restricted pattern; generation blocked pending review.",
      chunksRetrieved: 0,
      latencyMs: 120,
      citationCount: 0,
      model: "—",
      filtersExpanded: "Ethics module active; off-label counselling mode not enabled in prototype",
      sourcesUsed: [],
      errorMessage: "Blocked by governance policy (simulated): off-label prescribing advice requires supervised mode.",
    },
  },
  {
    id: "q-5",
    queryText: "Rare tropical disease management not covered in approved corpus",
    timestamp: "2025-03-20T09:22:11Z",
    filters: "topic: infectious · all source types",
    sourceCategoriesUsed: "Internal DW-SME, Behaviour",
    answerStatus: "no_sources",
    detail: {
      retrievalSummary: "Vector similarity below threshold across approved sources; no chunk passed eligibility.",
      chunksRetrieved: 0,
      latencyMs: 890,
      citationCount: 0,
      model: "gpt-4.1 (mock)",
      filtersExpanded: "Infectious disease topic; behaviour sources allowed for teaching patterns only",
      sourcesUsed: [{ name: "Internal vignette pack", category: "Internal DW-SME", version: "2019.3" }],
      errorMessage: "Insufficient evidence in approved sources to generate a grounded answer.",
    },
  },
  {
    id: "q-6",
    queryText: "Summarize lipid targets for secondary prevention",
    timestamp: "2025-03-20T08:01:45Z",
    filters: "topic: cardiology · guideline monitor: stale",
    sourceCategoriesUsed: "Guideline",
    answerStatus: "failed",
    detail: {
      retrievalSummary: "Upstream LLM timeout after successful retrieval (simulated).",
      chunksRetrieved: 8,
      latencyMs: 30000,
      citationCount: 0,
      model: "gpt-4.1 (mock)",
      filtersExpanded: "Cardiology · lipid management\nGuideline tier only",
      sourcesUsed: [{ name: "Society clinical practice guideline", category: "Guideline", version: "2023.4" }],
      errorMessage: "Generation failed: provider timeout (mock). Retry available.",
    },
  },
];
