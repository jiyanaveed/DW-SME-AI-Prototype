"use client";

import { useId, type RefObject } from "react";

import { cn } from "@/lib/utils";

export type HolographicMedicalTutorAvatarProps = {
  className?: string;
  /**
   * When provided (e.g. from CommandCoreHeroV2), this node’s transform is driven imperatively for
   * cursor parallax — avoids React state on pointermove. Without ref, idle `rotateX(5deg)` stays in CSS.
   */
  cursorTiltRef?: RefObject<HTMLDivElement | null>;
};

/**
 * Code-built 2.5D abstract clinical tutor presence — layered gradients, SVG, masks.
 * Performance: static halos (no continuous CSS/SVG animation); motion comes from parent
 * `cursorTiltRef` + CommandCoreHeroV2 spotlight / mesh pulse elsewhere.
 */
export function HolographicMedicalTutorAvatar({ className, cursorTiltRef }: HolographicMedicalTutorAvatarProps) {
  const uid = useId().replace(/:/g, "");
  return (
    <div
      className={cn("relative flex flex-col items-center", className)}
      role="img"
      aria-label="Holographic clinical AI tutor presence"
    >
      <div className="relative h-[13.5rem] w-[11.25rem] sm:h-[15rem] sm:w-[12.25rem] md:h-[16.25rem] md:w-[13rem]">
        <div className="absolute inset-0" aria-hidden>
          {/* Static halos — avoids float/lumen/ring-spin repaints */}
          <div
            className="pointer-events-none absolute inset-[-22%] rounded-[50%] bg-[radial-gradient(ellipse_85%_72%_at_50%_42%,color-mix(in_oklch,var(--deck-cyan)_30%,transparent),transparent_68%)] opacity-[0.88] motion-reduce:opacity-70"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute inset-[-14%] rounded-[50%] border border-sky-400/15 bg-[radial-gradient(circle_at_50%_38%,transparent_52%,color-mix(in_oklch,var(--deck-cyan)_10%,transparent)_100%)]"
            aria-hidden
          />

          {/* Thin static rings (no rotation animation) */}
          <div
            className="pointer-events-none absolute inset-[-10%] rounded-[50%] border border-cyan-400/[0.1]"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute inset-[-6%] rounded-[48%] border border-sky-300/10"
            aria-hidden
          />

        <div className="absolute inset-0 flex items-center justify-center [perspective:720px]">
          <div
            ref={cursorTiltRef}
            className={cn(
              "relative h-full w-full [transform-style:preserve-3d]",
              !cursorTiltRef && "motion-safe:[transform:rotateX(5deg)] motion-reduce:[transform:none]",
              cursorTiltRef && "motion-reduce:[transform:rotateX(5deg)]"
            )}
          >
            {/* Shoulders — wide trapezoid, depth via gradient */}
            <div
              className="absolute bottom-[6%] left-1/2 h-[34%] w-[124%] -translate-x-1/2 rounded-sm border-t border-cyan-400/20 bg-gradient-to-b from-sky-500/[0.14] via-cyan-600/[0.08] to-transparent [clip-path:polygon(6%_0,94%_0,100%_100%,0_100%)]"
              aria-hidden
            />
            {/* Upper chest / sternum suggestion — calm vertical */}
            <div
              className="absolute bottom-[24%] left-1/2 h-[26%] w-[36%] -translate-x-1/2 rounded-t-[100%] bg-gradient-to-b from-cyan-400/10 via-sky-500/6 to-transparent"
              aria-hidden
            />

            {/* Face shell: outer keeps translate-x centering; inner runs scale breathe (avoids transform clash). */}
            <div
              className="absolute left-1/2 top-[5%] w-[54%] max-w-[7.25rem] -translate-x-1/2 sm:max-w-[7.75rem]"
              aria-hidden
            >
              <div
                className="relative aspect-[0.7/1] w-full overflow-hidden rounded-[46%] border border-cyan-300/30 bg-gradient-to-b from-sky-300/10 via-cyan-500/[0.07] to-blue-950/35 [transform-origin:50%_55%]"
              >
              {/* Inner glow — static (no mix-blend / pulse) */}
              <div
                className="pointer-events-none absolute inset-[12%] rounded-[42%] bg-[radial-gradient(ellipse_80%_65%_at_50%_36%,color-mix(in_oklch,var(--deck-cyan)_34%,transparent),transparent_72%)] opacity-[0.78]"
                aria-hidden
              />

              <svg
                className="absolute inset-0 h-full w-full text-cyan-200/50"
                viewBox="0 0 100 160"
                preserveAspectRatio="xMidYMid slice"
                aria-hidden
              >
                <defs>
                  <linearGradient id={`${uid}-depth`} x1="50%" y1="0%" x2="50%" y2="100%">
                    <stop offset="0%" stopColor="var(--deck-cyan)" stopOpacity="0.22" />
                    <stop offset="55%" stopColor="var(--primary)" stopOpacity="0.06" />
                    <stop offset="100%" stopColor="oklch(0.35 0.06 250)" stopOpacity="0.28" />
                  </linearGradient>
                  <radialGradient id={`${uid}-inner`} cx="50%" cy="34%" r="58%">
                    <stop offset="0%" stopColor="var(--t1)" stopOpacity="0.45" />
                    <stop offset="70%" stopColor="transparent" stopOpacity="0" />
                  </radialGradient>
                  <mask id={`${uid}-visor`}>
                    <rect width="100" height="160" fill="black" />
                    <ellipse cx="50" cy="58" rx="34" ry="26" fill="white" />
                  </mask>
                </defs>

                {/* Abstract depth plane — not facial features */}
                <rect width="100" height="160" fill={`url(#${uid}-depth)`} opacity="0.85" />
                <ellipse cx="50" cy="54" rx="30" ry="24" fill={`url(#${uid}-inner)`} opacity="0.9" />

                {/* Intelligence read: minimal horizontal calm bands (data / clarity) */}
                <g
                  mask={`url(#${uid}-visor)`}
                  stroke="currentColor"
                  strokeWidth="0.35"
                  fill="none"
                  opacity="0.55"
                >
                  <path d="M28 52 H72" strokeLinecap="round" />
                  <path d="M32 60 H68" strokeLinecap="round" opacity="0.5" />
                  <path d="M36 68 H64" strokeLinecap="round" opacity="0.35" />
                </g>

                {/* Subtle arc — presence, not a smile */}
                <path
                  d="M36 78 Q50 72 64 78"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="0.5"
                  strokeLinecap="round"
                  className="text-cyan-300/45"
                  opacity="0.6"
                />

              </svg>

              {/* Static micro scan-line texture (no animated opacity) */}
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:repeating-linear-gradient(180deg,transparent,transparent_3px,color-mix(in_oklch,var(--deck-cyan)_18%,transparent)_3px,color-mix(in_oklch,var(--deck-cyan)_18%,transparent)_4px)]"
                aria-hidden
              />

              {/* Front glass rim — 2.5D edge */}
              <div
                className="pointer-events-none absolute inset-0 rounded-[46%] border border-cyan-100/10"
                aria-hidden
              />
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>

      <span className="pointer-events-none mt-1 max-w-[14rem] text-center text-[9px] font-semibold uppercase tracking-[0.2em] text-muted-foreground/90 sm:mt-1.5 sm:text-[10px]">
        Clinical tutor mesh
      </span>
    </div>
  );
}
