/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import {
  BarChart3,
  BookOpen,
  Brain,
  Cpu,
  GraduationCap,
  Library,
  Presentation,
  Shield,
  Stethoscope,
  Search,
  ShieldAlert,
  Target,
  ClipboardList,
} from "lucide-react";

import type { StationStatus } from "@/components/command-deck/status-light";
import type { AgentModule } from "@/components/dashboard/command-deck-hero";
import AgentAvatar from "@/components/AgentAvatar";
import Monolith from "@/components/Monolith";
import type { AgentId } from "@/hooks/useAgentAnimation";
import { cn } from "@/lib/utils";

export type { AgentModule };

/** Hub in SVG / %-position space (0–100); aligned with monolith attach point (center-right). */
const CALLOUT_HUB = { x: 63.5, y: 50 };
const LINE_R_IN = 7.25;
const LINE_R_OUT = 31.75;
const CARD_ANCHOR_R = 36.25;

type CalloutMeta = {
  accent: string;
  icon: ReactNode;
  bar: string;
  iconWell: string;
  hoverGlow: string;
};

const CALLOUT_META: Record<string, CalloutMeta> = {
  "clinical-tutor": {
    accent: "text-deck-cyan",
    bar: "border-l border-l-deck-cyan/55",
    iconWell: "border-deck-cyan/30 bg-deck-cyan/10",
    hoverGlow: "ring-1 ring-deck-cyan/22",
    icon: <Stethoscope className="h-3 w-3" aria-hidden />,
  },
  "evidence-analyst": {
    accent: "text-sky-400",
    bar: "border-l border-l-sky-400/50",
    iconWell: "border-sky-400/22 bg-sky-500/08",
    hoverGlow: "ring-1 ring-sky-400/20",
    icon: <Search className="h-3 w-3" aria-hidden />,
  },
  "exam-strategist": {
    accent: "text-violet-400",
    bar: "border-l border-l-violet-400/45",
    iconWell: "border-violet-400/22 bg-violet-500/08",
    hoverGlow: "ring-1 ring-violet-400/18",
    icon: <Target className="h-3 w-3" aria-hidden />,
  },
  "verification-guardian": {
    accent: "text-amber-400",
    bar: "border-l border-l-amber-400/50",
    iconWell: "border-amber-400/25 bg-amber-500/08",
    hoverGlow: "ring-1 ring-amber-400/18",
    icon: <ShieldAlert className="h-3 w-3" aria-hidden />,
  },
  "guideline-sentinel": {
    accent: "text-teal-400",
    bar: "border-l border-l-teal-400/50",
    iconWell: "border-teal-400/22 bg-teal-500/08",
    hoverGlow: "ring-1 ring-teal-400/20",
    icon: <ClipboardList className="h-3 w-3" aria-hidden />,
  },
  "student-course": {
    accent: "text-sky-400",
    bar: "border-l border-l-sky-400/50",
    iconWell: "border-sky-400/22 bg-sky-500/08",
    hoverGlow: "ring-1 ring-sky-400/20",
    icon: <GraduationCap className="h-3 w-3" aria-hidden />,
  },
  "student-mock": {
    accent: "text-violet-400",
    bar: "border-l border-l-violet-400/45",
    iconWell: "border-violet-400/22 bg-violet-500/08",
    hoverGlow: "ring-1 ring-violet-400/18",
    icon: <Target className="h-3 w-3" aria-hidden />,
  },
  "student-recall": {
    accent: "text-amber-400",
    bar: "border-l border-l-amber-400/50",
    iconWell: "border-amber-400/25 bg-amber-500/08",
    hoverGlow: "ring-1 ring-amber-400/18",
    icon: <Brain className="h-3 w-3" aria-hidden />,
  },
  "student-ai": {
    accent: "text-deck-cyan",
    bar: "border-l border-l-deck-cyan/55",
    iconWell: "border-deck-cyan/30 bg-deck-cyan/10",
    hoverGlow: "ring-1 ring-deck-cyan/22",
    icon: <Stethoscope className="h-3 w-3" aria-hidden />,
  },
  "student-progress": {
    accent: "text-emerald-400",
    bar: "border-l border-l-emerald-400/50",
    iconWell: "border-emerald-400/22 bg-emerald-500/08",
    hoverGlow: "ring-1 ring-emerald-400/20",
    icon: <BarChart3 className="h-3 w-3" aria-hidden />,
  },
};

