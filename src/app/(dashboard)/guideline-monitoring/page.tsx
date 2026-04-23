import { GuidelineMonitoringView } from "@/components/guideline-monitoring/guideline-monitoring-view";
import { PageHeader } from "@/components/layout/page-header";

export default function GuidelineMonitoringPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader
        title="Guideline monitoring"
        description="Watch trusted guideline publishers, review detected changes, and manage impact on teaching content and the AI Clinical Assistant — including the 1-year dual-guidance rule. This build uses sample data and session-only actions; connect crawlers, schedulers, and persistence when ready."
      />

      <GuidelineMonitoringView />
    </div>
  );
}
