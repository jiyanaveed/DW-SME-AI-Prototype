import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: string;
  hint: string;
  delta?: string;
  className?: string;
};

export function StatCard({ label, value, hint, delta, className }: StatCardProps) {
  return (
    <Card className={cn("overflow-hidden rounded-[var(--r-md)] border border-[var(--b1)] bg-[var(--bg-surface)]", className)}>
      <CardHeader className="px-4 pb-2 pt-3">
        <CardDescription className="mb-[5px] font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-[var(--t3)]">{label}</CardDescription>
        <CardTitle className="text-[18px] font-light tabular-nums tracking-tight text-[var(--t1)]">{value}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1 px-4 pb-3">
        <p className="text-[9px] text-[var(--t3)]">{hint}</p>
        {delta ? <p className="font-mono text-[10px] text-[var(--t3)]">{delta}</p> : null}
      </CardContent>
    </Card>
  );
}