const FALLBACK_CALLOUT_META: CalloutMeta = {
  accent: "text-muted-foreground",
  bar: "border-l border-l-border/60",
  iconWell: "border-border/40 bg-muted/30",
  hoverGlow: "ring-1 ring-border/25",
  icon: <Cpu className="h-3 w-3" aria-hidden />,
};

const LINE_STROKE_IDLE: Record<string, string> = {
  "clinical-tutor": "rgba(34, 211, 238, 0.22)",
  "evidence-analyst": "rgba(56, 189, 248, 0.2)",
  "exam-strategist": "rgba(167, 139, 250, 0.2)",
  "verification-guardian": "rgba(251, 191, 36, 0.2)",
  "guideline-sentinel": "rgba(45, 212, 191, 0.22)",
};

const LINE_STROKE_HOVER: Record<string, string> = {
  "clinical-tutor": "rgba(165, 243, 252, 0.72)",
  "evidence-analyst": "rgba(186, 230, 253, 0.68)",
  "exam-strategist": "rgba(221, 214, 254, 0.7)",
  "verification-guardian": "rgba(254, 240, 138, 0.68)",
  "guideline-sentinel": "rgba(153, 246, 228, 0.7)",
};

const LINE_STROKE_FALLBACK_IDLE = "rgba(148, 163, 184, 0.16)";
const LINE_STROKE_FALLBACK_HOVER = "rgba(226, 232, 240, 0.62)";

/**
 * Polar convention: deg 0 → top of hub; increasing deg sweeps clockwise.
 * Symmetric 140° arc centered on 180° (left field) — equal spacing for any count.
 */
function calloutAnglesForCount(n: number): number[] {
  if (n <= 0) return [];
  if (n === 1) return [180];
  const spanDeg = 140;
  const step = spanDeg / (n - 1);
  const start = 180 - spanDeg / 2;
  return Array.from({ length: n }, (_, i) => start + step * i);
}

function radialPoint(deg: number, r: number) {
  const rad = ((deg + 90) * Math.PI) / 180;
  return {
    x: CALLOUT_HUB.x + r * Math.sin(rad),
    y: CALLOUT_HUB.y - r * Math.cos(rad),
  };
}

/** Thin radial spokes from hub to callout anchors — no dash animation, stroke transitions only. */
function MonolithRadialConnectors({
  modules,
  angles,
  hoveredId,
}: {
  modules: AgentModule[];
  angles: number[];
  hoveredId: string | null;
}) {
  const maskId = useId().replace(/:/g, "");

  return (
    <svg
      className="pointer-events-none absolute inset-0 z-[5] hidden h-full w-full md:block"
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
    >
      <defs>
        <mask id={`${maskId}-hub`} maskUnits="userSpaceOnUse">
          <rect width="100" height="100" fill="white" />
          <ellipse cx={CALLOUT_HUB.x} cy={CALLOUT_HUB.y} rx="7.5" ry="11.5" fill="black" />
        </mask>
      </defs>
      <g mask={`url(#${maskId}-hub)`}>
        {modules.map((m, i) => {
          const deg = angles[i];
          if (deg === undefined) return null;
          const a = radialPoint(deg, LINE_R_IN);
          const b = radialPoint(deg, LINE_R_OUT);
          const active = hoveredId === m.id;
          const idle = LINE_STROKE_IDLE[m.id] ?? LINE_STROKE_FALLBACK_IDLE;
          const hi = LINE_STROKE_HOVER[m.id] ?? LINE_STROKE_FALLBACK_HOVER;
          return (
            <line
              key={m.id}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={active ? hi : idle}
              strokeWidth={active ? 0.72 : 0.34}
              strokeLinecap="round"
              vectorEffect="nonScalingStroke"
              className="transition-[stroke,stroke-width] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
          );
        })}
      </g>
    </svg>
  );
}

/** Compact lane indicators — no outer glow (keeps callout chrome quiet). */
function calloutStatusDot(status: StationStatus) {
  if (status === "active") return "bg-deck-cyan/90";
  if (status === "alert") return "bg-amber-500/90";
  return "bg-muted-foreground/45";
}

