import type { AccomplishmentDetailDto } from "@pms/shared-types";

import { DataTable } from "@/components/organisms/data-table";
import { Progress } from "@/components/ui/progress";
import { achievementPercent } from "@/features/position-goals/services/achievement";
import { showsReportedValues } from "@/features/position-goals/services/reported-values";
import { targetResult, type TargetResult } from "@/features/position-goals/services/target-result";

type Indicator = AccomplishmentDetailDto["kpi"]["indicators"][number];

const RESULT_WORDS = { met: "Target Met", below: "Below Target" } as const;
const BAR_CLASS = "w-full [&_[data-slot=progress-indicator]]:bg-(--pms-review-complete-accent)";
/** The look of this table alone, as in the design: a gray header and tall rows. */
const FRAME_CLASS =
  "min-w-0 overflow-hidden rounded-pms-control border border-border [&_thead]:bg-muted/60 [&_thead]:tracking-[0.08em] sm:[&_td]:px-3 sm:[&_td]:py-5 sm:[&_th]:px-3";
const SCORE_CLASS =
  "inline-block rounded-pms-control border border-(--pms-review-complete-accent)/30 bg-(--pms-review-complete-surface) px-2 py-1 text-pms-label whitespace-nowrap text-(color:--pms-review-complete-ink) tabular-nums";

/** A value in the unit of its indicator: a percent sticks to its number, any other unit follows it. */
function inUnit(value: number, unit: string | null): string {
  if (!unit) return String(value);
  return /^(%|percent(age)?)$/i.test(unit.trim()) ? `${value}%` : `${value} ${unit}`;
}

/** The words beside the percent: that the target is met, or how far under it the value is. */
function noteOf(result: TargetResult, percent: number | null): string {
  if (result === "met" || percent === null) return RESULT_WORDS[result];
  // The percent is rounded already: under 100 it is short by 0.1 or more.
  return percent < 100 ? `-${(100 - percent).toFixed(1)}%` : RESULT_WORDS.below;
}

interface AchievementProps {
  status: AccomplishmentDetailDto["status"];
  indicator: Indicator;
  actual: number | null;
}

/** The percent of the target, a note on it, and a bar. A draft and a returned report state nothing. */
function Achievement({ status, indicator, actual }: AchievementProps) {
  const result = targetResult(status, indicator, actual);
  if (!result) return <span className="text-pms-label text-(color:--pms-subtitle)">Not available</span>;
  const percent = achievementPercent(indicator, actual);
  const note = noteOf(result, percent);

  return (
    <div className="grid w-full min-w-32 gap-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        {percent !== null && <span className="text-pms-label text-(color:--pms-feedback-success) tabular-nums">{`${percent.toFixed(1)}%`}</span>}
        <span className="text-pms-label font-normal text-(color:--pms-subtitle) tabular-nums">
          {status === "submitted" ? `${note} · Unverified` : note}
        </span>
      </div>
      {/* The primitive stops the bar at full: the words above keep the real percent. */}
      {percent !== null && <Progress value={percent} aria-label={`Achievement of ${indicator.name}`} className={BAR_CLASS} />}
    </div>
  );
}

interface GoalAchievementTableProps {
  detail: AccomplishmentDetailDto;
  /** The scores that the caller may read, in words, by indicator id. */
  scores: ReadonlyMap<string, string>;
  /** What stands where there is no score: why the caller reads none. */
  noScore: string;
}

/** What each indicator of a goal report reached, for a reader of the review. */
export function GoalAchievementTable({ detail, scores, noScore }: GoalAchievementTableProps) {
  const hasValues = showsReportedValues(detail);
  const values = new Map(detail.actuals.map((actual) => [actual.indicatorId, actual.actualValue]));
  const actualOf = ({ indicatorId }: Indicator) => values.get(indicatorId) ?? null;
  const actualWords = (indicator: Indicator) => {
    if (!hasValues) return "Not shown";
    const actual = actualOf(indicator);
    return actual === null ? "Not reported" : inUnit(actual, indicator.unit);
  };

  return (
    <div className={FRAME_CLASS}>
      <DataTable
        caption="Goals performance"
        rows={detail.kpi.indicators}
        getRowId={(indicator) => indicator.indicatorId}
        emptyMessage="This template has no indicators."
        columns={[
          {
            id: "indicator",
            heading: "Indicator",
            renderCell: (indicator) => <span className="font-semibold whitespace-normal">{indicator.name}</span>,
          },
          { id: "weight", heading: "Weight", renderCell: (indicator) => `${indicator.weight}%` },
          {
            id: "target",
            heading: "Target",
            renderCell: (indicator) => (indicator.target === null ? "Not set" : inUnit(indicator.target, indicator.unit)),
          },
          { id: "actual", heading: "Actual Result", renderCell: actualWords },
          {
            id: "achievement",
            heading: "Achievement",
            renderCell: (indicator) => <Achievement status={detail.status} indicator={indicator} actual={actualOf(indicator)} />,
          },
          {
            id: "score",
            heading: "Score",
            renderCell: ({ indicatorId }) => {
              const score = scores.get(indicatorId);
              return score ? <span className={SCORE_CLASS}>{score}</span> : <span className="text-pms-label font-normal text-(color:--pms-subtitle)">{noScore}</span>;
            },
          },
        ]}
      />
    </div>
  );
}
