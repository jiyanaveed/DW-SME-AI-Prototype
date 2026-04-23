import { McqVerificationView } from "@/components/mcq-verification/mcq-verification-view";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";

export default function McqVerificationPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader
        title="MCQ Verification"
        description="Phase-2 editorial workflow — AI-assisted cross-check of question bank items against authoritative sources. Structured for SMEs and assessment leads; not a chat interface. All queue data is mock."
        actions={
          <Button type="button" size="sm" variant="outline">
            Export queue (mock)
          </Button>
        }
      />

      <McqVerificationView />
    </div>
  );
}
