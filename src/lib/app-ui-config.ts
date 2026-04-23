/** Simulated operator role — local UI state only (no backend). */

export type SimulatedRole = "student" | "tutor" | "admin" | "superAdmin";

export const SIMULATED_ROLES: { id: SimulatedRole; label: string; short: string }[] = [
  { id: "student", label: "Student", short: "Stu" },
  { id: "tutor", label: "Tutor", short: "Tut" },
  { id: "admin", label: "Admin", short: "Adm" },
  { id: "superAdmin", label: "Super Admin", short: "SA" },
];

export type ThemeId = "obsidian" | "arctic" | "forest" | "crimson" | "violet";

export const APP_THEMES: { id: ThemeId; label: string; description: string }[] = [
  { id: "obsidian", label: "Obsidian", description: "Deep navy command deck" },
  { id: "arctic", label: "Arctic", description: "Clinical white and ice blue" },
  { id: "forest", label: "Forest", description: "Emerald protocol interface" },
  { id: "crimson", label: "Crimson", description: "Maroon lab command mode" },
  { id: "violet", label: "Violet", description: "Lavender depth console" },
];

/** Themes that keep Tailwind `dark` mode utilities active. */
export function themeUsesDarkClass(theme: ThemeId): boolean {
  return theme !== "arctic";
}

export type RoleDashboardCopy = {
  /** Main `<h1>` on the dashboard — role-specific learning / ops framing. */
  pageTitle: string;
  pageHeaderDescription: string;
  heroEyebrow: string;
  heroTitle: string;
  heroLead: string;
  missionEyebrow: string;
  briefingEyebrow: string;
  /** Primary KPI / snapshot card title (admin, tutor, super admin). */
  kpiPanelTitle: string;
  kpiPanelLead: string;
  telemetryTitle: string;
  telemetryLead: string;
  showGovernanceCard: boolean;
  agentPrimaryCta: string;
};

export function getRoleDashboardCopy(role: SimulatedRole): RoleDashboardCopy {
  switch (role) {
    case "student":
      return {
        pageTitle: "Learning home",
        pageHeaderDescription:
          "What to study next — your path, practice, and recall in one place. Sample metrics are illustrative only.",
        heroEyebrow: "DW-SME learning workspace",
        heroTitle: "What should you study next?",
        heroLead:
          "Continue your course path, run a mock block, drill high-yield recall, and use the AI Clinical Assistant for governed explanations. Nothing here reflects live hospital or platform telemetry.",
        missionEyebrow: "Study snapshot",
        briefingEyebrow: "Study priorities",
        kpiPanelTitle: "",
        kpiPanelLead: "",
        telemetryTitle: "Recent learning activity",
        telemetryLead: "Governed assistant queries from this workspace (sample timeline).",
        showGovernanceCard: false,
        agentPrimaryCta: "Open",
      };
    case "tutor":
      return {
        pageTitle: "Teaching desk",
        pageHeaderDescription:
          "What needs your review or teaching attention — MCQs, explanations, and guideline signals first. Sample queue values.",
        heroEyebrow: "Instructional workspace",
        heroTitle: "What needs your review?",
        heroLead:
          "Triage the verification queue, reconcile guideline updates that affect teaching, and spot cohort gaps before class. Full ingestion and audit tooling stay out of this view by design.",
        missionEyebrow: "Teaching snapshot",
        briefingEyebrow: "Instructional priorities",
        kpiPanelTitle: "Teaching & review snapshot",
        kpiPanelLead: "Queue counts and guideline signals relevant to instruction (sample data).",
        telemetryTitle: "Teaching activity",
        telemetryLead: "Verification, guideline, and governed query events you may need to act on (sample).",
        showGovernanceCard: false,
        agentPrimaryCta: "Open",
      };
    case "admin":
      return {
        pageTitle: "Knowledge operations",
        pageHeaderDescription:
          "Is the knowledge base healthy and compliant? Ingestion, sources, verification, and guideline monitoring in one place.",
        heroEyebrow: "Knowledge base operations",
        heroTitle: "Is the knowledge base healthy?",
        heroLead:
          "Monitor ingestion, source governance, MCQ verification load, and guideline deltas. Values shown are sample dashboard data until backend wiring is complete.",
        missionEyebrow: "Operations snapshot",
        briefingEyebrow: "Operational priorities",
        kpiPanelTitle: "Knowledge base health",
        kpiPanelLead: "Cross-cutting signals for compliance and content readiness (sample metrics).",
        telemetryTitle: "Platform activity",
        telemetryLead: "Queries, ingestion, governance, and verification events (sample timeline).",
        showGovernanceCard: true,
        agentPrimaryCta: "Open module",
      };
    case "superAdmin":
      return {
        pageTitle: "Platform oversight",
        pageHeaderDescription:
          "Policy, governance, and audit — elevated visibility across the DW-SME learning platform.",
        heroEyebrow: "Supervisory control",
        heroTitle: "Policy and platform oversight",
        heroLead:
          "Governance tiers, audit trails, and system-wide signals. Roadmap items are placeholders; pair decisions with your compliance process.",
        missionEyebrow: "Enterprise snapshot",
        briefingEyebrow: "Executive priorities",
        kpiPanelTitle: "Platform & compliance snapshot",
        kpiPanelLead: "Enterprise-level signals — sample values for prototype review.",
        telemetryTitle: "Enterprise activity",
        telemetryLead: "Full audit-oriented activity stream (sample).",
        showGovernanceCard: true,
        agentPrimaryCta: "Open",
      };
    default:
      return getRoleDashboardCopy("student");
  }
}

