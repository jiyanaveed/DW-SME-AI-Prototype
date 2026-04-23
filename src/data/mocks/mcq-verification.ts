/** MCQ Verification Phase-2 editorial workflow — mock data only. */

export type McqIssueType =
  | "Possible Key Error"
  | "Conflicting Sources"
  | "Outdated Explanation"
  | "Guideline Update Needed";

export type McqReviewStatus = "pending" | "in_review" | "resolved" | "escalated";

export type MockMcqVerificationItem = {
  id: string;
  questionSnippet: string;
  issueType: McqIssueType;
  evidenceSummary: string;
  status: McqReviewStatus;
  assignedReviewer: string;
  lastUpdated: string;
  detail: {
    fullQuestion: string;
    currentAnswerKey: string;
    possibleAlternativeAnswer: string;
    evidenceSources: string[];
    suggestedCorrection: string;
    reviewNotes: string;
  };
};

export const mockMcqSummary = {
  pendingReview: 12,
  possibleKeyErrors: 5,
  sourceConflicts: 3,
  resolvedCases: 48,
} as const;

export const mcqStatusFilterOptions = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "in_review", label: "In review" },
  { value: "resolved", label: "Resolved" },
  { value: "escalated", label: "Escalated" },
] as const;

export const mcqIssueTypeFilterOptions = [
  { value: "all", label: "All issue types" },
  { value: "Possible Key Error", label: "Possible Key Error" },
  { value: "Conflicting Sources", label: "Conflicting Sources" },
  { value: "Outdated Explanation", label: "Outdated Explanation" },
  { value: "Guideline Update Needed", label: "Guideline Update Needed" },
] as const;

export const mcqReviewerFilterOptions = [
  { value: "all", label: "All reviewers" },
  { value: "Dr. A. Rahman", label: "Dr. A. Rahman" },
  { value: "Prof. M. Chen", label: "Prof. M. Chen" },
  { value: "Dr. S. Okonkwo", label: "Dr. S. Okonkwo" },
  { value: "Unassigned", label: "Unassigned" },
] as const;

