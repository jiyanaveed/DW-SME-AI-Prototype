import { PageHeader } from "@/components/layout/page-header";
import { UploadIngestionView } from "@/components/upload-ingestion/upload-ingestion-view";

export default function UploadIngestionPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader
        title="Upload & Ingestion"
        visuallyHideTitle
        description="Controlled knowledge entry for the governed RAG corpus: register source metadata, authority, priority, and taxonomy tags; then ingest via PDF upload, URL, or pasted text. Ingestion runs against the backend API (PostgreSQL chunks and embeddings); some optional fields are display-only and are not sent to the server."
      />

      <UploadIngestionView />
    </div>
  );
}
