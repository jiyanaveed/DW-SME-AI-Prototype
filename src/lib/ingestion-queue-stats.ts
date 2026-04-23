import type { IngestionJobDisplay } from "@/lib/ingestion-job-display";

export type IngestionQueueStats = {
  pending: number;
  processing: number;
  completed: number;
  failed: number;
};

export function deriveIngestionQueueStats(jobs: IngestionJobDisplay[]): IngestionQueueStats {
  return {
    pending: jobs.filter((j) => j.status === "queued").length,
    processing: jobs.filter((j) => j.status === "processing").length,
    completed: jobs.filter((j) => j.status === "complete").length,
    failed: jobs.filter((j) => j.status === "failed").length,
  };
}
