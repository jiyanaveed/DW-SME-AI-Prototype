import { QueryLogsView } from "@/components/query-logs/query-logs-view";
import { PageHeader } from "@/components/layout/page-header";

export default function QueryLogsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader
        title="Query Logs"
        description="Audit trail for governed RAG: each row records query text, timestamp, filters, source categories used in retrieval, and answer status. New runs from the AI Knowledge Console append here (session state, newest first). Open the detail drawer for full mock retrieval metadata."
      />

      <QueryLogsView />
    </div>
  );
}
