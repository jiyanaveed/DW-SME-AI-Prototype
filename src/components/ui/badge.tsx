import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-[20px] border px-2 py-[2px] font-mono text-[9px] font-medium transition-all duration-[150ms] ease-[ease]",
  {
    variants: {
      variant: {
        default: "border-[var(--b2)] bg-[var(--b1)] text-[var(--t2)]",
        secondary: "border-[var(--b2)] bg-[var(--b1)] text-[var(--t2)]",
        outline: "border-[var(--b2)] bg-[var(--b1)] text-[var(--t2)]",
        success: "border-[rgba(45,212,191,0.2)] bg-[rgba(45,212,191,0.1)] text-[var(--live)]",
        warning: "border-[rgba(212,170,90,0.2)] bg-[rgba(212,170,90,0.1)] text-[var(--warn)]",
        destructive:
          "border-[color-mix(in_oklch,var(--destructive)_20%,transparent)] bg-[color-mix(in_oklch,var(--destructive)_10%,transparent)] text-[var(--destructive)]",
        muted: "border-[var(--b2)] bg-[var(--b1)] text-[var(--t2)]",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