function MonolithCalloutLink({
  module,
  meta,
  hoveredId,
  setHoveredId,
  className,
  style,
}: {
  module: AgentModule;
  meta: CalloutMeta;
  hoveredId: string | null;
  setHoveredId: (id: string | null) => void;
  className?: string;
  style?: CSSProperties;
}) {
  const hovered = hoveredId === module.id;
  const activity = module.activityLine ?? module.statusLabel;
  return (
    <Link
      href={module.href}
      title={`${module.title} · ${module.statusLabel}`}
      onMouseEnter={() => setHoveredId(module.id)}
      onMouseLeave={() => setHoveredId(null)}
      style={style}
      className={cn(
        "group/callout rounded-md border border-border/35 bg-background/[0.97] px-2 py-1.5 transition-[border-color,background-color,ring-color] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
        module.status === "active" && "border-primary/18",
        module.status === "alert" && "border-amber-400/22",
        meta.bar,
        hovered && cn("border-border/55 bg-background", meta.hoverGlow),
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className
      )}
    >
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "flex h-6 w-6 shrink-0 items-center justify-center rounded border transition-colors duration-200",
            meta.iconWell,
            meta.accent,
            "group-hover/callout:border-opacity-80"
          )}
        >
          {meta.icon}
        </span>
        <div className="min-w-0 flex-1 text-left">
          <div className="flex items-center gap-1">
            <span className="truncate text-[10px] font-semibold leading-none tracking-tight text-foreground transition-colors duration-200 group-hover/callout:text-foreground">
              {module.title}
            </span>
            <span className={cn("size-1 shrink-0 rounded-full", calloutStatusDot(module.status))} aria-hidden />
            <span className="sr-only">{module.statusLabel}</span>
          </div>
          <p className="mt-0.5 line-clamp-1 text-[9px] leading-tight text-muted-foreground transition-colors duration-200 group-hover/callout:text-muted-foreground">
            {activity}
          </p>
        </div>
      </div>
    </Link>
  );
}

export type CommandCoreHeroV2Props = {
  eyebrow: string;
  title: string;
  lead: string;
  className?: string;
  agentModules?: AgentModule[];
  /** Learning-oriented hero strips ops language (mesh / governed RAG pills). */
  heroTone?: "operations" | "learning";
  /** Center label above the monolith canvas (e.g. LEARNING HUB). */
  hubLabel?: string;
  /** Product narrative for status pills when not in learning tone. */
  hubMode?: "learning" | "teaching" | "knowledge" | "governance";
};

const SPOTLIGHT_VISIBLE_OPACITY = "0.22";

const MONOLITH_BASE_ROTATE_X = 3.5;
const MONOLITH_MAX_YAW = 3.85;
const MONOLITH_MAX_PITCH = 2.55;
const NODE_TILT_YAW = 3.05;
const NODE_TILT_PITCH = 2.05;
const MONOLITH_TILT_SMOOTH = 0.1;
const MONOLITH_TILT_EPSILON = 0.04;

type HeroMonolithTiltInput = {
  hoveredCalloutId: string | null;
  modules: AgentModule[] | undefined;
  calloutAnglesDeg: number[];
};

/**
 * Spotlight + monolith tilt via refs and rAF only (no pointer-driven React state).
 */
