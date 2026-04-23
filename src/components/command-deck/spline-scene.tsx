"use client";

import { lazy, Suspense, useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Code-split Spline runtime — keep as React.lazy (see upstream react-spline docs).
 */
const LazySpline = lazy(() => import("@splinetool/react-spline"));

export type SplineSceneProps = {
  /** Spline scene URL (.splinecode) — empty hides WebGL and uses static fallback only */
  scene: string;
  /** Foreground content (hero copy, controls) layered above the scene */
  children?: ReactNode;
  /** Root container — use for rounded corners, border, shadow */
  className?: string;
  /** Applied to the foreground slot (e.g. padding, flex layout) */
  contentClassName?: string;
  /**
   * `hero`: absolute-fill background under children (typical dashboard hero).
   * `inline`: block region with reserved min height (embedded panels).
   */
  variant?: "hero" | "inline";
  /**
   * Reserved vertical space — prevents CLS while the lazy chunk + scene load.
   * Use explicit min-height or aspect ratio classes.
   */
  minHeightClassName?: string;
  /** Extra gradient / tone layer between scene and content (theme-safe) */
  scrimClassName?: string;
  /** When false, the canvas receives pointer events (interactive scenes) */
  splinePointerEventsNone?: boolean;
  /**
   * When true, the WebGL view mounts only after the container intersects the viewport
   * (saves GPU for below-the-fold embeds). Hero backgrounds usually want this false.
   */
  deferUntilVisible?: boolean;
  /** Optional accessible name when the scene is decorative */
  "aria-label"?: string;
};

function StaticBackdrop({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "absolute inset-0 bg-gradient-to-br from-card/95 via-background/90 to-muted/35",
        className
      )}
      aria-hidden
    />
  );
}

function shouldUseStaticFallback(): boolean {
  if (typeof window === "undefined") return true;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return true;
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory < 4) return true;
  return false;
}

function SplineCanvas({
  scene,
  splinePointerEventsNone,
}: {
  scene: string;
  splinePointerEventsNone: boolean;
}) {
  return (
    <LazySpline
      scene={scene}
      renderOnDemand
      style={{ width: "100%", height: "100%", maxWidth: "100%", maxHeight: "100%" }}
      className={cn(
        "block size-full min-h-0 min-w-0 max-w-full overflow-hidden",
        "[&_canvas]:block [&_canvas]:h-full [&_canvas]:w-full [&_canvas]:max-h-full [&_canvas]:max-w-full [&_canvas]:object-cover",
        splinePointerEventsNone && "pointer-events-none"
      )}
    />
  );
}

/**
 * Production-oriented Spline wrapper for the Command Deck: responsive fill, overflow-safe,
 * static fallbacks for reduced motion / save-data / low-memory devices, and a stable
 * foreground slot for overlay UI. Lazy loading uses `React.lazy` + `Suspense` only.
 */
export function SplineScene({
  scene,
  children,
  className,
  contentClassName,
  variant = "hero",
  minHeightClassName = "min-h-[min(22rem,52vw)]",
  scrimClassName,
  splinePointerEventsNone = true,
  deferUntilVisible = false,
  "aria-label": ariaLabel,
}: SplineSceneProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const autoId = useId();
  const labelId = ariaLabel ? `${autoId}-label` : undefined;

  const [mounted, setMounted] = useState(false);
  const [useStaticFallback, setUseStaticFallback] = useState(true);
  const [inView, setInView] = useState(!deferUntilVisible);
  const [cursor, setCursor] = useState({ x: "50%", y: "50%" });
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    setMounted(true);
    setUseStaticFallback(shouldUseStaticFallback());
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!deferUntilVisible) return;
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setInView(true);
      },
      { root: null, rootMargin: "180px 0px", threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [deferUntilVisible]);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect) return;
    const targetX = event.clientX - rect.left;
    const targetY = event.clientY - rect.top;

    if (rafRef.current !== null) return;

    rafRef.current = requestAnimationFrame(() => {
      setCursor({
        x: `${Math.min(100, Math.max(0, (targetX / rect.width) * 100))}%`,
        y: `${Math.min(100, Math.max(0, (targetY / rect.height) * 100))}%`,
      });
      rafRef.current = null;
    });
  };

  const handlePointerLeave = () => {
    setCursor({ x: "50%", y: "50%" });
  };

  const showSpline = Boolean(scene && mounted && !useStaticFallback && inView);

  const isHero = variant === "hero";

  return (
    <div
      ref={rootRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        "--spline-cursor-x": cursor.x,
        "--spline-cursor-y": cursor.y,
      } as CSSProperties}
      className={cn(
        "relative isolate w-full max-w-full overflow-hidden [contain:layout_style]",
        minHeightClassName,
        isHero && "flex min-h-0 flex-col",
        className
      )}
      aria-labelledby={ariaLabel ? labelId : undefined}
    >
      {ariaLabel ? (
        <p id={labelId} className="sr-only">
          {ariaLabel}
        </p>
      ) : null}

      {/* Background stack: stable dimensions — no layout shift when Spline replaces placeholder */}
      <div
        className="pointer-events-none absolute inset-0 z-0 min-h-full min-w-full overflow-hidden"
        aria-hidden
      >
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at var(--spline-cursor-x, 50%) var(--spline-cursor-y, 50%), rgba(35, 171, 255, 0.25), transparent 36%)",
            mixBlendMode: "screen",
            filter: "blur(2px)",
          }}
          aria-hidden
        />
        {!mounted ? <StaticBackdrop /> : null}

        {mounted && !showSpline ? <StaticBackdrop /> : null}

        {mounted && showSpline ? (
          <>
            <StaticBackdrop className="opacity-80" />
            <div
              className={cn(
                "absolute inset-0 z-[1] min-h-0 min-w-0 overflow-hidden",
                splinePointerEventsNone && "pointer-events-none"
              )}
            >
              <Suspense
                fallback={
                  <div className="absolute inset-0 overflow-hidden">
                    <StaticBackdrop />
                  </div>
                }
              >
                <SplineCanvas scene={scene} splinePointerEventsNone={splinePointerEventsNone} />
              </Suspense>
            </div>
            <div
              className={cn(
                "pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t to-transparent",
                scrimClassName ?? "from-background/80 via-background/25"
              )}
              aria-hidden
            />
          </>
        ) : null}
      </div>

      {children ? (
        <div
          className={cn(
            "relative z-10 flex min-h-0 w-full max-w-full flex-1 flex-col",
            contentClassName
          )}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
