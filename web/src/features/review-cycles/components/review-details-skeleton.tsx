import { CalendarCheckIcon, ChartColumnIncreasingIcon, TargetIcon } from "lucide-react";

import { PageHeader } from "@/components/molecules/page-header";
import { SectionCard } from "@/components/molecules/section-card";
import { SkeletonRegion } from "@/components/molecules/skeleton-region";
import { DataTableSkeleton } from "@/components/organisms/data-table-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

/** The columns of the goals table. A test keeps them equal to the real ones. */
const GOAL_HEADINGS = ["Indicator", "Weight", "Target", "Actual Result", "Achievement", "Score"] as const;
/** The look of the goals table alone, as in `GoalAchievementTable`: a gray header and tall rows. */
const GOALS_FRAME_CLASS =
  "min-w-0 overflow-hidden rounded-pms-control border border-border [&_thead]:bg-muted/60 [&_thead]:tracking-[0.08em] sm:[&_td]:px-3 sm:[&_td]:py-5 sm:[&_th]:px-3";

/** One line of text of a size: the bar is as tall as the line, so it follows the fluid size. */
const Line = ({ className }: { className: string }) => <Skeleton className={`h-[1lh] ${className}`} />;

function FactsSkeleton() {
  return (
    // The grid of `ReviewSummary`: one column, two from the small container, one row from the wide one.
    <div className="@container min-w-0 rounded-pms-card border border-border bg-card p-4">
      <div className="grid grid-cols-1 gap-4 @sm:grid-cols-2 @2xl:flex @2xl:items-center @2xl:gap-6">
        <div className="col-span-full flex min-w-0 items-center gap-2 @2xl:flex-auto">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          {/* Three lines, as the real fact: the label, the name, and the position. */}
          <div className="grid w-full">
            <Line className="w-12 text-pms-label" />
            <Line className="w-full max-w-28 text-pms-table" />
            <Line className="w-full max-w-20 text-pms-label" />
          </div>
        </div>
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="flex min-w-0 items-center gap-2 @2xl:flex-auto">
            <Skeleton className="size-8 shrink-0 rounded-pms-control" />
            <div className="grid w-full gap-1">
              <Line className="w-12 text-pms-label" />
              <Line className="w-full max-w-20 text-pms-table" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <SectionCard title="Evaluation Overview" icon={CalendarCheckIcon} description="Track the status of each evaluation stage." hasDivider={false}>
      <div className="@container min-w-0">
        <div className="grid gap-2 @xl:grid-flow-col @xl:auto-cols-fr @xl:gap-5">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-[4.7rem] rounded-pms-control" />
          ))}
        </div>
      </div>
    </SectionCard>
  );
}

function GoalsSkeleton() {
  return (
    <SectionCard title="Goals Performance" icon={TargetIcon}>
      <div className="grid min-w-0 gap-1">
        <Line className="w-64 text-pms-table" />
        <Line className="w-full max-w-pms-copy text-pms-table" />
      </div>
      <div className={GOALS_FRAME_CLASS}>
        <DataTableSkeleton headings={GOAL_HEADINGS} rows={3} />
      </div>
    </SectionCard>
  );
}

function BehaviorSkeleton() {
  return (
    <SectionCard title="Behavioral Performance" icon={TargetIcon}>
      {Array.from({ length: 3 }, (_, index) => (
        <Skeleton key={index} className="h-14 rounded-pms-control" />
      ))}
    </SectionCard>
  );
}

function ProgressSkeleton() {
  return (
    <div className="grid min-w-0 gap-4 rounded-pms-card border border-border bg-card p-4 sm:p-6">
      <div className="grid gap-1">
        <h2 className="flex items-center gap-2 text-pms-card-title">
          <ChartColumnIncreasingIcon aria-hidden="true" className="size-5 shrink-0 text-primary" />
          Review Progress
        </h2>
        <Line className="w-28 text-pms-label" />
      </div>
      <div className="grid gap-1">
        <Skeleton className="h-8 w-20" />
        <Line className="w-44 text-pms-table" />
      </div>
      <Skeleton className="h-2 w-full rounded-full" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-24 rounded-pms-control" />
        <Skeleton className="h-24 rounded-pms-control" />
      </div>
      <Skeleton className="h-[4.5rem] rounded-pms-control" />
    </div>
  );
}

/**
 * The loading state of Review Details: the way back, the heading, the cards that every review has,
 * and the progress beside them. The titles are text because they are known before the data. The
 * boxes copy the form: where it scrolls, and where the progress stands (`EvaluatorScoringForm`).
 */
export function ReviewDetailsSkeleton() {
  return (
    <SkeletonRegion label="Loading the review" className="flex min-w-0 flex-col gap-4 split:min-h-0 split:flex-1">
      <div className="grid min-w-0 gap-1 bg-background pinned:py-3">
        <Skeleton data-slot="skeleton-back" aria-hidden="true" className="h-pms-touch w-40 rounded-pms-control" />
        <PageHeader
          title="Review Details"
          description={
            // A bar in the line of the text: the description sits in a paragraph, where a block is not allowed.
            <span
              data-slot="skeleton-subtitle"
              aria-hidden="true"
              className="block h-[1lh] w-64 max-w-full animate-pulse rounded-md bg-muted motion-reduce:animate-none"
            />
          }
        />
      </div>
      <div
        data-slot="skeleton-body"
        className="grid min-w-0 gap-4 split:min-h-0 split:flex-1 split:grid-cols-[minmax(0,1fr)_18rem] split:grid-rows-[minmax(0,1fr)]"
      >
        <div aria-hidden="true" className="relative min-w-0 split:-mx-1.5 split:overflow-y-auto split:px-1.5 split:pt-1.5 split:pb-6">
          <div className="grid min-w-0 gap-4">
            <FactsSkeleton />
            <OverviewSkeleton />
            <GoalsSkeleton />
            <BehaviorSkeleton />
          </div>
        </div>
        <div aria-hidden="true" className="relative grid min-w-0 content-start gap-4 split:overflow-y-auto split:pt-1.5 split:pb-6">
          <ProgressSkeleton />
        </div>
      </div>
    </SkeletonRegion>
  );
}
