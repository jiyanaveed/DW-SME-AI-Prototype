"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { Cpu, Radio, Stethoscope, Search, Target, ShieldAlert, ClipboardList } from "lucide-react";

import type { StationStatus } from "@/components/command-deck/status-light";
import { cn } from "@/lib/utils";

export type AgentModule = {
  id: string;
  title: string;
  href: string;
  status: StationStatus;
  statusLabel: string;
  /** One-line activity for compact orbit nodes (e.g. CommandCoreHeroV2). */
  activityLine?: string;
  /** Second line on the hero left strip; defaults to legacy copy when omitted. */
  stripSubtitle?: string;
  /** Emphasize as the primary station for this role (ring / stronger hover). */
  primary?: boolean;
};

type CommandDeckHeroProps = {
  eyebrow: string;
  title: string;
  lead: string;
  className?: string;
  agentModules?: AgentModule[];
};

const moduleMeta: Record<
  string,
  {
    accent: string;
    icon: ReactNode;
  }
> = {
  "clinical-tutor": {
    accent: "text-deck-cyan",
    icon: <Stethoscope className="h-4 w-4" aria-hidden />,
  },
  "evidence-analyst": {
    accent: "text-blue-400",
    icon: <Search className="h-4 w-4" aria-hidden />,
  },
  "exam-strategist": {
    accent: "text-violet-400",
    icon: <Target className="h-4 w-4" aria-hidden />,
  },
  "verification-guardian": {
    accent: "text-amber-400",
    icon: <ShieldAlert className="h-4 w-4" aria-hidden />,
  },
  "guideline-sentinel": {
    accent: "text-amber-200",
    icon: <ClipboardList className="h-4 w-4" aria-hidden />,
  },
};

function beamEnd(angleDeg: number, r: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: 50 + r * Math.cos(rad), y: 50 + r * Math.sin(rad) };
}

/** Static SVG strokes only — no CSS stroke animation (saves compositor work). */
function OrbitBeam({
  angleDeg,
  active,
  r = 38,
}: {
  angleDeg: number;
  active?: boolean;
  r?: number;
}) {
  const to = beamEnd(angleDeg, r);
  const from = { x: 50, y: 50 };
  const midX = (from.x + to.x) / 2 + (to.y < from.y ? -2 : 2);
  const midY = (from.y + to.y) / 2 + (to.x < from.x ? 1 : -1);
  const path = `M${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`;

  return (
    <path
      d={path}
      fill="none"
      stroke="url(#command-beam-gradient)"
      strokeWidth="0.85"
      strokeOpacity={active ? 0.65 : 0.38}
      className="max-lg:hidden motion-reduce:opacity-40"
      vectorEffect="non-scaling-stroke"
      strokeDasharray="3 12"
    />
  );
}

function AICore() {
  return (
    <div className="relative flex h-40 w-40 items-center justify-center sm:h-44 sm:w-44 md:h-48 md:w-48">
      <div className="absolute inset-0 rounded-full border border-deck-cyan/20 motion-safe:animate-orb-breathe motion-reduce:animate-none will-change-transform" />

      <div className="absolute inset-[10%] rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--primary)_35%,var(--background)),color-mix(in_oklch,var(--card)_80%,transparent))]" />

      <div className="absolute inset-[18%] rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--primary)_45%,transparent),transparent_65%)] opacity-90" />

      <div className="relative z-10 h-[4.25rem] w-[4.25rem] rounded-full border border-deck-cyan/45 bg-gradient-to-br from-primary/35 via-deck-gold/15 to-transparent p-2.5 sm:h-20 sm:w-20 sm:p-3">
        <svg viewBox="0 0 64 64" className="h-full w-full text-primary-foreground" aria-hidden>
          <circle cx="32" cy="22" r="3" fill="currentColor" className="opacity-90" />
          <path
            d="M28 36c2 2 6 2 8 0m-8-2c1 1.5 3 1.5 4 0"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="none"
            strokeLinecap="round"
            className="opacity-85"
          />
          <path
            d="M26 30c2-2 10-2 12 0"
            stroke="currentColor"
            strokeWidth="1"
            fill="none"
            strokeLinecap="round"
            className="opacity-70"
          />
          <path
            d="M20 40 Q32 35 44 40"
            stroke="currentColor"
            strokeWidth="1"
            fill="none"
            strokeLinecap="round"
            className="opacity-55"
          />
          <path
            d="M22 42 Q32 38 42 42"
            stroke="currentColor"
            strokeWidth="0.8"
            fill="none"
            strokeLinecap="round"
            className="opacity-40"
          />
        </svg>
      </div>

      <div className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--primary)_12%,transparent),transparent_70%)] motion-safe:animate-deck-pulse motion-reduce:animate-none motion-reduce:opacity-60" />

      <span className="pointer-events-none absolute -bottom-7 rounded-full border border-deck-cyan/35 bg-card px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-widest text-deck-cyan sm:-bottom-8 sm:px-3 sm:py-1 sm:text-[10px]">
        Autonomous core
      </span>
    </div>
  );
}