export const mockMcqVerificationQueue: MockMcqVerificationItem[] = [
  {
    id: "v-101",
    questionSnippet: "Which ECG finding is most specific for acute pericarditis?",
    issueType: "Possible Key Error",
    evidenceSummary: "Key (D) conflicts with Harrison's Fig. 288 — PR depression vs ST elevation emphasis.",
    status: "in_review",
    assignedReviewer: "Dr. A. Rahman",
    lastUpdated: "2025-03-22T09:14:00Z",
    detail: {
      fullQuestion:
        "A 34-year-old presents with pleuritic chest pain. Which ECG finding is most specific for acute pericarditis? (A) Pathologic Q waves (B) ST elevation in a single territory (C) T-wave inversions only (D) Diffuse ST elevation with PR depression",
      currentAnswerKey: "D — Diffuse ST elevation with PR depression",
      possibleAlternativeAnswer: "B — if stem implies STEMI mimic (review stem clarity)",
      evidenceSources: [
        "Harrison's Principles of Internal Medicine (2024.2), Ch. 288 — acute pericarditis",
        "Society guideline: acute chest pain (2023.4) — ECG patterns",
      ],
      suggestedCorrection:
        "Confirm stem excludes STEMI; if pericarditis is intent, retain D and revise distractor B wording.",
      reviewNotes: "Awaiting cardiology SME sign-off on option B plausibility.",
    },
  },
  {
    id: "v-102",
    questionSnippet: "First-line agent for hypertension in pregnancy?",
    issueType: "Conflicting Sources",
    evidenceSummary: "Guideline A lists labetalol first; Fact text emphasizes methyldopa in some cohorts.",
    status: "pending",
    assignedReviewer: "Unassigned",
    lastUpdated: "2025-03-22T08:02:00Z",
    detail: {
      fullQuestion:
        "Which medication is generally preferred as first-line therapy for chronic hypertension in pregnancy?",
      currentAnswerKey: "Labetalol",
      possibleAlternativeAnswer: "Methyldopa (per alternate guideline table)",
      evidenceSources: [
        "Society OB guideline (2023.4)",
        "Internal DW-SME lecture notes (2024.1)",
      ],
      suggestedCorrection:
        "Align stem with single guideline; cite version explicitly in explanation.",
      reviewNotes: "",
    },
  },
  {
    id: "v-103",
    questionSnippet: "Goal HbA1c for older adult with T2DM and few comorbidities?",
    issueType: "Guideline Update Needed",
    evidenceSummary: "Explanation cites 2020 targets; current society section revised Q1 2025.",
    status: "pending",
    assignedReviewer: "Prof. M. Chen",
    lastUpdated: "2025-03-21T16:41:00Z",
    detail: {
      fullQuestion:
        "What is an appropriate HbA1c goal for a relatively healthy older adult with type 2 diabetes?",
      currentAnswerKey: "<7.0% for most (individualize)",
      possibleAlternativeAnswer: "Less stringent if hypoglycemia risk — not reflected in stem",
      evidenceSources: ["Society diabetes guideline (2023.4) — goals section (2025 addendum)"],
      suggestedCorrection: "Refresh explanation paragraph and citation to 2025 addendum.",
      reviewNotes: "Flagged by guideline monitoring job MCQ-G-14.",
    },
  },
  {
    id: "v-104",
    questionSnippet: "Mechanism of action of metformin — primary effect?",
    issueType: "Outdated Explanation",
    evidenceSummary: "Explanation omits gut-based mechanisms emphasized in recent reviews.",
    status: "in_review",
    assignedReviewer: "Dr. S. Okonkwo",
    lastUpdated: "2025-03-21T11:20:00Z",
    detail: {
      fullQuestion: "Metformin's glucose-lowering effect is primarily mediated by which mechanism?",
      currentAnswerKey: "Decreased hepatic glucose production",
      possibleAlternativeAnswer: "Add gut incretin/GLP-1 interaction as secondary (teaching depth)",
      evidenceSources: ["Harrison's (2024.2) — metformin", "Endocrine society drug summary"],
      suggestedCorrection: "Expand explanation with 2–3 sentences; keep key as hepatic unless blueprint forbids.",
      reviewNotes: "Editorial polish only unless blueprint changes.",
    },
  },
  {
    id: "v-105",
    questionSnippet: "Screening interval for average-risk colorectal cancer?",
    issueType: "Possible Key Error",
    evidenceSummary: "Answer key says 5 years for FIT; blueprint expects 1-year FIT interval.",
    status: "escalated",
    assignedReviewer: "Prof. M. Chen",
    lastUpdated: "2025-03-20T14:05:00Z",
    detail: {
      fullQuestion:
        "For average-risk adults, what is an appropriate interval for FIT-based screening after a negative test?",
      currentAnswerKey: "Every 5 years",
      possibleAlternativeAnswer: "Every 1 year (per program blueprint table 4B)",
      evidenceSources: [
        "USPSTF — colorectal screening (mock ref)",
        "Internal blueprint 2025.1 — screening intervals",
      ],
      suggestedCorrection: "Escalated: reconcile USPSTF vs program-specific rules in stem.",
      reviewNotes: "Escalated to assessment committee — cross-department conflict.",
    },
  },
  {
    id: "v-106",
    questionSnippet: "CHADS₂-VASc score threshold for anticoagulation in AF?",
    issueType: "Conflicting Sources",
    evidenceSummary: "Stem uses men ≥2 / women ≥3; explanation text swaps thresholds.",
    status: "resolved",
    assignedReviewer: "Dr. A. Rahman",
    lastUpdated: "2025-03-19T10:00:00Z",
    detail: {
      fullQuestion:
        "According to standard CHA₂DS₂-VASc scoring, which patients with atrial fibrillation generally warrant anticoagulation consideration?",
      currentAnswerKey: "Men score ≥2, women score ≥3 (non-valvular AF)",
      possibleAlternativeAnswer: "N/A — text corrected",
      evidenceSources: ["Society AF guideline (2023.4)", "Harrison's — anticoagulation in AF"],
      suggestedCorrection: "Applied: explanation edited to match stem thresholds.",
      reviewNotes: "Resolved 2025-03-19 — changelog v3.",
    },
  },
  {
    id: "v-107",
    questionSnippet: "First-line therapy for community-acquired pneumonia outpatient?",
    issueType: "Outdated Explanation",
    evidenceSummary: "Macrolide monotherapy narrative outdated for high local resistance region.",
    status: "pending",
    assignedReviewer: "Dr. S. Okonkwo",
    lastUpdated: "2025-03-18T09:30:00Z",
    detail: {
      fullQuestion:
        "Which regimen is appropriate empiric therapy for uncomplicated CAP in an outpatient without comorbidities?",
      currentAnswerKey: "Macrolide monotherapy (if local resistance permits)",
      possibleAlternativeAnswer: "Doxycycline alternative; respiratory quinolone if severe allergy",
      evidenceSources: ["IDSA/ATS CAP guidance (excerpt)", "Internal antibiogram 2024"],
      suggestedCorrection: "Add resistance caveat and link to local antibiogram footnote.",
      reviewNotes: "",
    },
  },
];
