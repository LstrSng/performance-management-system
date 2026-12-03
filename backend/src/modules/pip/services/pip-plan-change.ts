import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { DataSource, EntityManager } from 'typeorm';
import { scopeOf, type ScopeReaders } from '../../202-files/services/file-scope.js';
import { PipPlan } from '../entities/pip-plan.entity.js';
import { accessOf, PLAN_NOT_FOUND } from './pip-access.js';

/** One change of a plan, inside its transaction, with the plan row locked. */
export interface PlanChange {
  manager: EntityManager;
  plan: PipPlan;
  actorId: string;
}

export interface PlanChangeDeps {
  dataSource: DataSource;
  readers: ScopeReaders;
}

const LOCK_FOR_WRITE = { mode: 'pessimistic_write' } as const;
const REFUSED = {
  staff: 'Only HR and the manager of the employee change an improvement plan.',
  subject: 'Only the employee of the plan does this.',
} as const;

/**
 * Runs one change of a plan by the role it needs: `staff` (HR of the company or the current
 * manager of the employee, never on their own plan) or `subject` (the employee of the plan).
 * The plan row is locked first, so two writes cannot both pass the same check.
 */
export async function changePlan<T>(
  deps: PlanChangeDeps,
  /** `notFound`: the 404 of the route, the same for a missing id and one outside the scope (CWE-204). */
  options: { userId: string; planId: string; role: 'staff' | 'subject'; notFound?: string },
  run: (change: PlanChange) => Promise<T>,
): Promise<T> {
  const scope = await scopeOf(deps.readers, options.userId);
  const actorId = scope.actorId;
  return deps.dataSource.transaction(async (manager) => {
    const plan = await manager
      .getRepository(PipPlan)
      .findOne({ where: { planId: options.planId, company: scope.company }, lock: LOCK_FOR_WRITE });
    const access = plan ? accessOf(scope, plan) : null;
    if (!plan || access === null) throw new NotFoundException(options.notFound ?? PLAN_NOT_FOUND);
    if (access !== options.role || actorId === null) throw new ForbiddenException(REFUSED[options.role]);
    return run({ manager, plan, actorId });
  });
}
