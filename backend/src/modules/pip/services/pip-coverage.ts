import type { PipPlan } from '../entities/pip-plan.entity.js';
import type { PipSource } from '../entities/pip-source.entity.js';

/** One reason a plan cannot start or close, as a field detail of a 422. */
export interface PlanBlocker {
  field: string;
  code: string;
  message: string;
}

/**
 * Pip-007, Pip-008, Pip-012: every failed source has a week or an exclusion, and no later
 * referral waits for review. Both activation and closure require it.
 */
export function coverageBlockers(plan: Pick<PipPlan, 'isReferralReviewRequired'>, sources: PipSource[]): PlanBlocker[] {
  return [
    ...sources
      .filter((source) => !source.coveredByWeekId && !source.exclusionReason)
      .map((source) => ({
        field: `sources.${source.sourceId}`,
        code: 'NOT_COVERED',
        message: 'Plan a week for this indicator or exclude it.',
      })),
    ...(plan.isReferralReviewRequired
      ? [{ field: 'referral', code: 'REFERRAL_NOT_REVIEWED', message: 'Review the referral of the later failed indicators.' }]
      : []),
  ];
}