function useHeroPointerPresence(heroRef: RefObject<HTMLElement | null>, input: HeroMonolithTiltInput) {
  const inputRef = useRef(input);
  inputRef.current = input;

  const spotlightRef = useRef<HTMLDivElement>(null);
  const cursorTiltRef = useRef<HTMLDivElement>(null);
  const spotlightRafRef = useRef<number | null>(null);
  const tiltRafRef = useRef<number | null>(null);
  const pendingRef = useRef({ x: 0, y: 0 });
  const pointerNormRef = useRef({ nx: 0, ny: 0 });
  const tiltTargetRef = useRef({ pitch: 0, yaw: 0 });
  const tiltSmoothRef = useRef({ pitch: 0, yaw: 0 });
  const reduceMotionRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduceMotionRef.current = mq.matches;
    const onChange = () => {
      reduceMotionRef.current = mq.matches;
      const tilt = cursorTiltRef.current;
      if (tilt && mq.matches) tilt.style.removeProperty("transform");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const flushSpotlight = useCallback(() => {
    spotlightRafRef.current = null;
    const el = spotlightRef.current;
    if (!el) return;
    const { x, y } = pendingRef.current;
    el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
  }, []);

  const runTiltFrame = useCallback(() => {
    tiltRafRef.current = null;
    const el = cursorTiltRef.current;
    if (!el || reduceMotionRef.current) return;

    const tgt = tiltTargetRef.current;
    const cur = tiltSmoothRef.current;
    const k = MONOLITH_TILT_SMOOTH;
    cur.pitch += (tgt.pitch - cur.pitch) * k;
    cur.yaw += (tgt.yaw - cur.yaw) * k;

    el.style.transform = `rotateX(${MONOLITH_BASE_ROTATE_X + cur.pitch}deg) rotateY(${cur.yaw}deg)`;

    const settled =
      Math.abs(tgt.pitch - cur.pitch) < MONOLITH_TILT_EPSILON &&
      Math.abs(tgt.yaw - cur.yaw) < MONOLITH_TILT_EPSILON;
    if (!settled) {
      tiltRafRef.current = requestAnimationFrame(runTiltFrame);
    }
  }, []);

  const scheduleTilt = useCallback(() => {
    if (reduceMotionRef.current) return;
    if (tiltRafRef.current == null) {
      tiltRafRef.current = requestAnimationFrame(runTiltFrame);
    }
  }, [runTiltFrame]);

  const recomputeTiltTarget = useCallback((nx: number, ny: number) => {
    const { hoveredCalloutId, modules, calloutAnglesDeg } = inputRef.current;
    if (hoveredCalloutId && modules && modules.length > 0) {
      const idx = modules.findIndex((m) => m.id === hoveredCalloutId);
      const deg = idx >= 0 ? calloutAnglesDeg[idx] : undefined;
      if (deg !== undefined) {
        const rad = ((deg + 90) * Math.PI) / 180;
        tiltTargetRef.current = {
          pitch: Math.cos(rad) * NODE_TILT_PITCH,
          yaw: Math.sin(rad) * NODE_TILT_YAW,
        };
        return;
      }
    }
    tiltTargetRef.current = {
      pitch: -ny * MONOLITH_MAX_PITCH,
      yaw: nx * MONOLITH_MAX_YAW,
    };
  }, []);

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      pendingRef.current = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
      if (spotlightRafRef.current == null) {
        spotlightRafRef.current = requestAnimationFrame(flushSpotlight);
      }

      const w = rect.width || 1;
      const h = rect.height || 1;
      const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / w - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / h - 0.5) * 2));
      pointerNormRef.current = { nx, ny };
      recomputeTiltTarget(nx, ny);
      scheduleTilt();
    },
    [flushSpotlight, recomputeTiltTarget, scheduleTilt]
  );

  useEffect(() => {
    const { nx, ny } = pointerNormRef.current;
    recomputeTiltTarget(nx, ny);
    scheduleTilt();
  }, [input.hoveredCalloutId, recomputeTiltTarget, scheduleTilt]);

  const onPointerEnter = useCallback(() => {
    const spot = spotlightRef.current;
    if (spot) spot.style.opacity = SPOTLIGHT_VISIBLE_OPACITY;
  }, []);

  const onPointerLeave = useCallback(() => {
    if (spotlightRafRef.current != null) {
      cancelAnimationFrame(spotlightRafRef.current);
      spotlightRafRef.current = null;
    }
    const root = heroRef.current;
    const spot = spotlightRef.current;
    if (spot) spot.style.opacity = "0";
    if (root) {
      const r = root.getBoundingClientRect();
      pendingRef.current = { x: r.width / 2, y: r.height / 2 };
      flushSpotlight();
    }
    tiltTargetRef.current = { pitch: 0, yaw: 0 };
    scheduleTilt();
  }, [flushSpotlight, heroRef, scheduleTilt]);

  useEffect(() => {
    return () => {
      if (spotlightRafRef.current != null) cancelAnimationFrame(spotlightRafRef.current);
      if (tiltRafRef.current != null) cancelAnimationFrame(tiltRafRef.current);
    };
  }, []);

  useLayoutEffect(() => {
    if (typeof window !== "undefined") {
      reduceMotionRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    const root = heroRef.current;
    const spot = spotlightRef.current;
    const tilt = cursorTiltRef.current;
    if (!root || !spot) return;
    const r = root.getBoundingClientRect();
    pendingRef.current = { x: r.width / 2, y: r.height / 2 };
    flushSpotlight();
    spot.style.opacity = "0";
    if (tilt) {
      tiltSmoothRef.current = { pitch: 0, yaw: 0 };
      tiltTargetRef.current = { pitch: 0, yaw: 0 };
      if (reduceMotionRef.current) {
        tilt.style.removeProperty("transform");
      } else {
        tilt.style.transform = `rotateX(${MONOLITH_BASE_ROTATE_X}deg) rotateY(0deg)`;
      }
    }
  }, [heroRef, flushSpotlight]);

  return { spotlightRef, cursorTiltRef, onPointerMove, onPointerEnter, onPointerLeave };
}

