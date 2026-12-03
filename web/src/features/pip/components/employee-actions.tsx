import type { ImprovementPlanForSubjectDto, PipStatus } from "@pms/shared-types";
import type { ReactNode } from "react";

import { AcknowledgeButton } from "@/features/pip/components/acknowledge-button";
import type { PlanWeekView as Week } from "@/features/pip/components/plan-detail";
import { WEEK_TOGGLE } from "@/features/pip/components/week-toggle";
import { ProgressForm } from "@/features/pip/components/progress-form";
import { acknowledgePlan, saveProgress } from "@/features/pip/services/pip-actions";

const ACKNOWLEDGEABLE: readonly PipStatus[] = ["awaiting_planning", "active"];

/**
 * What the employee does on their plan (Pip-001, Pip-009): acknowledge it once, and report on each
 * week that has started, is not assessed, and is not submitted (a returned update is open again).
 * `today` is the date in Manila, "YYYY-MM-DD". The API checks every date again.
 */
export function employeeActions(plan: ImprovementPlanForSubjectDto, today: string): { actions: ReactNode; weekActions: (week: Week) => ReactNode } {
  const actions = !plan.acknowledgedAt && ACKNOWLEDGEABLE.includes(plan.state) && (
    <AcknowledgeButton onAcknowledge={acknowledgePlan.bind(null, plan.planId)} />
  );

  function weekActions(week: Week): ReactNode {
    const isOpen = plan.state === "active" && week.assessment === null && week.update?.status !== "submitted";
    if (!isOpen || today < week.startDate) return null;
    return (
      <details className={WEEK_TOGGLE}>
        <summary>Report Progress</summary>
        <ProgressForm canSubmit={today >= week.endDate} draft={week.update ?? undefined} onSave={saveProgress.bind(null, week.weekId)} />
      </details>
    );
  }

  return { actions: actions || null, weekActions };
}
