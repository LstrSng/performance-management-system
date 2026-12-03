import type { ImprovementPlanDto, PipStatus } from "@pms/shared-types";
import type { ReactNode } from "react";

import type { PlanWeekView as Week } from "@/features/pip/components/plan-detail";
import { WEEK_TOGGLE } from "@/features/pip/components/week-toggle";
import { PlanningPanel } from "@/features/pip/components/planning-panel";
import { WeekForm } from "@/features/pip/components/week-form";
import {
  activatePlan,
  excludeSource,
  planWeek,
  restoreSource,
  reviewReferral,
  updateWeek,
} from "@/features/pip/services/pip-actions";
import { draftOf } from "@/features/pip/services/plan-forms";
import { indicatorName } from "@/features/pip/services/plan-title";
import { planVersion } from "@/features/pip/services/plan-version";

const PLANNING: readonly PipStatus[] = ["awaiting_planning", "draft"];
const COVERAGE: readonly PipStatus[] = [...PLANNING, "active"];

/**
 * What staff plan on a plan, by its state (PRD 12.3). Before the start: new weeks, edits, exclusions,
 * and the start. While active: a week for an indicator that joined later, and follow-up weeks.
 */
export function staffPlanning(plan: ImprovementPlanDto): { panel: ReactNode; weekActions: (week: Week) => ReactNode } {
  const isPlanning = PLANNING.includes(plan.state);
  const named = plan.sources.map((source, index) => ({
    source,
    label: `${indicatorName(index)}: actual ${source.frozenActual ?? "not recorded"}, target ${source.frozenTarget ?? "not recorded"} ${source.unit ?? ""}`.trim(),
  }));
  const open = named.filter(({ source }) => !source.coveredByWeekId && !source.exclusionReason);
  const canPlanWeek = isPlanning || (plan.state === "active" && open.length > 0);
  const toOption = ({ source, label }: (typeof named)[number]) => ({ sourceId: source.sourceId, label });

  // The panel offers the start before it, and work on indicators while active: with neither, it stays out.
  const hasPanel = COVERAGE.includes(plan.state) && (isPlanning || plan.sources.length > 0);

  const panel = COVERAGE.includes(plan.state) && (
    <>
      {hasPanel && (
        <PlanningPanel
          key={planVersion(plan)}
          state={plan.state}
          sources={plan.sources}
          onActivate={activatePlan.bind(null, plan.planId)}
          onExclude={excludeSource}
          onRestore={restoreSource}
          onReview={reviewReferral}
        />
      )}
      {canPlanWeek && (
        <section className="grid gap-4 rounded-pms-card border border-border bg-card p-4" aria-labelledby="plan-a-week">
          <h3 id="plan-a-week" className="text-pms-section-title">
            Plan a Week
          </h3>
          <WeekForm sources={open.map(toOption)} isSourceRequired={!isPlanning} onSave={planWeek.bind(null, plan.planId)} />
        </section>
      )}
    </>
  );

  function weekActions(week: Week): ReactNode {
    if (isPlanning) {
      // The week may keep its own indicator, or move to one that is still open.
      const choices = named.filter(({ source }) => source.sourceId === week.sourceId || (!source.coveredByWeekId && !source.exclusionReason));
      return (
        <details className={WEEK_TOGGLE}>
          <summary>Edit Week</summary>
          <WeekForm sources={choices.map(toOption)} draft={draftOf(week)} onSave={updateWeek.bind(null, week.weekId)} />
        </details>
      );
    }
    const isLatest = !plan.weeks.some((other) => other.followUpOfWeekId === week.weekId);
    if (plan.state !== "active" || !isLatest) return null;
    return (
      <details className={WEEK_TOGGLE}>
        <summary>Add a Follow-up Week</summary>
        <WeekForm sources={[]} followUpOf={{ weekId: week.weekId, sourceId: week.sourceId }} onSave={planWeek.bind(null, plan.planId)} />
      </details>
    );
  }

  return { panel: panel || null, weekActions };
}
