import { GovernanceSettingsView } from "@/components/governance/governance-settings-view";
import { PageHeader } from "@/components/layout/page-header";

export default function GovernanceSettingsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader
        title="Governance Settings"
        description="Super Admin controls: tier activation, authority weights, retrieval policy, guideline and exam intelligence policies, and per-source activation. State is shared with Source Registry and AI Knowledge Console (session only — no API)."
      />

      <GovernanceSettingsView />
    </div>
  );
}
