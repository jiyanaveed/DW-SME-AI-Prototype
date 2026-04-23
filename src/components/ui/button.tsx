import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--r-md)] border text-[12px] font-normal transition-all duration-[150ms] ease-[ease] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:pointer-events-none disabled:opacity-[0.35] disabled:cursor-not-allowed data-[state=active]:border-[var(--accent)] data-[state=active]:bg-[var(--accent)] data-[state=active]:font-medium data-[state=active]:text-[var(--bg-page)] aria-[pressed=true]:border-[var(--accent)] aria-[pressed=true]:bg-[var(--accent)] aria-[pressed=true]:font-medium aria-[pressed=true]:text-[var(--bg-page)] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "border-[var(--b2)] bg-transparent text-[var(--t2)] hover:border-[var(--b3)] hover:bg-[var(--b1)] hover:text-[var(--t1)]",
        destructive:
          "border-[color-mix(in_oklch,var(--destructive)_30%,transparent)] bg-transparent text-[var(--destructive)] hover:border-[color-mix(in_oklch,var(--destructive)_35%,transparent)] hover:bg-[color-mix(in_oklch,var(--destructive)_10%,transparent)]",
        outline: "border-[var(--b2)] bg-transparent text-[var(--t2)] hover:border-[var(--b3)] hover:bg-[var(--b1)] hover:text-[var(--t1)]",
        secondary: "border-[var(--b2)] bg-transparent text-[var(--t2)] hover:border-[var(--b3)] hover:bg-[var(--b1)] hover:text-[var(--t1)]",
        ghost: "border-transparent bg-transparent text-[var(--t2)] hover:border-[var(--b3)] hover:bg-[var(--b1)] hover:text-[var(--t1)]",
        link: "border-transparent bg-transparent text-[var(--t2)] underline-offset-4 hover:text-[var(--t1)] hover:underline",
      },
      size: {
        default: "h-9 px-[14px] py-[6px]",
        sm: "h-8 px-3 py-1.5 text-[12px]",
        lg: "h-10 px-8 py-2",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
