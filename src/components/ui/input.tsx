import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-[var(--r-md)] border border-[var(--b2)] bg-[var(--bg-raised)] px-3 py-2 text-[12px] text-[var(--t1)] shadow-none transition-all duration-[150ms] ease-[ease] file:border-0 file:bg-transparent file:text-[12px] file:font-medium placeholder:text-[var(--t3)] hover:border-[var(--b3)] focus-visible:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-[0.35]",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
