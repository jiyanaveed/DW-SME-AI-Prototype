import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";

export default function FutureQuestionBankPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Question Bank"
        description="Future platform area — central question store; will tie to Exam Intelligence and MCQ Verification in later phases."
      />
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Question bank not implemented in the prototype shell.
        </CardContent>
      </Card>
    </div>
  );
}
