"use client";

import { type RefObject } from "react";

import { cn } from "@/lib/utils";

export type LivingKnowledgeMonolithProps = {
  className?: string;
  /**
   * Imperative tilt from hero pointer logic (refs + rAF) — no per-move React state.
   */
  tiltRef?: RefObject<HTMLDivElement | null>;
};

/**
 * Living Knowledge Monolith — sculptural vertical intelligence form for the command hero.
 * CSS-only depth: crisp silhouette first, then restrained luminosity (no diffuse blob read).
 */
export function LivingKnowledgeMonolith({ className, tiltRef }: LivingKnowledgeMonolithProps) {
  return (
    <div className={cn("relative flex flex-col items-center justify-center", className)} aria-hidden>
      {/* Single controlled halo — anchors the form without competing with the body */}
      <div
        className="pointer-events-none absolute left-1/2 top-[48%] h-[108%] w-[118%] max-w-[11rem] -translate-x-1/2 -translate-y-1/2 rounded-[42%] bg-[radial-gradient(ellipse_48%_52%_at_50%_50%,color-mix(in_oklch,var(--deck-cyan)_11%,transparent),transparent_68%)] opacity-[0.85] sm:max-w-[12rem]"
        aria-hidden
      />

      <div className="relative z-[1] motion-safe:animate-monolith-float motion-reduce:animate-none">
        <div
          ref={tiltRef}
          className="relative [transform-style:preserve-3d] motion-reduce:[transform:rotateX(3.5deg)]"
        >
          {/* Crystalline column — hard silhouette, then light */}
          <div
            className={cn(
              "relative h-[13.5rem] w-[4.85rem] overflow-hidden sm:h-[15.25rem] sm:w-[5.35rem]",
              "[clip-path:polygon(16%_0,84%_0,100%_82%,94%_100%,6%_100%,0_82%)]",
              "border-x border-cyan-300/18 bg-[linear-gradient(180deg,oklch(0.28_0.04_250_/_0.92)_0%,oklch(0.22_0.05_255_/_0.94)_38%,oklch(0.18_0.06_260_/_0.96)_100%)]",
              ""
            )}
          >
            {/* Cool rim light — defines the vertical edges */}
            <div
              className="pointer-events-none absolute inset-y-[4%] left-0 w-px bg-gradient-to-b from-transparent via-cyan-200/35 to-transparent"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute inset-y-[4%] right-0 w-px bg-gradient-to-b from-transparent via-sky-400/22 to-transparent"
              aria-hidden
            />

            {/* Narrow internal core — read as “signal” not a wash */}
            <div
              className="pointer-events-none absolute inset-x-[34%] inset-y-[12%] rounded-[1px] bg-gradient-to-b from-sky-100/12 via-deck-cyan/14 to-teal-700/25"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute inset-x-[42%] inset-y-[18%] w-[16%] rounded-[0.5px] bg-gradient-to-b from-white/25 via-white/6 to-transparent"
              aria-hidden
            />

            {/* Facet read — low contrast, no scan-line texture */}
            <div
              className="pointer-events-none absolute inset-y-[8%] left-[10%] w-[22%] bg-gradient-to-r from-white/[0.045] to-transparent"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute inset-y-[8%] right-[10%] w-[22%] bg-gradient-to-l from-cyan-100/[0.04] to-transparent"
              aria-hidden
            />

            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-white/[0.045] to-transparent motion-safe:animate-monolith-sheen motion-reduce:opacity-[0.06]"
              aria-hidden
            />

            <div
              className="pointer-events-none absolute -top-[4%] left-1/2 h-[8%] w-[40%] -translate-x-1/2 [clip-path:polygon(10%_100%,90%_100%,100%_0,0_0)] bg-gradient-to-b from-cyan-100/18 to-cyan-600/08"
              aria-hidden
            />
          </div>
        </div>
      </div>
    </div>
  );
}
