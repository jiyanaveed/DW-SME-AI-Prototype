import { ExamIntelligenceView } from "@/components/exam-intelligence/exam-intelligence-view";
import { PageHeader } from "@/components/layout/page-header";

export default function ExamIntelligencePage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader
        title="Exam Intelligence"
        description="Phase-2 analytics module — exam-aligned recall, topic mix, difficulty calibration, and distractor signals. Structured for program oversight; not a conversational interface. All metrics are mock."
      />

      <ExamIntelligenceView />
    </div>
  );
}
