import type { ImprovementPlanHistoryDto } from "@pms/shared-types";
import { notFound } from "next/navigation";

import { employeeActions } from "@/features/pip/components/employee-actions";
import { PipNotice } from "@/features/pip/components/pip-notice";
import { PlanDetail, type PlanWeekView } from "@/features/pip/components/plan-detail";
import { staffOutcomes } from "@/features/pip/components/staff-outcomes";
import { staffPlanning } from "@/features/pip/components/staff-planning";
import { getPlan, getPlanHistory, getScopedEmployees } from "@/features/pip/services/pip-reader";
import { workspaceDay } from "@/utils/workspace-date";

export interface PlanContentProps {
  params: Promise<{ "plan-id": string }>;
}

/**
 * One plan. The API sends the staff view or the employee view, and each gets its own actions; staff
 * also read the name and the history. The API checks every action again.
 */
export async function PlanContent({ params }: PlanContentProps) {
  const { "plan-id": planId } = await params;
  const result = await getPlan(planId);
  if (result.kind === "not_found") notFound();
  if (result.kind !== "ok") return <PipNotice kind={result.kind} />;

  const view = result.data;
  const today = workspaceDay(new Date());
  if (view.viewer === "employee") {
    const own = employeeActions(view.plan, today);
    return <PlanDetail view={view} employeeName={null} history={null} actions={own.actions} weekActions={own.weekActions} />;
  }

  const [employees, events] = await Promise.all([getScopedEmployees(), getPlanHistory(planId)]);
  const person = employees.kind === "ok" ? employees.data.find((row) => row.employeeId === view.plan.employeeId) : undefined;
  const history: ImprovementPlanHistoryDto[] = events.kind === "ok" ? events.data : [];
  const planning = staffPlanning(view.plan);
  const outcomes = staffOutcomes(view.plan, today);
  return (
    <PlanDetail
      view={view}
      employeeName={person ? `${person.firstName} ${person.lastName}` : null}
      history={history}
      actions={
        <>
          {planning.panel}
          {outcomes.panel}
        </>
      }
      weekActions={(week: PlanWeekView) => (
        <>
          {planning.weekActions(week)}
          {outcomes.weekActions(week)}
        </>
      )}
    />
  );
}
