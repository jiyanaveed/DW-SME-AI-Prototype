import { StatCard } from "@/components/dashboard/stat-card";
import { PageHeader } from "@/components/layout/page-header";

const mock = [
  { label: "Active users (7d)", value: "128", hint: "Unique simulated IDs", delta: "+12% vs prior week" },
  { label: "Avg. citations / answer", value: "2.4", hint: "Governed RAG answers", delta: "Stable" },
  { label: "Est. token cost (mock)", value: "$42", hint: "Rolling 24h", delta: "Within budget" },
];

export default function AnalyticsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Analytics"
        description="Cross-module analytics — usage, quality, and cost. Figures below are mock aggregates for shell review."
      />
      <div className="grid gap-4 md:grid-cols-3">
        {mock.map((m) => (
          <StatCard key={m.label} label={m.label} value={m.value} hint={m.hint} delta={m.delta} />
        ))}
      </div>
    </div>
  );
}
