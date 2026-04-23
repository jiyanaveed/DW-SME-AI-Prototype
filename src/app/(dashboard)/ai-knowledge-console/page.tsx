import { AiClinicalAssistantView } from "@/components/ai-knowledge/ai-clinical-assistant-view";
import { PageHeader } from "@/components/layout/page-header";

export default function AiClinicalAssistantPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader
        title="AI Clinical Assistant"
        description="Evidence-grounded answers from your approved knowledge base — designed for clinical learning and exam preparation, not open-web chat. Optional filters narrow scope; leave them unset for the broadest governed search."
      />

      <AiClinicalAssistantView />
    </div>
  );
}
