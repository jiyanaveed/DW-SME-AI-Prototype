import type { IngestionJobDisplay } from "@/lib/ingestion-job-display";

export type MockIngestionJob = IngestionJobDisplay;

function withDefaults(
  row: Omit<MockIngestionJob, "sourceName" | "sourceType" | "errorMessage" | "metadataSummary" | "createdAt" | "completedAt">
): MockIngestionJob {
  return {
    ...row,
    sourceName: row.fileName,
    sourceType: "unknown",
    errorMessage: null,
    metadataSummary: null,
    createdAt: row.updatedAt,
    completedAt: row.status === "complete" ? row.updatedAt : null,
  };
}

/** Recent ingestion jobs for admin UI (mock). */
export const mockIngestionJobs: MockIngestionJob[] = [
  withDefaults({
    id: "job-1",
    fileName: "cardiology_board_supplement.pdf",
    category: "Guideline Source",
    authority: "High",
    status: "processing",
    progress: 62,
    updatedAt: "2025-03-22T08:10:00Z",
  }),
  withDefaults({
    id: "job-2",
    fileName: "internal_case_vignettes.docx",
    category: "Internal DW-SME Knowledge",
    authority: "Medium",
    status: "complete",
    progress: 100,
    updatedAt: "2025-03-21T16:22:00Z",
  }),
  withDefaults({
    id: "job-3",
    fileName: "esc_hf_guideline_2024.pdf",
    category: "Guideline Source",
    authority: "High",
    status: "queued",
    progress: 0,
    updatedAt: "2025-03-22T09:45:00Z",
  }),
  withDefaults({
    id: "job-4",
    fileName: "behaviour_comm_skills_v3.pdf",
    category: "Behaviour Training Source",
    authority: "Low",
    status: "failed",
    progress: 22,
    updatedAt: "2025-03-20T11:03:00Z",
  }),
  withDefaults({
    id: "job-5",
    fileName: "fact_textbook_ch12_extract.pdf",
    category: "Fact Source (Textbook)",
    authority: "Medium",
    status: "processing",
    progress: 38,
    updatedAt: "2025-03-22T08:55:00Z",
  }),
  withDefaults({
    id: "job-6",
    fileName: "https://example.org/guideline-bundle (mirrored)",
    category: "Guideline Source",
    authority: "High",
    status: "complete",
    progress: 100,
    updatedAt: "2025-03-19T14:18:00Z",
  }),
];