function stripSecondLine(mod: AgentModule | undefined, fallback: string) {
  if (!mod) return fallback;
  if (mod.stripSubtitle) return mod.stripSubtitle;
  if (mod.activityLine) {
    const t = mod.activityLine.replace(/\s+/g, " ").trim();
    return t.length > 52 ? `${t.slice(0, 49)}…` : t;
  }
  return fallback;
}

function stripPurposeLine(mod: AgentModule | undefined, hovered: boolean) {
  if (!mod) return "";
  if (hovered && mod.activityLine) {
    const t = mod.activityLine.replace(/\s+/g, " ").trim();
    return t.length > 56 ? `${t.slice(0, 53)}…` : t;
  }
  return stripSecondLine(mod, mod.statusLabel);
}

function HubStatusPills({
  hubMode,
  heroTone,
  stationCount,
}: {
  hubMode: NonNullable<CommandCoreHeroV2Props["hubMode"]>;
  heroTone: "operations" | "learning";
  stationCount: number;
}) {
  const n = stationCount || 6;
  if (heroTone === "learning") {
    return (
      <>
        <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[color-mix(in_oklch,var(--accent)_35%,transparent)] px-[10px] py-[4px] font-mono text-[10px] text-[var(--accent)]">
          <span className="size-1 rounded-full bg-deck-cyan/75" aria-hidden />
          Evidence-grounded study
        </span>
        <span className="text-border/40" aria-hidden>
          ·
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[color-mix(in_oklch,var(--accent)_35%,transparent)] px-[10px] py-[4px] font-mono text-[10px] text-[var(--accent)]">
          <span className="size-1 rounded-full bg-muted-foreground/35" aria-hidden />
          Spaced practice
        </span>
        <span className="text-border/40" aria-hidden>
          ·
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--b2)] px-[10px] py-[4px] font-mono text-[10px] text-[var(--t3)]">
          <BookOpen className="size-2.5 opacity-80" aria-hidden />
          {n} priority modules
        </span>
      </>
    );
  }
  if (hubMode === "teaching") {
    return (
      <>
        <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[color-mix(in_oklch,var(--accent)_35%,transparent)] px-[10px] py-[4px] font-mono text-[10px] text-[var(--accent)]">
          <span className="size-1 rounded-full bg-deck-cyan/75" aria-hidden />
          Review-first workflow
        </span>
        <span className="text-border/40" aria-hidden>
          ·
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[color-mix(in_oklch,var(--accent)_35%,transparent)] px-[10px] py-[4px] font-mono text-[10px] text-[var(--accent)]">
          <span className="size-1 rounded-full bg-muted-foreground/35" aria-hidden />
          Guideline alignment
        </span>
        <span className="text-border/40" aria-hidden>
          ·
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--b2)] px-[10px] py-[4px] font-mono text-[10px] text-[var(--t3)]">
          <Presentation className="size-2.5 opacity-80" aria-hidden />
          {n} teaching stations
        </span>
      </>
    );
  }
  if (hubMode === "governance") {
    return (
      <>
        <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[color-mix(in_oklch,var(--accent)_35%,transparent)] px-[10px] py-[4px] font-mono text-[10px] text-[var(--accent)]">
          <Shield className="size-2.5 opacity-90" aria-hidden />
          Audit-ready visibility
        </span>
        <span className="text-border/40" aria-hidden>
          ·
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[color-mix(in_oklch,var(--accent)_35%,transparent)] px-[10px] py-[4px] font-mono text-[10px] text-[var(--accent)]">
          <span className="size-1 rounded-full bg-muted-foreground/35" aria-hidden />
          Policy & tiers
        </span>
        <span className="text-border/40" aria-hidden>
          ·
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--b2)] px-[10px] py-[4px] font-mono text-[10px] text-[var(--t3)]">
          <Library className="size-2.5 opacity-80" aria-hidden />
          {n} oversight modules
        </span>
      </>
    );
  }
  /* knowledge (admin) */
  return (
    <>
      <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[color-mix(in_oklch,var(--accent)_35%,transparent)] px-[10px] py-[4px] font-mono text-[10px] text-[var(--accent)]">
        <span className="size-1 rounded-full bg-deck-cyan/75" aria-hidden />
        Ingestion & corpus health
      </span>
      <span className="text-border/40" aria-hidden>
        ·
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[color-mix(in_oklch,var(--accent)_35%,transparent)] px-[10px] py-[4px] font-mono text-[10px] text-[var(--accent)]">
        <span className="size-1 rounded-full bg-muted-foreground/35" aria-hidden />
        Governed retrieval
      </span>
      <span className="text-border/40" aria-hidden>
        ·
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--b2)] px-[10px] py-[4px] font-mono text-[10px] text-[var(--t3)]">
        <Library className="size-2.5 opacity-80" aria-hidden />
        {n} operations modules
      </span>
    </>
  );
}

