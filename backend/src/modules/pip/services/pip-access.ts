import type { FileScope } from '../../202-files/services/file-scope.js';
import type { PipPlan } from '../entities/pip-plan.entity.js';

/**
 * How the caller reaches a plan. `staff`: HR of the company or the current manager of the
 * employee. `subject`: the employee of the plan, once it leaves draft (PRD 12.3). Staff never
 * act on their own plan: they read it as its employee.
 */
export type PlanAccess = 'staff' | 'subject' | null;

export function accessOf(scope: FileScope, plan: PipPlan): PlanAccess {
  if (plan.employeeId === scope.actorId) return plan.state === 'draft' ? null : 'subject';
  return scope.isAdmin || scope.team.has(plan.employeeId) ? 'staff' : null;
}

export const PLAN_NOT_FOUND = 'Improvement plan not found.';
