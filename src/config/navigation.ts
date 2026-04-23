import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BarChart3,
  BookOpen,
  ClipboardList,
  FileSearch,
  FileUp,
  GraduationCap,
  LayoutDashboard,
  Library,
  Scale,
  ScrollText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import type { SimulatedRole } from "@/lib/app-ui-config";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  description?: string;
};

export type NavSection = {
  label: string;
  items: NavItem[];
};

const ALLOWED_PATHS: Record<SimulatedRole, ReadonlySet<string>> = {
  student: new Set([
    "/",
    "/future/courses",
    "/exam-intelligence",
    "/future/question-bank",
    "/ai-knowledge-console",
    "/analytics",
  ]),
  tutor: new Set([
    "/",
    "/mcq-verification",
    "/future/question-bank",
    "/guideline-monitoring",
    "/analytics",
    "/ai-knowledge-console",
  ]),
  admin: new Set([
    "/",
    "/upload-ingestion",
    "/source-registry",
    "/query-logs",
    "/governance-settings",
    "/mcq-verification",
    "/guideline-monitoring",
    "/analytics",
    "/ai-knowledge-console",
  ]),
  superAdmin: new Set([
    "/",
    "/upload-ingestion",
    "/source-registry",
    "/query-logs",
    "/governance-settings",
    "/mcq-verification",
    "/guideline-monitoring",
    "/analytics",
    "/ai-knowledge-console",
    "/future/courses",
    "/future/question-bank",
    "/future/subscriptions",
    "/exam-intelligence",
  ]),
};

export function isPathAllowedForRole(pathname: string, role: SimulatedRole): boolean {
  const path = pathname.split("?")[0] || "/";
  return ALLOWED_PATHS[role].has(path);
}

export function getNavigationForRole(role: SimulatedRole): NavSection[] {
  switch (role) {
    case "student":
      return [
        {
          label: "Learn",
          items: [
            {
              title: "Dashboard",
              href: "/",
              icon: LayoutDashboard,
              description: "Your learning home and next steps",
            },
            {
              title: "Courses / Learning",
              href: "/future/courses",
              icon: GraduationCap,
              description: "Course catalog and learning paths (placeholder)",
            },
            {
              title: "Mock Tests",
              href: "/exam-intelligence",
              icon: Activity,
              description: "Timed assessments and practice exams (placeholder UI)",
            },
            {
              title: "Recall Bank",
              href: "/future/question-bank",
              icon: BookOpen,
              description: "Spaced recall and question bank (placeholder)",
            },
          ],
        },
        {
          label: "Assist",
          items: [
            {
              title: "AI Clinical Assistant",
              href: "/ai-knowledge-console",
              icon: Sparkles,
              description: "Evidence-grounded answers with governed source citations",
            },
          ],
        },
        {
          label: "Progress",
          items: [
            {
              title: "Progress / Analytics",
              href: "/analytics",
              icon: BarChart3,
              description: "Study progress and performance (placeholder data)",
            },
          ],
        },
      ];
    case "tutor":
      return [
        {
          label: "Home",
          items: [
            {
              title: "Dashboard",
              href: "/",
              icon: LayoutDashboard,
              description: "Instructional overview and review workload",
            },
          ],
        },
        {
          label: "Review",
          items: [
            {
              title: "MCQ Review",
              href: "/mcq-verification",
              icon: ClipboardList,
              description: "Review queue for MCQ evidence alignment",
            },
            {
              title: "Recall Review",
              href: "/future/question-bank",
              icon: BookOpen,
              description: "Recall items and bank content for review (placeholder)",
            },
            {
              title: "Guideline Monitoring",
              href: "/guideline-monitoring",
              icon: FileSearch,
              description: "Guideline updates and impact (placeholder data)",
            },
          ],
        },
        {
          label: "Assist",
          items: [
            {
              title: "AI Clinical Assistant",
              href: "/ai-knowledge-console",
              icon: Sparkles,
              description: "Evidence-grounded answers with governed source citations",
            },
          ],
        },
        {
          label: "Insights",
          items: [
            {
              title: "Analytics",
              href: "/analytics",
              icon: BarChart3,
              description: "Cohort and module analytics (placeholder data)",
            },
          ],
        },
      ];
    case "admin":
      return [
        {
          label: "Platform",
          items: [
            {
              title: "Dashboard",
              href: "/",
              icon: LayoutDashboard,
              description: "Operations overview and platform health signals",
            },
            {
              title: "Upload & Ingestion",
              href: "/upload-ingestion",
              icon: FileUp,
              description: "Controlled document pipeline into the knowledge base",
            },
            {
              title: "Source Registry",
              href: "/source-registry",
              icon: Library,
              description: "Approved sources, authority, and activation",
            },
            {
              title: "Query Logs",
              href: "/query-logs",
              icon: ScrollText,
              description: "Audit trail of governed queries (session state in prototype)",
            },
            {
              title: "Governance Settings",
              href: "/governance-settings",
              icon: ShieldCheck,
              description: "Policies, tiers, and retrieval rules (session state)",
            },
          ],
        },
        {
          label: "Quality",
          items: [
            {
              title: "MCQ Verification",
              href: "/mcq-verification",
              icon: ClipboardList,
              description: "Review queue for MCQ evidence alignment",
            },
            {
              title: "Guideline Monitoring",
              href: "/guideline-monitoring",
              icon: FileSearch,
              description: "Guideline updates and impact (placeholder data)",
            },
          ],
        },
        {
          label: "Assist",
          items: [
            {
              title: "AI Clinical Assistant",
              href: "/ai-knowledge-console",
              icon: Sparkles,
              description: "Evidence-grounded answers with governed source citations",
            },
          ],
        },
        {
          label: "Reporting",
          items: [
            {
              title: "Analytics",
              href: "/analytics",
              icon: BarChart3,
              description: "Cross-module analytics (placeholder data)",
            },
          ],
        },
      ];
    case "superAdmin":
      return [
        ...getNavigationForRole("admin"),
        {
          label: "Roadmap",
          items: [
            {
              title: "Courses / LMS",
              href: "/future/courses",
              icon: BookOpen,
              description: "Reserved for course management (placeholder)",
            },
            {
              title: "Question Bank (system)",
              href: "/future/question-bank",
              icon: ClipboardList,
              description: "Reserved for recall bank administration (placeholder)",
            },
            {
              title: "Subscription System",
              href: "/future/subscriptions",
              icon: Scale,
              description: "Reserved for subscriptions and entitlements (placeholder)",
            },
            {
              title: "Exam Intelligence",
              href: "/exam-intelligence",
              icon: Activity,
              description: "Exam-wide trends and patterns (placeholder UI)",
            },
          ],
        },
      ];
    default:
      return getNavigationForRole("student");
  }
}

export function getTitleForPath(pathname: string, role: SimulatedRole): string {
  const path = pathname.split("?")[0] || "/";
  const sections = getNavigationForRole(role);
  for (const section of sections) {
    const hit = section.items.find((i) => i.href === path);
    if (hit) return hit.title;
  }
  return "DW-SME AI";
}