const HUB_AGENT_COLORS = ["#F87171", "#FBBF24", "#2DD4BF", "#2DD4BF", "#2DD4BF", "#A78BFA"] as const;

export function CommandCoreHeroV2({
  eyebrow,
  title,
  lead,
  className,
  agentModules,
  heroTone = "operations",
  hubLabel = "HUB",
  hubMode = "knowledge",
}: CommandCoreHeroV2Props) {
  const heroRef = useRef<HTMLElement>(null);
  const [hoveredCalloutId, setHoveredCalloutId] = useState<string | null>(null);
  const [rowHoverState, setRowHoverState] = useState<boolean[]>(() => Array(6).fill(false));
  const rowRef0 = useRef<HTMLDivElement>(null);
  const rowRef1 = useRef<HTMLDivElement>(null);
  const rowRef2 = useRef<HTMLDivElement>(null);
  const rowRef3 = useRef<HTMLDivElement>(null);
  const rowRef4 = useRef<HTMLDivElement>(null);
  const rowRef5 = useRef<HTMLDivElement>(null);
  const agentRowRefs: React.RefObject<HTMLElement | null>[] = [
    rowRef0 as React.RefObject<HTMLElement | null>,
    rowRef1 as React.RefObject<HTMLElement | null>,
    rowRef2 as React.RefObject<HTMLElement | null>,
    rowRef3 as React.RefObject<HTMLElement | null>,
    rowRef4 as React.RefObject<HTMLElement | null>,
    rowRef5 as React.RefObject<HTMLElement | null>,
  ];
  const rowModules = (agentModules ?? []).slice(0, 6);
  const agentColors = HUB_AGENT_COLORS.slice(0, Math.max(rowModules.length, 1));
  const n = rowModules.length;
  const angles = n > 0 ? calloutAnglesForCount(n) : [];

  const { spotlightRef, onPointerMove, onPointerEnter, onPointerLeave } = useHeroPointerPresence(heroRef, {
    hoveredCalloutId,
    modules: rowModules,
    calloutAnglesDeg: angles,
  });

  const rowRefList = [rowRef0, rowRef1, rowRef2, rowRef3, rowRef4, rowRef5];
  const EyebrowIcon =
    hubMode === "learning"
      ? GraduationCap
      : hubMode === "teaching"
        ? Presentation
        : hubMode === "knowledge"
          ? Library
          : Shield;

  return (
    <article
      ref={heroRef}
      onPointerMove={onPointerMove}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      className={cn(
        "relative overflow-hidden rounded-[14px] border border-[var(--b1)] bg-[var(--bg-raised)]",
        className
      )}
    >
      <div
        aria-hidden
        data-command-core-layer="background"
        className="pointer-events-none absolute inset-0 z-0"
      >
        <div className="deck-bg-grid absolute inset-0 opacity-[0.085] sm:opacity-[0.1]" />
        <div className="absolute inset-0 bg-gradient-to-br from-card/25 via-background/48 to-background" />
        <div
          ref={spotlightRef}
          data-command-core-spotlight
          className="absolute left-0 top-0 size-[11rem] rounded-full transition-opacity duration-[380ms] ease-out motion-reduce:transition-none sm:size-[13rem]"
          style={{
            opacity: 0,
            transform: "translate3d(0,0,0) translate(-50%, -50%)",
            background:
              "radial-gradient(circle at center, color-mix(in oklch, var(--deck-cyan) 11%, transparent) 0%, color-mix(in oklch, var(--primary) 5%, transparent) 48%, transparent 68%)",
          }}
          aria-hidden
        />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-border/32 to-transparent" />
      </div>

      <div className="relative z-10 grid min-h-[420px] grid-cols-1 lg:grid-cols-[1fr_1fr]">
        <header
          data-command-core-layer="operational"
          className="flex flex-col justify-center space-y-2.5 px-[28px] py-[32px] lg:max-w-none lg:space-y-3"
        >
          <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <EyebrowIcon className="size-3 shrink-0 text-muted-foreground/80" aria-hidden />
            {eyebrow}
          </p>
          <h2 className="text-balance text-[28px] font-light tracking-tight leading-[1.2] text-[var(--t1)]">
            {title}
          </h2>
          <p className="text-balance text-[13px] leading-[1.75] text-muted-foreground">{lead}</p>
          <div
            role="status"
            aria-label={
              heroTone === "learning"
                ? "Learning workspace — study workflow signals"
                : hubMode === "teaching"
                  ? "Teaching workspace — instructional workflow signals"
                  : hubMode === "governance"
                    ? "Governance workspace — policy and audit signals"
                    : "Knowledge operations — corpus and compliance signals"
            }
            className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-border/22 pt-2.5 text-[10px] leading-none text-muted-foreground/90"
          >
            <HubStatusPills hubMode={hubMode} heroTone={heroTone} stationCount={n} />
          </div>
        </header>

        <div className="relative h-full min-h-[420px] w-full overflow-hidden bg-[var(--bg-page)]">
          <div data-command-core-layer="stage" className="relative h-full min-h-[420px] w-full">
            <div className="relative flex h-full w-full flex-1 overflow-hidden bg-[var(--bg-page)]">
              <Monolith
                hubLabel={hubLabel}
                orbitCount={n}
                agentColors={agentColors}
                agentRowRefs={agentRowRefs}
              />

              <div className="absolute bottom-0 left-0 top-0 z-20 w-[180px] pl-[12px] pr-0 py-[16px]">
                <div className="flex h-full flex-col justify-center gap-2">
                  {rowModules.map((laneModule, i) => {
                    const stripTitle = laneModule.title;
                    const hovered = rowHoverState[i] === true;
                    const stripSub = stripPurposeLine(laneModule, hovered);
                    return (
                      <Link
                        key={laneModule.id}
                        href={laneModule.href}
                        title={laneModule.activityLine ?? `${laneModule.title} — ${laneModule.stripSubtitle ?? laneModule.statusLabel}`}
                        onMouseEnter={() => {
                          setRowHoverState((prev) => prev.map((v, idx) => (idx === i ? true : v)));
                          setHoveredCalloutId(laneModule.id);
                        }}
                        onMouseLeave={() => {
                          setRowHoverState((prev) => prev.map((v, idx) => (idx === i ? false : v)));
                          setHoveredCalloutId(null);
                        }}
                        className="block"
                      >
                        <div
                          ref={rowRefList[i]!}
                          className={cn(
                            "flex min-h-[54px] cursor-pointer items-center gap-[10px] rounded-[8px] border px-[10px] py-[8px] transition-all duration-[150ms] ease-[ease]",
                            laneModule.primary
                              ? "border-primary/28 bg-primary/[0.07] shadow-[0_0_0_1px_color-mix(in_oklch,var(--primary)_22%,transparent)] hover:bg-primary/[0.1]"
                              : "border-transparent hover:bg-[rgba(255,255,255,0.035)]"
                          )}
                        >
                          <AgentAvatar
                            agentId={i as AgentId}
                            size={48}
                            isHovered={hovered}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="max-w-[100px] truncate text-[11px] font-medium text-[var(--t1)]">{stripTitle}</p>
                            <p className="max-w-[100px] truncate text-[9px] text-[var(--t3)]">{stripSub}</p>
                          </div>
                          <span
                            className={cn(
                              "h-[5px] w-[5px] shrink-0 rounded-full transition-transform duration-200",
                              laneModule.primary && "ring-2 ring-primary/40 ring-offset-2 ring-offset-background"
                            )}
                            style={{ background: agentColors[i] ?? agentColors[0] }}
                            aria-hidden
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
