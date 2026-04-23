/**
 * Role-aware dashboard hub: monolith + surrounding stations (top-priority modules only).
 * Copy is medical / academic — not mission-control framing.
 */

import type { AgentModule } from "@/components/dashboard/command-deck-hero";
import type { StationStatus } from "@/components/command-deck/status-light";
import type { SimulatedRole } from "@/lib/app-ui-config";
import type { DashboardKpiId, MockDashboardKpi } from "@/data/mocks/dashboard";

type Kpi = Record<DashboardKpiId, MockDashboardKpi>;

function num(k: Kpi, id: DashboardKpiId): number {
  return Number.parseInt(k[id]?.value ?? "0", 10) || 0;
}

function statusIdleActive(has: boolean): { status: StationStatus; label: string } {
  return has ? { status: "active", label: "Active" } : { status: "idle", label: "Ready" };
}

function statusQueue(n: number, threshold = 3): { status: StationStatus; label: string } {
  if (n >= threshold) return { status: "alert", label: "Needs review" };
  if (n > 0) return { status: "active", label: "In queue" };
  return { status: "idle", label: "Clear" };
}

function statusGuideline(n: number): { status: StationStatus; label: string } {
  if (n > 0) return { status: "alert", label: "Updates" };
  return { status: "idle", label: "Current" };
}

function trimLine(s: string, max = 56): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

/** Center label rendered above the monolith canvas. */
export function getMonolithHubLabel(role: SimulatedRole): string {
  switch (role) {
    case "student":
      return "LEARNING HUB";
    case "tutor":
      return "TEACHING HUB";
    case "admin":
      return "KNOWLEDGE HUB";
    case "superAdmin":
      return "GOVERNANCE HUB";
    default:
      return "HUB";
  }
}

