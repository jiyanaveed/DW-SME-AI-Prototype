import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";

export default function FutureCoursesPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Courses / LMS"
        description="Future platform area — full LMS functionality is out of prototype scope. Route reserved for roadmap alignment."
      />
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No LMS content in this prototype.
        </CardContent>
      </Card>
    </div>
  );
}
