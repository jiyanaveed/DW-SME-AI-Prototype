import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";

export default function FutureSubscriptionsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Subscription System"
        description="Future platform area — billing and entitlements are explicitly out of prototype scope."
      />
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No subscription or billing UI in this build.
        </CardContent>
      </Card>
    </div>
  );
}