export type BriefingContent = {
  weakAreas: string[];
  recommended: string[];
  priorityLabel: string;
};

export function getBriefingContentForRole(role: SimulatedRole): BriefingContent {
  switch (role) {
    case "student":
      return {
        priorityLabel: "Weak topics to revisit",
        weakAreas: ["Renal acid–base (mixed pictures)", "Anticoagulation in CKD", "ACS ECG localization"],
        recommended: [
          "Continue Nephrology Week 3 — fluid & electrolytes (placeholder path).",
          "Run a timed mock block in Mock Tests when you finish the module.",
          "Drill 10 recall items in Recall Bank on your weakest system.",
        ],
      };
    case "tutor":
      return {
        priorityLabel: "Instructional priorities",
        weakAreas: ["Cohort gap: diabetes inpatient", "Pending SME reviews (3)", "New ingestion: cardiology batch"],
        recommended: [
          "Clear Verification Guardian queue items assigned to your group.",
          "Acknowledge Guideline Sentinel warnings before releasing materials.",
          "Spot-check Evidence Analyst source tiers for your modules.",
        ],
      };
    case "admin":
      return {
        priorityLabel: "Operational priorities",
        weakAreas: ["Ingestion backlog risk", "MCQ queue aging items", "Guideline diff unmerged"],
        recommended: [
          "Reconcile governance tiers with active exam season.",
          "Schedule ingestion capacity for pending jobs.",
          "Route executive alerts from Guideline Sentinel to owners.",
        ],
      };
    case "superAdmin":
      return {
        priorityLabel: "Executive priorities",
        weakAreas: ["Policy drift vs registry", "Subscription placeholders", "Cross-tenant audit sampling"],
        recommended: [
          "Review governance snapshots against enterprise policy.",
          "Validate future-module flags and access boundaries.",
          "Confirm guideline monitor coverage for accredited sources.",
        ],
      };
    default:
      return getBriefingContentForRole("student");
  }
}

export type MissionCopy = {
  streakLabel: string;
  masteryLabel: string;
  focusLabel: string;
  operatorLabel: string;
  operatorSublabel: string;
};

export type AgentOrbId =
  | "clinical-tutor"
  | "evidence-analyst"
  | "exam-strategist"
  | "verification-guardian"
  | "guideline-sentinel";

const DEFAULT_AGENT_ORDER: AgentOrbId[] = [
  "clinical-tutor",
  "evidence-analyst",
  "exam-strategist",
  "verification-guardian",
  "guideline-sentinel",
];

