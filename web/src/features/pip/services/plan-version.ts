import type { ImprovementPlanDto } from "@pms/shared-types";

/**
 * A key that changes with every fact a gate (start, close) reads: the state, each week and its
 * update and assessment, each source's coverage, and the referral flag. A panel keyed by it
 * remounts after a change, so an alert about the plan before the change does not stay.
 */
export function planVersion(plan: ImprovementPlanDto): string {
  return [
    plan.state,
    plan.isReferralReviewRequired,
    ...plan.weeks.map((week) => `${week.weekId}:${week.update?.status ?? "-"}:${week.assessment ? "assessed" : "-"}`),
    ...plan.sources.map((source) => `${source.coveredByWeekId}:${source.exclusionReason}:${source.isReferralReviewed}`),
  ].join("|");
}
