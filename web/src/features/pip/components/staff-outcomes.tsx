import type { ImprovementPlanDto } from "@pms/shared-types";
import type { ReactNode } from "react";

import { AssessForm } from "@/features/pip/components/assess-form";
import { OutcomePanel } from "@/features/pip/components/outcome-panel";
import type { PlanWeekView as Week } from "@/features/pip/components/plan-detail";
import { WEEK_TOGGLE } from "@/features/pip/components/week-toggle";
import { ReturnButton } from "@/features/pip/components/return-button";
import { assessWeek, cancelPlan, closePlan, returnUpdate } from "@/features/pip/services/pip-actions";
import { planVersion } from "@/features/pip/services/plan-version";


/**
 * What staff decide on a plan (Pip-009 to Pip-012): return a submitted update, assess a week from
 * its last day, and close or cancel the plan. `today` is the date in Manila; the API checks it again.
 */
export function staffOutcomes(plan: ImprovementPlanDto, today: string): { panel: ReactNode; weekActions: (week: Week) => ReactNode } {
  const panel = (
    <OutcomePanel key={planVersion(plan)} state={plan.state} onClose={closePlan.bind(null, plan.planId)} onCancel={cancelPlan.bind(null, plan.planId)} />
  );

  function weekActions(week: Week): ReactNode {
    if (plan.state !== "active" || week.assessment !== null) return null;
    const isSubmitted = week.update?.status === "submitted";
    return (
      <>
        {isSubmitted && <ReturnButton onReturn={returnUpdate.bind(null, week.weekId)} />}
        {today >= week.endDate && (
          <details className={WEEK_TOGGLE}>
            <summary>Assess Week</summary>
            <AssessForm hasSubmittedUpdate={isSubmitted} onAssess={assessWeek.bind(null, week.weekId)} />
          </details>
        )}
      </>
    );
  }

  return { panel, weekActions };
}
