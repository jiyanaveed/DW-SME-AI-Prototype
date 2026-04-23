import { cn } from "@/lib/utils";

export type StationStatus = "idle" | "active" | "alert";

const statusStyles: Record<StationStatus, string> = {
  idle: "bg-muted-foreground/50 shadow-none",
  active: "bg-deck-cyan animate-deck-pulse",
  alert: "bg-amber-500 animate-deck-pulse",
};

export function StatusLight({ status, label }: { status: StationStatus; label: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={cn("inline-block size-2 shrink-0 rounded-full", statusStyles[status])}
        aria-hidden
      />
      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
    </span>
  );
}
