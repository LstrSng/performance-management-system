"use client";

import type { ImprovementPlanSummaryForSubjectDto, PipStatus } from "@pms/shared-types";
import Link from "next/link";
import { useState } from "react";

import { StatusBadge } from "@/components/atoms/status-badge";
import { ListingTabs } from "@/components/molecules/listing-tabs";
import { DataTable } from "@/components/organisms/data-table";
import { PIP_ORIGIN_LABELS, PIP_STATUS_LABELS, PIP_STATUS_TONES } from "@/constants/domain-labels";
import { titleOf } from "@/features/pip/services/plan-title";
import { formatWorkspaceDate } from "@/utils/workspace-date";

type Plan = ImprovementPlanSummaryForSubjectDto;
type Tab = "open" | "closed";

const LINK = "text-primary underline-offset-4 hover:underline focus-visible:underline";
const OPEN: readonly PipStatus[] = ["awaiting_planning", "draft", "active"];
const planHref = (plan: Plan) => `/pip/${plan.planId}`;

interface PlanListProps {
  plans: readonly Plan[];
  /** Names by employee GUID, for staff. Without it the list is the caller's own plans. */
  names?: ReadonlyMap<string, string>;
}

/**
 * The plans the caller may read, split into open and closed in the browser: the list is
 * short and unpaged, and the API takes no state filter.
 */
export function PlanList({ plans, names }: PlanListProps) {
  const [tab, setTab] = useState<Tab>("open");
  const open = plans.filter((plan) => OPEN.includes(plan.state));
  const closed = plans.filter((plan) => !OPEN.includes(plan.state));
  const employeeColumn = {
    id: "employee",
    heading: "Employee",
    renderCell: (plan: Plan) => (
      <Link className={LINK} href={planHref(plan)}>
        {names?.get(plan.employeeId) ?? "Employee"}
      </Link>
    ),
  };
  return (
    <div className="grid min-w-0 gap-4">
      <ListingTabs
        label="Improvement plans"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "open", label: "Open", count: open.length },
          { value: "closed", label: "Closed", count: closed.length },
        ]}
      />
      <DataTable
        caption={tab === "open" ? "Open improvement plans" : "Closed improvement plans"}
        rows={tab === "open" ? open : closed}
        getRowId={(plan) => plan.planId}
        emptyMessage={tab === "open" ? "No open plans." : "No closed plans."}
        columns={names ? [employeeColumn, ...PLAN_COLUMNS] : PLAN_COLUMNS}
      />
    </div>
  );
}

const PLAN_COLUMNS = [
  {
    id: "title",
    heading: "Plan",
    renderCell: (plan: Plan) => (
      <Link className={LINK} href={planHref(plan)}>
        {titleOf(plan)}
      </Link>
    ),
  },
  { id: "origin", heading: "Origin", renderCell: (plan: Plan) => PIP_ORIGIN_LABELS[plan.origin] },
  {
    id: "status",
    heading: "Status",
    renderCell: (plan: Plan) => <StatusBadge label={PIP_STATUS_LABELS[plan.state]} tone={PIP_STATUS_TONES[plan.state]} />,
  },
  { id: "created", heading: "Enrolled On", renderCell: (plan: Plan) => formatWorkspaceDate(plan.createdAt) },
] as const;
