import type { RoleCode } from "@pms/shared-types";

import type { WorkspaceRole } from "@/types/role";

/** Which menu each role of pms.user_role sees. */
export const WORKSPACE_ROLE_BY_CODE = {
  ADMIN: "hr",
  MANAGER: "manager",
  USER: "employee",
} as const satisfies Record<RoleCode, WorkspaceRole>;

export const WORKSPACE_ROLE_LABELS = {
  employee: "Employee",
  manager: "Manager",
  hr: "HR Administrator",
} satisfies Record<WorkspaceRole, string>;

export interface WorkspaceNavigationItem {
  label: string;
  /** A file of public/icons/navigation. Nested items have none, as in Figma. */
  icon?:
    | "dashboard"
    | "my-team"
    | "goals"
    | "reviews"
    | "202-files"
    | "pip"
    | "reports"
    | "user";
  href?: string;
  children?: readonly WorkspaceNavigationItem[];
}

const DASHBOARD: WorkspaceNavigationItem = {
  label: "Dashboard",
  icon: "dashboard",
  href: "/",
};
const MY_TEAM: WorkspaceNavigationItem = {
  label: "My Team",
  icon: "my-team",
  href: "/my-team",
};
const GOALS: WorkspaceNavigationItem = {
  label: "Goals",
  icon: "goals",
  href: "/goals",
};
const REVIEWS: WorkspaceNavigationItem = {
  label: "Reviews",
  icon: "reviews",
  href: "/reviews",
};
const FILES: WorkspaceNavigationItem = {
  label: "202 Files",
  icon: "202-files",
  href: "/202-files",
};
const PIP: WorkspaceNavigationItem = {
  label: "PIP",
  icon: "pip",
  href: "/pip",
};
const REPORTS: WorkspaceNavigationItem = {
  label: "Reports",
  icon: "reports",
  href: "/reports",
};

const REVIEW_SETUP: WorkspaceNavigationItem = {
  label: "Reviews",
  icon: "reviews",
  children: [
    { label: "All Reviews", href: "/reviews" },
    {
      label: "Templates",
      children: [
        { label: "KPI Goals", href: "/reviews/templates/kpi-goal-template" },
        {
          label: "Behavioral Assessment",
          href: "/reviews/templates/behavioral-assessment-template",
        },
      ],
    },
    { label: "Cycles", href: "/review-cycles" },
  ],
};
const EMPLOYEES: WorkspaceNavigationItem = {
  label: "Employees",
  icon: "user",
  href: "/employees",
};

export const WORKSPACE_NAVIGATION: Record<
  WorkspaceRole,
  readonly WorkspaceNavigationItem[]
> = {
  employee: [DASHBOARD, GOALS, REVIEWS, FILES, PIP],
  manager: [DASHBOARD, MY_TEAM, GOALS, REVIEWS, FILES, PIP, REPORTS],
  hr: [DASHBOARD, REVIEW_SETUP, FILES, PIP, REPORTS, EMPLOYEES],
};
