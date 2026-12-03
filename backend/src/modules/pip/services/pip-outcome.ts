import type { PipWeekAssessment } from '../entities/pip-week-assessment.entity.js';
import type { PipWeek } from '../entities/pip-week.entity.js';

/**
 * Whether a verified actual reaches the week target in its direction (Pip-010). A missing
 * target, actual, or direction never reaches it: missing is never read as zero.
 */
export function reachesTarget(direction: string | null, target: number | null, actual: number | null): boolean {
  if (target === null || actual === null) return false;
  if (direction === 'higher_is_better') return actual >= target;
  if (direction === 'lower_is_better') return actual <= target;
  return false;
}

/** A week counts as met: assessed met, or missed with a verified actual that still reached the target (Q2). */
export function isWeekMet(week: Pick<PipWeek, 'direction' | 'targetValue'>, assessment: PipWeekAssessment | undefined): boolean {
  if (!assessment) return false;
  if (assessment.outcome === 'met') return true;
  return assessment.outcome === 'missed' && reachesTarget(week.direction, week.targetValue, assessment.verifiedActual);
}
