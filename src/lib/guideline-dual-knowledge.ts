/**
 * Dual-knowledge rule (client requirement):
 * For one year after a guideline's effective date, learner-facing surfaces should support
 * showing both the previous and updated recommendation (new primary, prior visible).
 * After that window, updated recommendation is default; prior may remain in admin/history.
 *
 * All functions are pure — safe for UI and future AI Clinical Assistant wiring.
 */

/** ISO date string YYYY-MM-DD */
export function addOneYearIso(effectiveDateIso: string): string {
  const d = new Date(`${effectiveDateIso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return effectiveDateIso;
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * True when "now" is within [effective_date, show_dual_knowledge_until] (inclusive of intent;
 * we treat end date as end of that calendar day UTC for prototype).
 */
export function isDualKnowledgeWindowActive(
  effectiveDateIso: string,
  showDualKnowledgeUntilIso: string,
  now: Date = new Date()
): boolean {
  const start = new Date(`${effectiveDateIso}T00:00:00Z`);
  const end = new Date(`${showDualKnowledgeUntilIso}T23:59:59Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return false;
  return now >= start && now <= end;
}

/** Learner-facing: prior guidance hidden by default after dual window ends. */
export function learnerSeesPriorGuidanceByDefault(
  effectiveDateIso: string,
  showDualKnowledgeUntilIso: string,
  now: Date = new Date()
): boolean {
  return isDualKnowledgeWindowActive(effectiveDateIso, showDualKnowledgeUntilIso, now);
}

/** Hint for AI Assistant panels: when to show current + notice + previous. */
export function aiAssistantDualGuidanceHint(
  recentUpdateActive: boolean,
  effectiveDateIso: string,
  showDualKnowledgeUntilIso: string,
  now: Date = new Date()
): {
  showDualBlock: boolean;
  label: string;
} {
  const active = recentUpdateActive && isDualKnowledgeWindowActive(effectiveDateIso, showDualKnowledgeUntilIso, now);
  if (active) {
    return {
      showDualBlock: true,
      label: `Dual guidance active until ${showDualKnowledgeUntilIso} — surface current recommendation as primary with prior guidance available.`,
    };
  }
  return {
    showDualBlock: false,
    label: "Outside dual-guidance window — updated recommendation only by default in learner views.",
  };
}
