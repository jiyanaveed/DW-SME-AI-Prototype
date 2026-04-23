/** Exam Intelligence Phase-2 analytics mock — UI only. */

export const mockExamFilterOptions = {
  examPrograms: [
    "ABIM Internal Medicine",
    "Royal College (UK)",
    "USMLE Step 2 CK",
    "MCCQE Part I",
    "DW-SME board prep",
  ],
  subjects: [
    "All subjects",
    "Cardiovascular",
    "Endocrine & metabolic",
    "Gastrointestinal",
    "Infectious disease",
    "Pulmonary",
    "Renal",
    "Neurology",
  ],
  timeRanges: ["Last 7 days", "Last 30 days", "Last 90 days", "YTD 2025", "Custom (mock)"],
} as const;

export type ExamSummaryMetricId = "recall" | "topic" | "difficulty" | "distractor";

export const mockExamSummaryMetrics: {
  id: ExamSummaryMetricId;
  label: string;
  value: string;
  hint: string;
  delta: string;
}[] = [
  {
    id: "recall",
    label: "Recall Trends",
    value: "+4.2 pts",
    hint: "Avg. retrieval-aligned recall vs prior window",
    delta: "↑ vs last 30 days (mock cohort)",
  },
  {
    id: "topic",
    label: "Topic Distribution",
    value: "38 / 52",
    hint: "Exam areas with sufficient signal",
    delta: "73% coverage (mock)",
  },
  {
    id: "difficulty",
    label: "Difficulty Insights",
    value: "Medium ↑",
    hint: "Calibrated item difficulty index",
    delta: "Shift toward application stems",
  },
  {
    id: "distractor",
    label: "Distractor Pattern Signals",
    value: "12 flags",
    hint: "Ambiguous options flagged for SME review",
    delta: "3 high-severity (mock)",
  },
];

/** Recall index 0–100 over time */
export const mockRecallTrendSeries = [
  { label: "W1", value: 52 },
  { label: "W2", value: 55 },
  { label: "W3", value: 54 },
  { label: "W4", value: 58 },
  { label: "W5", value: 61 },
  { label: "W6", value: 64 },
  { label: "W7", value: 62 },
  { label: "W8", value: 67 },
];

export const mockTopicDistribution = [
  { area: "Cardiovascular", pct: 24 },
  { area: "Endocrine", pct: 18 },
  { area: "GI / Hepatic", pct: 16 },
  { area: "Pulmonary", pct: 14 },
  { area: "Renal", pct: 12 },
  { area: "Infectious", pct: 10 },
  { area: "Other", pct: 6 },
];

export const mockDifficultyInsights = [
  { band: "Recall / recognition", pct: 22, note: "Stable — foundational stems" },
  { band: "Interpretation / labs", pct: 41, note: "Largest share; aligns with blueprint" },
  { band: "Management / sequencing", pct: 29, note: "Slight ↑ vs prior quarter" },
  { band: "Ethics / communication", pct: 8, note: "Behaviour-tier items tracked separately" },
];

export const mockDistractorLogicExamples = [
  {
    title: "Partially correct mechanism",
    detail:
      "Options that describe a true mechanism for a different clinical context (e.g., correct drug class, wrong indication).",
  },
  {
    title: "Outdated guideline threshold",
    detail:
      "Numeric cutoffs from superseded guideline versions still appearing in legacy item banks.",
  },
  {
    title: "Correct sign, wrong system",
    detail:
      "Findings plausible in isolation but inconsistent with the stem’s primary diagnosis pathway.",
  },
];

export const mockHighFrequencyRecallTopics = [
  { topic: "Hypertension — first-line agents", mentions: 184 },
  { topic: "T2DM — metformin & contraindications", mentions: 162 },
  { topic: "ACS — troponin & ECG patterns", mentions: 141 },
  { topic: "Anticoagulation — CHA₂DS₂-VASc", mentions: 128 },
  { topic: "COPD — exacerbation management", mentions: 115 },
  { topic: "CKD staging & referral", mentions: 98 },
];

export type ExamDatasetStatus = "ready" | "processing" | "deprecated";

export type MockExamDataset = {
  id: string;
  name: string;
  type: string;
  coverage: string;
  lastUpdated: string;
  status: ExamDatasetStatus;
};

export const mockExamDatasets: MockExamDataset[] = [
  {
    id: "ds-1",
    name: "ABIM-style cardiovascular item bank (anonymized)",
    type: "Item bank",
    coverage: "1,240 stems · 14 subtopics",
    lastUpdated: "2025-03-20",
    status: "ready",
  },
  {
    id: "ds-2",
    name: "Program blueprint alignment map",
    type: "Blueprint",
    coverage: "52 exam areas · 6 rotations",
    lastUpdated: "2025-03-18",
    status: "ready",
  },
  {
    id: "ds-3",
    name: "Difficulty & discrimination calibration set",
    type: "Psychometrics",
    coverage: "Wave 12 · 380 items",
    lastUpdated: "2025-03-15",
    status: "processing",
  },
  {
    id: "ds-4",
    name: "Legacy OSCE communication scenarios",
    type: "Behaviour",
    coverage: "86 scenarios",
    lastUpdated: "2024-11-02",
    status: "deprecated",
  },
  {
    id: "ds-5",
    name: "Cross-specialty distractor pattern corpus",
    type: "NLP features",
    coverage: "4.2k option-level tags",
    lastUpdated: "2025-03-21",
    status: "ready",
  },
];
