import type { EvaluationStatus, ReviewDetailDto } from "@pms/shared-types";
import { CalendarCheckIcon, CheckIcon, ChevronRightIcon, LockIcon, TargetIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { StatusBadge } from "@/components/atoms/status-badge";
import { GuardedLink } from "@/components/molecules/guarded-link";
import { SectionCard } from "@/components/molecules/section-card";
import { buttonVariants } from "@/components/ui/button";
import { ASSESSMENT_LABELS, EVALUATION_STATUS_LABELS } from "@/constants/domain-labels";
import type { ReviewTone } from "@/constants/review-tones";
import { formatWorkspaceDate } from "@/utils/workspace-date";

type Stage = ReviewDetailDto["stages"][number];

const isFinished = ({ state }: Stage) => state === "submitted" || state === "completed";
/**
 * The active stage is where the work stands: the first that is not submitted, or the last one when
 * all are. It does not follow the review that is open: that may be a locked one, the reader own.
 */
function activeIndexOf(stages: readonly Stage[]): number {
  const open = stages.findIndex((stage) => !isFinished(stage));
  return open === -1 ? stages.length - 1 : open;
}

/** Finished is green and waiting is amber, as in the design. The lists keep their own mapping. */
const STAGE_TONES = {
  locked: "neutral",
  not_started: "queued",
  in_progress: "active",
  submitted: "complete",
  completed: "complete",
} as const satisfies Record<EvaluationStatus, ReviewTone>;

type StageTone = (typeof STAGE_TONES)[EvaluationStatus];

/*
 * Written whole, for Tailwind. A light wash of the accent of the tone: the pastel surfaces carry dark ink
 * for the badge and the mark, and would turn gray under the light text of the dark theme.
 */
const CARD_TONE_CLASS = {
  neutral: "border-(--pms-review-neutral-accent)/40 bg-(--pms-review-neutral-accent)/10",
  // The pale badge of this tone is nearly the wash itself: the card stays plain, so that the badge shows.
  active: "border-(--pms-review-active-border) bg-card",
  queued: "border-(--pms-review-queued-accent)/40 bg-(--pms-review-queued-accent)/10",
  complete: "border-(--pms-review-complete-accent)/40 bg-(--pms-review-complete-accent)/10",
} as const satisfies Record<StageTone, string>;

const MARK_TONE_CLASS = {
  neutral: "border-(--pms-review-neutral-accent) bg-(--pms-review-neutral-surface) text-(color:--pms-review-neutral-ink)",
  active: "border-(--pms-review-active-accent) bg-(--pms-review-active-surface) text-(color:--pms-review-active-ink)",
  queued: "border-(--pms-review-queued-accent) bg-(--pms-review-queued-surface) text-(color:--pms-review-queued-ink)",
  complete: "border-(--pms-review-complete-accent) bg-(--pms-review-complete-surface) text-(color:--pms-review-complete-ink)",
} as const satisfies Record<StageTone, string>;

/** A finished stage shows a check and any other one its place in the order. The active one is blue. */
function StageMark({ stage, position, isActive }: { stage: Stage; position: number; isActive: boolean }) {
  const skin = isActive ? "border-transparent bg-primary text-primary-foreground" : MARK_TONE_CLASS[STAGE_TONES[stage.state]];
  return (
    <span className={`grid size-7 shrink-0 place-items-center rounded-full border text-pms-label tabular-nums ${skin}`}>
      {isFinished(stage) ? <CheckIcon aria-hidden="true" className="size-4" /> : position}
    </span>
  );
}

/** The status at the end of the title: a pill, or a lock on a locked stage. */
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
  return <StatusBadge label={label} tone={STAGE_TONES[stage.state]} />;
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

/** The stages of the participant in order, as cards, with the active one marked. A card with a review of its own opens it. */
function StageCards({ stages, hrefOf }: { stages: ReviewDetailDto["stages"]; hrefOf: (assignmentId: string) => string }) {
  if (stages.length === 0) return null;
  const layout = stages.length > 3 ? MANY_STAGES : FEW_STAGES;
  const activeIndex = activeIndexOf(stages);
  return (
    <SectionCard title="Evaluation Overview" icon={CalendarCheckIcon} description="Track the status of each evaluation stage." hasDivider={false}>
      <div className="@container min-w-0">
        <ol aria-label="Assessment stages" className={`grid min-w-0 gap-2 ${layout.list}`}>
          {stages.map((stage, index) => {
            const isActive = index === activeIndex;
            // A stage in progress is drawn by its tone (a white card, the blue border): that is the active look. Any
            // other active stage takes the primary color. The hairline keeps a pale pill a pill on any card.
            const look = isActive && stage.state !== "in_progress" ? "border-primary bg-primary/5" : CARD_TONE_CLASS[STAGE_TONES[stage.state]];
            const cardClass = `flex min-w-0 flex-1 items-start gap-2 rounded-pms-control border p-3 [&_[data-slot=badge]]:border-current/25 ${layout.card} ${look}`;
            const content = (
              <>
                <StageMark stage={stage} position={index + 1} isActive={isActive} />
                <div className="grid min-w-0 flex-1 content-start justify-items-start gap-1 self-stretch">
                  <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
                    <span className="text-pms-table font-semibold">{ASSESSMENT_LABELS[stage.perspective]}</span>
                    <StageStatus stage={stage} />
                  </div>
                  <span className="text-pms-label font-normal text-(color:--pms-subtitle)">{`Due ${formatWorkspaceDate(stage.deadline)}`}</span>
                  {stage.state === "locked" && <span className="text-pms-label font-normal text-(color:--pms-subtitle)">Awaiting previous assessment</span>}
                </div>
              </>
            );
            return (
              <li key={`${stage.perspective}-${index}`} aria-current={isActive ? "step" : undefined} className="relative flex min-w-0">
                {/* The arrow hangs in the middle of the gap, so every card has the same width. */}
                {index > 0 && (
                  <ChevronRightIcon aria-hidden="true" className={`absolute -start-4.5 top-1/2 hidden size-4 -translate-y-1/2 text-muted-foreground ${layout.arrow}`} />
                )}
                {/* A locked stage has nothing to read yet, so it is no link. */}
                {stage.assignmentId && !stage.isCurrent && stage.state !== "locked" ? (
                  <GuardedLink href={hrefOf(stage.assignmentId)} className={`${cardClass} hover:border-primary`}>
                    {content}
                  </GuardedLink>
                ) : (
                  <div className={cardClass}>{content}</div>
                )}
              </li>
            );
          })}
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

interface ReviewAssessmentHeaderProps {
  review: ReviewDetailDto;
  goalsContent?: ReactNode;
  /** The address of the review of another stage. */
  hrefOf: (assignmentId: string) => string;
}

export function ReviewAssessmentHeader({ review, goalsContent, hrefOf }: ReviewAssessmentHeaderProps) {
  return (
    <>
      <StageCards stages={review.stages} hrefOf={hrefOf} />
      <GoalsCard goals={review.goals} content={goalsContent} />
    </>
  );
}
