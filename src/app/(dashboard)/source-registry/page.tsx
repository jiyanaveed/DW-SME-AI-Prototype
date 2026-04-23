import { SourceRegistryView } from "@/components/source-registry/source-registry-view";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";

export default function SourceRegistryPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader
        title="Source Registry"
        description="Knowledge CMS — register and govern approved sources: category, authority level, versioning, exam tags, and ingestion state. Retrieval uses active, indexed sources per governance rules. All data below is mock."
        actions={
          <Button type="button" size="sm">
            Add source
          </Button>
        }
      />

      <SourceRegistryView />
    </div>
  );
}