const AGENT_ORDER_BY_ROLE: Record<SimulatedRole, AgentOrbId[]> = {
  student: [
    "clinical-tutor",
    "exam-strategist",
    "evidence-analyst",
    "guideline-sentinel",
    "verification-guardian",
  ],
  tutor: [
    "verification-guardian",
    "guideline-sentinel",
    "clinical-tutor",
    "exam-strategist",
    "evidence-analyst",
  ],
  admin: DEFAULT_AGENT_ORDER,
  superAdmin: DEFAULT_AGENT_ORDER,
};

export function getAgentOrderForRole(role: SimulatedRole): AgentOrbId[] {
  return AGENT_ORDER_BY_ROLE[role] ?? DEFAULT_AGENT_ORDER;
}

export type MissionMetrics = {
  streak: string;
  mastery: string;
  focus: string;
};

export function getMissionMetricsForRole(role: SimulatedRole): MissionMetrics {
  switch (role) {
    case "student":
      return { streak: "12 days", mastery: "84%", focus: "USMLE Step 2 CK" };
    case "tutor":
      return { streak: "4 cohorts", mastery: "19 reviews", focus: "Cardiology block" };
    case "admin":
      return { streak: "30-day", mastery: "OK", focus: "Ingestion + verify" };
    case "superAdmin":
      return { streak: "FY window", mastery: "Low", focus: "Enterprise audit" };
    default:
      return { streak: "—", mastery: "—", focus: "—" };
  }
}

export function getMissionCopyForRole(role: SimulatedRole): MissionCopy {
  switch (role) {
    case "student":
      return {
        streakLabel: "Study streak",
        masteryLabel: "Mastery score",
        focusLabel: "Current focus exam",
        operatorLabel: "Learner",
        operatorSublabel: "Session profile",
      };
    case "tutor":
      return {
        streakLabel: "Active cohorts",
        masteryLabel: "Review load",
        focusLabel: "Teaching focus",
        operatorLabel: "Tutor",
        operatorSublabel: "Instructional profile",
      };
    case "admin":
      return {
        streakLabel: "Uptime window",
        masteryLabel: "SLA posture",
        focusLabel: "Ops focus",
        operatorLabel: "Administrator",
        operatorSublabel: "Operations profile",
      };
    case "superAdmin":
      return {
        streakLabel: "Policy window",
        masteryLabel: "Risk index",
        focusLabel: "Executive focus",
        operatorLabel: "Super Admin",
        operatorSublabel: "Elevated profile",
      };
    default:
      return getMissionCopyForRole("student");
  }
}

export type BottomInsightsCopy = {
  masteryHeading: string;
  trendHeading: string;
  actionsHeading: string;
  trendCaption: string;
  actions: [string, string];
};

export function getBottomInsightsCopyForRole(role: SimulatedRole): BottomInsightsCopy {
  const base: BottomInsightsCopy = {
    masteryHeading: "Topic mastery",
    trendHeading: "Performance trend",
    actionsHeading: "Suggested study actions",
    trendCaption: "Placeholder trend — last 10 study sessions (mock).",
    actions: [
      'Prioritize obstructive lung drills — largest gap vs peers (mock).',
      "Schedule a governed RAG review on renal tubular acidosis patterns.",
    ],
  };

  if (role === "tutor") {
    return {
      ...base,
      masteryHeading: "Cohort topic gaps",
      trendHeading: "Cohort performance",
      actionsHeading: "Suggested instructional actions",
      trendCaption: "Aggregate learner trend — last 10 cohort blocks (mock).",
      actions: [
        "Assign supplemental cases for the largest renal gap cluster.",
        "Schedule verification office hours for pending MCQ items.",
      ],
    };
  }
  if (role === "admin" || role === "superAdmin") {
    return {
      ...base,
      masteryHeading: "Domain health",
      trendHeading: "Platform throughput",
      actionsHeading: "Operational next steps",
      trendCaption: "Cross-module activity index — last 10 intervals (mock).",
      actions: [
        "Balance ingestion concurrency against verification SLA (mock).",
        "Triage guideline alerts before the next governance review.",
      ],
    };
  }
  return base;
}
