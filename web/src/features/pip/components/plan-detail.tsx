import {
  kpiDirectionSchema,
  type ImprovementPlanHistoryDto,
  type ImprovementPlanSourceDto,
  type ImprovementPlanWeekDto,
} from "@pms/shared-types";
import type { ReactNode } from "react";

import { StatusBadge } from "@/components/atoms/status-badge";
import { DefinitionGrid, type DefinitionItem } from "@/components/molecules/definition-grid";
import {
  KPI_DIRECTION_LABELS,
  PIP_HISTORY_LABELS,
  PIP_ORIGIN_LABELS,
  PIP_STATUS_LABELS,
  PIP_STATUS_TONES,
  PIP_WEEK_RESULT_LABELS,
  PIP_WEEK_STATUS_LABELS,
  PIP_WEEK_STATUS_TONES,
  PIP_WEEK_UPDATE_STATUS_LABELS,
} from "@/constants/domain-labels";
import { titleOf } from "@/features/pip/services/plan-title";
import type { PlanView } from "@/features/pip/services/pip-reader";
import { formatWorkspaceDate, formatWorkspaceDateTime } from "@/utils/workspace-date";

/** A week as either view reads it; the employee view has no assessor. */
export type PlanWeekView = Week;
type Week = Omit<ImprovementPlanWeekDto, "assessment"> & {
  assessment: Omit<NonNullable<ImprovementPlanWeekDto["assessment"]>, "assessorId"> | null;
};

const CARD = "grid min-w-0 gap-4 rounded-pms-card border border-border bg-card p-4";
const day = (value: string) => formatWorkspaceDate(`${value}T00:00:00+08:00`);

function directionOf(direction: string | null): string | null {
  const parsed = kpiDirectionSchema.safeParse(direction);
  return parsed.success ? KPI_DIRECTION_LABELS[parsed.data] : null;
}

/** "1 defect (Lower is better)", or null when the value is missing. */
function measureOf(value: number | null, unit: string | null, direction: string | null): string | null {
  if (value === null) return null;
  const rule = directionOf(direction);
  return `${value}${unit ? ` ${unit}` : ""}${rule ? ` (${rule})` : ""}`;
}

/** Leaves out the rows that have no value, so a closed or a new plan does not list empty facts. */
const present = (items: readonly (DefinitionItem & { isShown?: boolean })[]) =>
  items.filter((item) => item.isShown !== false).map(({ label, value }) => ({ label, value }));

function SourceItem({ source }: { source: ImprovementPlanSourceDto }) {
  let coverage: ReactNode = "Not covered yet: plan a week or exclude it.";
  if (source.exclusionReason) coverage = <>Excluded: {source.exclusionReason}</>;
  else if (source.coveredByWeekId) coverage = "Covered by a plan week.";
  return (
    <li className="grid gap-1 border-b border-border py-3 last:border-b-0">
      <p className="text-pms-table">
        Actual {measureOf(source.frozenActual, source.unit, null) ?? "not recorded"} against target{" "}
        {measureOf(source.frozenTarget, source.unit, source.direction) ?? "not recorded"}
      </p>
      <p className="text-pms-label text-muted-foreground">{coverage}</p>
    </li>
  );
}

function WeekCard({ week, children }: { week: Week; children?: ReactNode }) {
  const { update, assessment } = week;
  return (
    <article className={CARD} aria-labelledby={`week-${week.weekId}`}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="grid gap-1">
          <h4 id={`week-${week.weekId}`} className="text-pms-body font-semibold text-balance">
            {week.focus ?? "Plan week"}
          </h4>
          <p className="text-pms-label text-muted-foreground">
            {day(week.startDate)} to {day(week.endDate)}
            {week.followUpOfWeekId ? " · Follow-up week" : ""}
          </p>
        </div>
        <StatusBadge label={PIP_WEEK_STATUS_LABELS[week.status]} tone={PIP_WEEK_STATUS_TONES[week.status]} />
      </header>
      <DefinitionGrid
        items={present([
          { label: "Goal", value: week.goalDescription },
          { label: "Target", value: measureOf(week.targetValue, week.unit, week.direction) },
          { label: "Actions and Deliverables", value: week.actions, isShown: week.actions !== null },
          { label: "Support", value: week.support, isShown: week.support !== null },
          { label: "Reason for Follow-up", value: week.followUpReason, isShown: week.followUpReason !== null },
        ])}
      />
      {update && (
        <section className="grid gap-2" aria-label="Progress update">
          <h5 className="text-pms-label font-semibold">Progress: {PIP_WEEK_UPDATE_STATUS_LABELS[update.status]}</h5>
          <DefinitionGrid
            items={present([
              { label: "Reported Actual", value: measureOf(update.progressActual, week.unit, null) },
              { label: "Remarks", value: update.remarks },
              { label: "Returned Because", value: update.returnedReason, isShown: update.status === "returned" },
            ])}
          />
        </section>
      )}
      {assessment && (
        <section className="grid gap-2" aria-label="Assessment">
          <h5 className="text-pms-label font-semibold">Assessment: {PIP_WEEK_RESULT_LABELS[assessment.outcome]}</h5>
          <DefinitionGrid
            items={present([
              { label: "Verified Actual", value: measureOf(assessment.verifiedActual, week.unit, null) },
              { label: "Remarks", value: assessment.remarks },
              { label: "Missed Update Reason", value: assessment.missedReason, isShown: assessment.missedReason !== null },
            ])}
          />
        </section>
      )}
      {children}
    </article>
  );
}