function satelliteStatusClass(status: StationStatus) {
  if (status === "active") {
    return "border-primary/45 bg-card ring-1 ring-primary/25";
  }
  if (status === "alert") {
    return "border-amber-400/50 bg-card ring-1 ring-amber-400/30";
  }
  return "border-border/70 bg-card/95";
}

function useHeroCursorGlow(rootRef: RefObject<HTMLDivElement | null>) {
  const cursorGlowRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  /** Local pixel position inside the hero (for translate3d) */
  const pendingRef = useRef({ x: 0, y: 0 });

  const flush = useCallback(() => {
    rafRef.current = null;
    const el = cursorGlowRef.current;
    if (!el) return;
    const { x, y } = pendingRef.current;
    el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
  }, []);

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      pendingRef.current = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
      if (rafRef.current == null) {
        rafRef.current = requestAnimationFrame(flush);
      }
    },
    [flush]
  );

  const onPointerLeave = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const root = rootRef.current;
    if (root) {
      const r = root.getBoundingClientRect();
      pendingRef.current = { x: r.width / 2, y: r.height / 2 };
    } else {
      pendingRef.current = { x: 0, y: 0 };
    }
    flush();
  }, [flush, rootRef]);

  useEffect(() => {
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return { cursorGlowRef, onPointerMove, onPointerLeave };
}

function centerCursorGlow(root: HTMLDivElement | null, glow: HTMLDivElement | null) {
  if (!root || !glow) return;
  const r = root.getBoundingClientRect();
  glow.style.transform = `translate3d(${r.width / 2}px, ${r.height / 2}px, 0) translate(-50%, -50%)`;
}

export function CommandDeckHero({ eyebrow, title, lead, className, agentModules }: CommandDeckHeroProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { cursorGlowRef, onPointerMove, onPointerLeave } = useHeroCursorGlow(rootRef);
  const [hoveredModule, setHoveredModule] = useState<string | null>(null);

  useLayoutEffect(() => {
    centerCursorGlow(rootRef.current, cursorGlowRef.current);
  }, [cursorGlowRef]);

  const orbitAngles =
    agentModules?.map((_, i, arr) => -90 + (360 / arr.length) * i) ?? [];

  const body = (
    <>
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {/* Soft follow glow: gradient only — no filter/backdrop-blur */}
        <div
          ref={cursorGlowRef}
          className="absolute left-0 top-0 h-44 w-44 rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--primary)_18%,transparent),transparent_68%)] sm:h-48 sm:w-48 [will-change:transform]"
          style={{ transform: "translate3d(0,0,0) translate(-50%, -50%)" }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle,color-mix(in_oklch,var(--card)_35%,var(--background)),var(--background))]" />
        <div className="pointer-events-none absolute bottom-4 left-4 rounded-md border border-border/60 bg-background/85 px-2 py-1 text-[10px] text-muted-foreground">
          Mission cluster: All systems nominal
        </div>
        <div className="pointer-events-none absolute right-4 top-4 rounded-md border border-border/60 bg-background/85 px-2 py-1 text-[10px] font-medium text-muted-foreground">
          Telemetry stream active
        </div>
      </div>

      <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--primary)_14%,transparent),transparent_68%)]" />
      <div className="pointer-events-none absolute -bottom-24 -left-12 h-48 w-48 rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--deck-gold)_10%,transparent),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,transparent_0%,color-mix(in_oklch,var(--primary)_8%,transparent)_18%,transparent_35%,color-mix(in_oklch,var(--deck-gold)_6%,transparent)_52%,transparent_85%)]" />

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-3">
          <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            <Radio className="size-3.5 text-deck-cyan" aria-hidden />
            {eyebrow}
          </p>
          <h2 className="text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{title}</h2>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{lead}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3 rounded-xl border border-border/60 bg-background/60 px-4 py-3 sm:flex-col sm:items-stretch">
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            <Cpu className="size-4 text-deck-cyan" aria-hidden />
            Autonomous mesh
          </div>
          <div className="h-px w-full bg-border/60 sm:block" />
          <p className="text-[11px] leading-snug text-muted-foreground">
            Five specialist agents · governed retrieval · session-linked telemetry
          </p>
        </div>
      </div>

      {agentModules?.length ? (
        <div className="relative mt-8">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:hidden">
            {agentModules.map((module) => {
              const meta = moduleMeta[module.id];
              if (!meta) return null;
              return (
                <Link
                  key={module.id}
                  href={module.href}
                  onMouseEnter={() => setHoveredModule(module.id)}
                  onMouseLeave={() => setHoveredModule(null)}
                  className={cn(
                    "flex min-h-[4.5rem] flex-col justify-center gap-1 rounded-xl border p-3 transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    satelliteStatusClass(module.status),
                    "hover:border-primary/35"
                  )}
                >
                  <div className={cn("flex items-center gap-2", meta.accent)}>{meta.icon}</div>
                  <p className="text-[10px] font-semibold leading-tight text-foreground">{module.title}</p>
                  <p className="text-[9px] text-muted-foreground">{module.statusLabel}</p>
                </Link>
              );
            })}
          </div>

          <div
            className="relative mx-auto hidden aspect-square w-full max-w-[min(100%,28rem)] [contain:layout_style] md:block md:max-w-[min(100%,40rem)]"
            style={
              {
                "--orbit-r": "clamp(7rem, 22vmin, 11rem)",
              } as CSSProperties
            }
          >
            <svg
              className="pointer-events-none absolute inset-0 -z-10 h-full w-full max-lg:hidden"
              viewBox="0 0 100 100"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden
            >
              <defs>
                <linearGradient id="command-beam-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="color-mix(in oklch, var(--primary) 70%, transparent)" />
                  <stop offset="100%" stopColor="color-mix(in oklch, var(--deck-gold) 65%, transparent)" />
                </linearGradient>
              </defs>
              {agentModules.map((module, i) => {
                const angle = orbitAngles[i];
                if (angle === undefined) return null;
                return (
                  <OrbitBeam
                    key={`beam-${module.id}`}
                    angleDeg={angle}
                    active={hoveredModule === module.id}
                  />
                );
              })}
            </svg>

            <div className="absolute inset-0 flex items-center justify-center">
              <AICore />
            </div>

            {agentModules.map((module, i) => {
              const meta = moduleMeta[module.id];
              const angle = orbitAngles[i];
              if (!meta || angle === undefined) return null;

              return (
                <div
                  key={module.id}
                  className="absolute left-1/2 top-1/2 h-0 w-0"
                  style={{
                    transform: `rotate(${angle}deg) translateY(calc(-1 * var(--orbit-r))) rotate(${-angle}deg)`,
                  }}
                >
                  <Link
                    href={module.href}
                    onMouseEnter={() => setHoveredModule(module.id)}
                    onMouseLeave={() => setHoveredModule(null)}
                    className={cn(
                      "absolute flex max-w-[11rem] -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border p-2.5 text-left transition-transform duration-200 will-change-transform",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                      "hover:scale-[1.02] hover:border-primary/45",
                      satelliteStatusClass(module.status)
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary",
                        meta.accent
                      )}
                    >
                      {meta.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-semibold uppercase leading-tight tracking-wide text-foreground">
                        {module.title}
                      </p>
                      <p className="text-[9px] leading-tight text-muted-foreground">{module.statusLabel}</p>
                    </div>
                  </Link>
                </div>
              );
            })}

            <div className="pointer-events-none absolute inset-[8%] rounded-full border border-border/25" />
          </div>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-center sm:gap-6">
        <div className="flex items-center gap-2 rounded-lg border border-border/40 bg-background/70 px-3 py-2 text-xs">
          <div className="h-2 w-2 rounded-full bg-deck-cyan/80" />
          <span className="text-muted-foreground">Agent mesh active</span>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-border/40 bg-background/70 px-3 py-2 text-xs">
          <div className="h-2 w-2 rounded-full bg-amber-400/60" />
          <span className="text-muted-foreground">Governed retrieval online</span>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-border/40 bg-background/70 px-3 py-2 text-xs">
          <div className="h-2 w-2 rounded-full bg-deck-gold/70" />
          <span className="text-muted-foreground">Session telemetry streaming</span>
        </div>
      </div>
    </>
  );

  return (
    <div
      ref={rootRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className={cn(
        "relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-br from-card/95 via-card/80 to-background p-6 shadow-lg sm:p-8",
        className
      )}
    >
      {body}
    </div>
  );
}