export function buildHubAgentModules(role: SimulatedRole, k: Kpi): AgentModule[] {
  const q = k.queriesToday?.value ?? "—";
  const qHint = k.queriesToday?.hint ?? "";
  const vq = num(k, "verificationQueue");
  const ga = num(k, "guidelineAlerts");
  const pend = num(k, "pendingIngestion");
  const src = num(k, "activeSources");

  switch (role) {
    case "student": {
      const queriesN = num(k, "queriesToday");
      const ai = statusIdleActive(queriesN > 0);
      return [
        {
          id: "hub-student-courses",
          title: "Courses",
          href: "/future/courses",
          status: "active",
          statusLabel: "Continue",
          stripSubtitle: "Learning path",
          activityLine: "Resume your current block — syllabus-aligned (placeholder).",
          primary: true,
        },
        {
          id: "hub-student-mock",
          title: "Mock tests",
          href: "/exam-intelligence",
          status: "active",
          statusLabel: "Practice",
          stripSubtitle: "Timed blocks",
          activityLine: "Exam-style items aligned to your program (placeholder UI).",
        },
        {
          id: "hub-student-recall",
          title: "Recall",
          href: "/future/question-bank",
          status: "active",
          statusLabel: "Drills",
          stripSubtitle: "Spaced recall",
          activityLine: "High-yield question bank for weak topics (placeholder).",
        },
        {
          id: "hub-student-ai",
          title: "AI Clinical Assistant",
          href: "/ai-knowledge-console",
          status: ai.status,
          statusLabel: ai.label,
          stripSubtitle: "Evidence-grounded",
          activityLine: trimLine(`Sessions today: ${q} (${qHint}).`),
        },
        {
          id: "hub-student-tools",
          title: "Study tools",
          href: "/analytics",
          status: "active",
          statusLabel: "Insights",
          stripSubtitle: "Dashboards",
          activityLine: "Weak areas, pace, and study patterns (sample analytics).",
        },
        {
          id: "hub-student-progress",
          title: "Progress",
          href: "/analytics",
          status: "active",
          statusLabel: "Mastery",
          stripSubtitle: "Performance",
          activityLine: "Topic mastery snapshot — illustrative until LMS link.",
        },
      ];
    }
    case "tutor": {
      const mcq = statusQueue(vq);
      const gl = statusGuideline(ga);
      return [
        {
          id: "hub-tutor-mcq",
          title: "MCQ review",
          href: "/mcq-verification",
          status: mcq.status,
          statusLabel: mcq.label,
          stripSubtitle: "Submission queue",
          activityLine: trimLine(`${vq} item(s) · ${k.verificationQueue.hint}`),
          primary: true,
        },
        {
          id: "hub-tutor-explain",
          title: "Explanations",
          href: "/mcq-verification",
          status: vq > 0 ? "active" : "idle",
          statusLabel: vq > 0 ? "Review" : "Ready",
          stripSubtitle: "Rationales",
          activityLine: "SME review of stems and teaching notes.",
        },
        {
          id: "hub-tutor-recall",
          title: "Recall review",
          href: "/future/question-bank",
          status: "active",
          statusLabel: "Bank",
          stripSubtitle: "Learner drills",
          activityLine: "Align recall content with updated guidance.",
        },
        {
          id: "hub-tutor-guideline",
          title: "Guideline awareness",
          href: "/guideline-monitoring",
          status: gl.status,
          statusLabel: gl.label,
          stripSubtitle: "Deltas",
          activityLine: trimLine(`${ga} monitored signal(s) · ${k.guidelineAlerts.hint}`),
        },
        {
          id: "hub-tutor-cohort",
          title: "Cohort signals",
          href: "/analytics",
          status: "active",
          statusLabel: "Trends",
          stripSubtitle: "Teaching focus",
          activityLine: "Where learners cluster — sample cohort analytics.",
        },
        (() => {
          const ai = statusIdleActive(num(k, "queriesToday") > 0);
          return {
            id: "hub-tutor-ai",
            title: "AI assistant",
            href: "/ai-knowledge-console",
            status: ai.status,
            statusLabel: ai.label,
            stripSubtitle: "Governed Q&A",
            activityLine: "Same assistant learners use — for teaching prep.",
          };
        })(),
      ];
    }
    case "admin": {
      const ing = pend > 0 ? "active" as const : "idle" as const;
      return [
        {
          id: "hub-admin-ingest",
          title: "Upload & ingestion",
          href: "/upload-ingestion",
          status: ing,
          statusLabel: pend > 0 ? "Processing" : "Ready",
          stripSubtitle: "Pipeline",
          activityLine: trimLine(`${pend} job(s) · ${k.pendingIngestion.hint}`),
          primary: true,
        },
        {
          id: "hub-admin-sources",
          title: "Source registry",
          href: "/source-registry",
          status: "active",
          statusLabel: "Live",
          stripSubtitle: `${src} sources`,
          activityLine: trimLine(`Active sources · ${k.activeSources.hint}`),
        },
        {
          id: "hub-admin-logs",
          title: "Query logs",
          href: "/query-logs",
          status: "active",
          statusLabel: "Audit",
          stripSubtitle: "Governed use",
          activityLine: "Review retrieval and answer audit entries.",
        },
        {
          id: "hub-admin-mcq",
          title: "MCQ verification",
          href: "/mcq-verification",
          status: statusQueue(vq).status,
          statusLabel: statusQueue(vq).label,
          stripSubtitle: "SME queue",
          activityLine: trimLine(`${vq} item(s) · ${k.verificationQueue.hint}`),
        },
        {
          id: "hub-admin-guideline",
          title: "Guideline monitoring",
          href: "/guideline-monitoring",
          status: statusGuideline(ga).status,
          statusLabel: statusGuideline(ga).label,
          stripSubtitle: "Clinical updates",
          activityLine: trimLine(`${ga} alert(s) · ${k.guidelineAlerts.hint}`),
        },
        {
          id: "hub-admin-analytics",
          title: "Analytics",
          href: "/analytics",
          status: "active",
          statusLabel: "Reports",
          stripSubtitle: "Usage",
          activityLine: "Platform and learning analytics (sample).",
        },
      ];
    }
    case "superAdmin": {
      const ing = pend > 0 ? "active" as const : "idle" as const;
      return [
        {
          id: "hub-sa-ingest",
          title: "Upload & ingestion",
          href: "/upload-ingestion",
          status: ing,
          statusLabel: pend > 0 ? "Processing" : "Ready",
          stripSubtitle: "Pipeline",
          activityLine: trimLine(`${pend} job(s) · ${k.pendingIngestion.hint}`),
          primary: true,
        },
        {
          id: "hub-sa-sources",
          title: "Source registry",
          href: "/source-registry",
          status: "active",
          statusLabel: "Registry",
          stripSubtitle: `${src} sources`,
          activityLine: trimLine(`Corpus health · ${k.activeSources.hint}`),
        },
        {
          id: "hub-sa-logs",
          title: "Query & audit logs",
          href: "/query-logs",
          status: "active",
          statusLabel: "Audit",
          stripSubtitle: "Enterprise",
          activityLine: "Cross-cutting governed query history.",
        },
        {
          id: "hub-sa-mcq",
          title: "MCQ verification",
          href: "/mcq-verification",
          status: statusQueue(vq).status,
          statusLabel: statusQueue(vq).label,
          stripSubtitle: "Quality gate",
          activityLine: trimLine(`${vq} item(s) · ${k.verificationQueue.hint}`),
        },
        {
          id: "hub-sa-guideline",
          title: "Guideline monitoring",
          href: "/guideline-monitoring",
          status: statusGuideline(ga).status,
          statusLabel: statusGuideline(ga).label,
          stripSubtitle: "Compliance",
          activityLine: trimLine(`${ga} signal(s) · ${k.guidelineAlerts.hint}`),
        },
        {
          id: "hub-sa-governance",
          title: "Governance",
          href: "/governance-settings",
          status: "active",
          statusLabel: "Policy",
          stripSubtitle: "Tiers & rules",
          activityLine: "Authority tiers, retrieval policy, and program controls.",
        },
      ];
    }
    default:
      return buildHubAgentModules("student", k);
  }
}
