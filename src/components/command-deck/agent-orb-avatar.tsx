"use client";

import type { AgentOrbId } from "@/lib/app-ui-config";
import { cn } from "@/lib/utils";

import type { StationStatus } from "./status-light";

type AgentOrbAvatarProps = {
  agentId: AgentOrbId;
  status: StationStatus;
  className?: string;
};

/** Abstract non-figurative identity marks — SVG + CSS only, GPU-friendly. */
export function AgentOrbAvatar({ agentId, status, className }: AgentOrbAvatarProps) {
  return (
    <div
      className={cn(
        "relative flex size-[52px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-background/40",
        status === "alert" && "border-amber-500/40",
        status === "active" && "border-primary/35",
        className
      )}
      aria-hidden
    >
      <span
        className={cn(
          "pointer-events-none absolute inset-0 rounded-xl bg-[radial-gradient(circle_at_50%_38%,color-mix(in_oklch,var(--primary)_22%,transparent),transparent_62%)]",
          status === "idle" && "opacity-50",
          status === "active" && "motion-safe:animate-orb-breathe opacity-90",
          status === "alert" && "motion-safe:animate-orb-alert opacity-95"
        )}
      />
      {agentId === "clinical-tutor" ? <OrbClinical /> : null}
      {agentId === "evidence-analyst" ? <OrbEvidence /> : null}
      {agentId === "exam-strategist" ? <OrbExam /> : null}
      {agentId === "verification-guardian" ? <OrbVerify /> : null}
      {agentId === "guideline-sentinel" ? <OrbGuideline /> : null}
    </div>
  );
}

function OrbClinical() {
  return (
    <svg viewBox="0 0 48 48" className="relative z-[1] size-10" fill="none" aria-hidden>
      <defs>
        <radialGradient id="ct-core" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="var(--deck-cyan)" stopOpacity="0.95" />
          <stop offset="100%" stopColor="var(--deck-cyan)" stopOpacity="0.15" />
        </radialGradient>
        <linearGradient id="ct-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--deck-cyan)" stopOpacity="0.5" />
          <stop offset="100%" stopColor="var(--deck-gold)" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="14" fill="url(#ct-core)" opacity="0.85" />
      <circle cx="24" cy="24" r="18" stroke="url(#ct-ring)" strokeWidth="1" opacity="0.7" />
      <circle cx="24" cy="24" r="22" stroke="var(--deck-cyan)" strokeWidth="0.5" opacity="0.25" />
      <path
        d="M24 14v20M18 20h12M18 28h12"
        stroke="var(--foreground)"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.35"
      />
    </svg>
  );
}

function OrbEvidence() {
  return (
    <svg viewBox="0 0 48 48" className="relative z-[1] size-10" fill="none" aria-hidden>
      <defs>
        <linearGradient id="ev-grid" x1="0" y1="0" x2="48" y2="48">
          <stop offset="0%" stopColor="var(--deck-cyan)" stopOpacity="0.4" />
          <stop offset="100%" stopColor="var(--deck-gold)" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <rect x="12" y="12" width="24" height="24" rx="3" stroke="url(#ev-grid)" strokeWidth="1" opacity="0.85" />
      <path d="M16 20h16M16 24h16M16 28h10" stroke="var(--muted-foreground)" strokeWidth="0.75" opacity="0.6" />
      <circle cx="30" cy="30" r="3" stroke="var(--deck-cyan)" strokeWidth="1" opacity="0.8" />
    </svg>
  );
}

function OrbExam() {
  return (
    <svg viewBox="0 0 48 48" className="relative z-[1] size-10" fill="none" aria-hidden>
      <path
        d="M10 32 Q16 18 24 26 T38 14"
        stroke="var(--deck-cyan)"
        strokeWidth="1.5"
        fill="none"
        opacity="0.75"
        strokeLinecap="round"
      />
      <rect x="12" y="30" width="4" height="8" rx="1" fill="var(--deck-gold)" opacity="0.65" />
      <rect x="18" y="26" width="4" height="12" rx="1" fill="var(--deck-cyan)" opacity="0.55" />
      <rect x="24" y="22" width="4" height="16" rx="1" fill="var(--deck-gold)" opacity="0.5" />
      <rect x="30" y="18" width="4" height="20" rx="1" fill="var(--deck-cyan)" opacity="0.45" />
    </svg>
  );
}

function OrbVerify() {
  return (
    <svg viewBox="0 0 48 48" className="relative z-[1] size-10" fill="none" aria-hidden>
      <circle cx="24" cy="24" r="16" stroke="var(--deck-cyan)" strokeWidth="1" opacity="0.35" />
      <circle cx="24" cy="24" r="11" stroke="var(--deck-gold)" strokeWidth="1" opacity="0.55" />
      <path
        d="M18 24l4 4 8-9"
        stroke="var(--deck-cyan)"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />
      <path d="M24 8v4M40 24h-4M24 40v-4M8 24h4" stroke="var(--foreground)" strokeWidth="0.5" opacity="0.25" />
    </svg>
  );
}

function OrbGuideline() {
  return (
    <svg viewBox="0 0 48 48" className="relative z-[1] size-10" fill="none" aria-hidden>
      <circle cx="24" cy="24" r="3" fill="var(--deck-gold)" opacity="0.5" />
      <circle cx="24" cy="24" r="18" stroke="var(--deck-cyan)" strokeWidth="0.75" strokeDasharray="4 5" opacity="0.45" />
      <circle cx="24" cy="24" r="12" stroke="var(--deck-gold)" strokeWidth="0.5" opacity="0.35" />
      <path d="M24 6v6M42 24h-6M24 42v-6M6 24h6" stroke="var(--deck-cyan)" strokeWidth="0.75" opacity="0.4" />
    </svg>
  );
}
