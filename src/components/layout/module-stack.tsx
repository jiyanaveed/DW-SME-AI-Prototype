import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type ModuleStackProps = {
  children: ReactNode;
  className?: string;
};

/** Standard vertical rhythm for analytics / ops module pages (matches dashboard spacing). */
export function ModuleStack({ children, className }: ModuleStackProps) {
  return <div className={cn("flex flex-col gap-8", className)}>{children}</div>;
}
