import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  id?: string;
  title: string;
  description?: string;
  className?: string;
};

/** Secondary section title (below PageHeader) — consistent with datasets / feed headings. */
export function SectionHeading({ id, title, description, className }: SectionHeadingProps) {
  return (
    <div className={cn("space-y-1", className)}>
      <h2 id={id} className="text-lg font-semibold tracking-tight text-foreground">
        {title}
      </h2>
      {description ? (
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}
