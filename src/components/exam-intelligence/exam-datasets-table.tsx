import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ExamDatasetStatus } from "@/data/mocks/exam-intelligence";
import { mockExamDatasets } from "@/data/mocks/exam-intelligence";
import { moduleTableHeaderRowClass } from "@/lib/module-ui";
import { cn } from "@/lib/utils";

function statusBadge(status: ExamDatasetStatus) {
  switch (status) {
    case "ready":
      return <Badge variant="success">Ready</Badge>;
    case "processing":
      return <Badge variant="warning">Processing</Badge>;
    case "deprecated":
      return <Badge variant="muted">Deprecated</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
}

type ExamDatasetsTableProps = {
  className?: string;
};

export function ExamDatasetsTable({ className }: ExamDatasetsTableProps) {
  return (
    <div className={cn("overflow-x-auto px-4 sm:px-6", className)}>
      <Table>
        <TableHeader>
          <TableRow className={moduleTableHeaderRowClass}>
            <TableHead className="min-w-[200px] sm:min-w-[220px]">Dataset name</TableHead>
            <TableHead>Type</TableHead>
            <TableHead className="min-w-[140px] sm:min-w-[160px]">Coverage</TableHead>
            <TableHead className="whitespace-nowrap">Last updated</TableHead>
            <TableHead className="text-right sm:text-left">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {mockExamDatasets.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="max-w-[280px] font-medium leading-snug">{row.name}</TableCell>
              <TableCell className="text-muted-foreground">{row.type}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{row.coverage}</TableCell>
              <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">{row.lastUpdated}</TableCell>
              <TableCell className="text-right sm:text-left">{statusBadge(row.status)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