function History({ events }: { events: readonly ImprovementPlanHistoryDto[] }) {
  return (
    <section className="grid gap-4" aria-labelledby="plan-history">
      <h3 id="plan-history" className="text-pms-section-title">
        History
      </h3>
      {events.length === 0 ? (
        <p className="text-pms-body text-muted-foreground">No history yet.</p>
      ) : (
        <ol className="grid gap-2">
          {events.map((event) => (
            <li key={event.eventId} className="grid gap-1 border-b border-border pb-2 last:border-b-0">
              <p className="text-pms-table font-medium">{PIP_HISTORY_LABELS[event.action] ?? event.action}</p>
              <p className="text-pms-label text-muted-foreground">{formatWorkspaceDateTime(event.occurredAt)}</p>
              {event.reason && <p className="max-w-pms-copy text-pms-table">{event.reason}</p>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export interface PlanDetailProps {
  view: PlanView;
  /** Staff only: the name from the scoped masterlist, when it has one. */
  employeeName: string | null;
  /** Staff only. The employee view has no history. */
  history: readonly ImprovementPlanHistoryDto[] | null;
  /** Actions under each week, by week id (slices B and C). */
  weekActions?: (week: Week) => ReactNode;
  /** Actions of the plan itself, above its facts. */
  actions?: ReactNode;
}

/** One plan: its facts, failed indicators, weeks in date order, and, for staff, its history (PRD 12.9). */
export function PlanDetail({ view, employeeName, history, weekActions, actions }: PlanDetailProps) {
  const { plan } = view;
  const weeks: readonly Week[] = plan.weeks;
  return (
    <div className="grid min-w-0 gap-pms-section">
      <header className="grid gap-2">
        <h2 id="plan-title" className="text-pms-section-title text-balance">
          {titleOf(plan)}
        </h2>
        <div>
          <StatusBadge label={PIP_STATUS_LABELS[plan.state]} tone={PIP_STATUS_TONES[plan.state]} />
        </div>
      </header>

      {actions}

      <section className={CARD} aria-label="Plan facts">
        <DefinitionGrid
          items={present([
            { label: "Employee", value: employeeName ?? "Employee", isShown: view.viewer === "staff" },
            { label: "Origin", value: PIP_ORIGIN_LABELS[plan.origin] },
            { label: "Enrolled On", value: formatWorkspaceDate(plan.createdAt) },
            { label: "Acknowledged On", value: plan.acknowledgedAt ? formatWorkspaceDateTime(plan.acknowledgedAt) : "Not yet" },
            { label: "Closed On", value: formatWorkspaceDateTime(plan.closedAt), isShown: plan.closedAt !== null },
            { label: "Reason for Enrollment", value: plan.enrollmentReason, isShown: plan.enrollmentReason !== null },
            { label: "Completion Note", value: plan.completionNote, isShown: plan.completionNote !== null },
            { label: "Reason for Cancelling", value: plan.cancelReason, isShown: plan.cancelReason !== null },
          ])}
        />
      </section>

      {plan.sources.length > 0 && (
        <section className="grid gap-2" aria-labelledby="plan-sources">
          <h3 id="plan-sources" className="text-pms-section-title">
            Failed Indicators
          </h3>
          <ul className={CARD}>
            {plan.sources.map((source) => (
              <SourceItem key={source.sourceId} source={source} />
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-4" aria-labelledby="plan-weeks">
        <h3 id="plan-weeks" className="text-pms-section-title">
          Weekly Plan
        </h3>
        {weeks.length === 0 ? (
          <p className="text-pms-body text-muted-foreground">No weeks planned yet.</p>
        ) : (
          weeks.map((week) => (
            <WeekCard key={week.weekId} week={week}>
              {weekActions?.(week)}
            </WeekCard>
          ))
        )}
      </section>

      {history && <History events={history} />}
    </div>
  );
}
