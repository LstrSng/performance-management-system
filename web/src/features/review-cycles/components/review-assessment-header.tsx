import type { ReviewDetailDto } from "@pms/shared-types";
import { CalendarCheckIcon, CheckIcon, ChevronRightIcon, LockIcon, TargetIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { StatusBadge } from "@/components/atoms/status-badge";
import { SectionCard } from "@/components/molecules/section-card";
import { buttonVariants } from "@/components/ui/button";
import {
  ASSESSMENT_LABELS,
  EVALUATION_STATUS_LABELS,
  EVALUATION_STATUS_TONES,
} from "@/constants/domain-labels";
import { formatWorkspaceDate } from "@/utils/workspace-date";

type Stage = ReviewDetailDto["stages"][number];

const isFinished = ({ state }: Stage) => state === "submitted" || state === "completed";
/** The stage that is open for work now. */
const isOpen = (stage: Stage) => stage.isCurrent && !isFinished(stage) && stage.state !== "locked";

/** A finished stage and the open one show a check, and any other one its place in the order. */
function StageMark({ stage, position }: { stage: Stage; position: number }) {
  if (isFinished(stage) || isOpen(stage)) {
    return (
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
        <CheckIcon aria-hidden="true" className="size-4" />
      </span>
    );
  }
  return (
    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-pms-label text-(color:--pms-subtitle) tabular-nums">
      {position}
    </span>
  );
}

/** The status at the end of the title: an outline on the open stage, a lock on a locked one. */
function StageStatus({ stage }: { stage: Stage }) {
  const label = EVALUATION_STATUS_LABELS[stage.state];
  if (stage.state === "locked") {
    return (
      <span className="flex items-center gap-1 text-pms-label text-(color:--pms-subtitle)">
        <LockIcon aria-hidden="true" className="size-3.5 shrink-0" />
        {label}
      </span>
    );
  }
  if (isOpen(stage)) return <span className="rounded-pms-tag border border-primary px-2 py-0.5 text-pms-label text-primary">{label}</span>;
  return <StatusBadge label={label} tone={EVALUATION_STATUS_TONES[stage.state]} />;
}

/*
 * Where the row starts, and the arrows with it. Equal columns: two or three stages fit a row
 * sooner than four or five, which stand in two columns until then. Written whole, for Tailwind.
 */
const FEW_STAGES = { list: "@xl:grid-flow-col @xl:auto-cols-fr @xl:gap-5", arrow: "@xl:block", card: "" };
const MANY_STAGES = {
  list: "@sm:grid-cols-2 @2xl:grid-flow-col @2xl:grid-cols-none @2xl:auto-cols-fr @2xl:gap-5",
  arrow: "@2xl:block",
  // The columns of a long row are narrow: the mark stands over the words until the card is wide.
  card: "@2xl:flex-col @5xl:flex-row",
};

/** The stages of the participant in order, as cards, with this one marked. */
function StageCards({ stages }: { stages: ReviewDetailDto["stages"] }) {
  if (stages.length === 0) return null;
  const layout = stages.length > 3 ? MANY_STAGES : FEW_STAGES;
  return (
    <SectionCard title="Evaluation Overview" icon={CalendarCheckIcon} description="Track the status of each evaluation stage." hasDivider={false}>
      <div className="@container min-w-0">
        <ol aria-label="Assessment stages" className={`grid min-w-0 gap-2 ${layout.list}`}>
          {stages.map((stage, index) => (
            <li
              key={`${stage.perspective}-${index}`}
              aria-current={stage.isCurrent ? "step" : undefined}
              className="relative flex min-w-0"
            >
              {/* The arrow hangs in the middle of the gap, so every card has the same width. */}
              {index > 0 && (
                <ChevronRightIcon aria-hidden="true" className={`absolute -start-4.5 top-1/2 hidden size-4 -translate-y-1/2 text-muted-foreground ${layout.arrow}`} />
              )}
              <div
                className={`flex min-w-0 flex-1 items-start gap-2 rounded-pms-control border p-3 ${layout.card} ${stage.isCurrent ? "border-primary bg-primary/5" : "border-border bg-muted/40"}`}
              >
                <StageMark stage={stage} position={index + 1} />
                <div className="grid min-w-0 flex-1 content-start justify-items-start gap-1 self-stretch">
                  <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
                    <span className="text-pms-table font-semibold">{ASSESSMENT_LABELS[stage.perspective]}</span>
                    <StageStatus stage={stage} />
                  </div>
                  <span className="text-pms-label font-normal text-(color:--pms-subtitle)">{`Due ${formatWorkspaceDate(stage.deadline)}`}</span>
                  {stage.state === "locked" && <span className="text-pms-label font-normal text-(color:--pms-subtitle)">Awaiting previous assessment</span>}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </SectionCard>
  );
}

/** The KPI report that this assessment goes with, and the way to it. */
function GoalsCard({ goals, content }: { goals: ReviewDetailDto["goals"]; content: ReactNode }) {
  if (!goals) return null;
  return (
    <SectionCard
      title="Goals Performance"
      icon={TargetIcon}
      action={
        <Link
          href={`/goals/${goals.accomplishmentId}`}
          className={buttonVariants({ variant: "link", className: "min-h-pms-touch rounded-pms-control px-0 text-primary" })}
        >
          Open Goals
        </Link>
      }
    >
      {content}
    </SectionCard>
  );
}

export function ReviewAssessmentHeader({ review, goalsContent }: { review: ReviewDetailDto; goalsContent?: ReactNode }) {
  return (
    <>
      <StageCards stages={review.stages} />
      <GoalsCard goals={review.goals} content={goalsContent} />
    </>
  );
}
