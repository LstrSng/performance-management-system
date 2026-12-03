import { randomUUID } from 'node:crypto';
import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type {
  AssessPlanWeekRequestDto,
  CancelPlanRequestDto,
  ClosePlanRequestDto,
  PipStatus,
  ReturnPlanWeekRequestDto,
} from '@pms/shared-types';
import { DataSource, In, type EntityManager, type Repository } from 'typeorm';
import { writeAudit } from '../../../common/audit/write-audit.js';
import { Notification } from '../../202-files/entities/notification.entity.js';
import type { ScopeReaders } from '../../202-files/services/file-scope.js';
import { User } from '../../auth/entities/user.entity.js';
import { EmployeeDomain } from '../../employees/entities/employee-domain.entity.js';
import { CompanyResolver } from '../../kpi-goals/services/company-resolver.service.js';
import { ManagerAssignment } from '../../review-cycles/entities/manager-assignment.entity.js';
import { dayOf } from '../../review-cycles/services/cycle-facts.js';
import { PipPlan } from '../entities/pip-plan.entity.js';
import { PipSource } from '../entities/pip-source.entity.js';
import { PipWeekAssessment } from '../entities/pip-week-assessment.entity.js';
import { PipWeekUpdate } from '../entities/pip-week-update.entity.js';
import { PipWeek } from '../entities/pip-week.entity.js';
import { coverageBlockers, type PlanBlocker } from './pip-coverage.js';
import { isWeekMet, reachesTarget } from './pip-outcome.js';
import { changePlan, type PlanChange } from './pip-plan-change.js';

const OPEN_STATES: readonly PipStatus[] = ['awaiting_planning', 'draft', 'active'];
const WEEK_NOT_FOUND = 'Plan week not found.';
const NOT_ACTIVE = 'This plan is not active.';

/** One week of an active plan, read again under the plan lock, and not yet assessed. */
interface WeekChange extends PlanChange {
  week: PipWeek;
}

/** What staff decide on a plan (Pip-009 to Pip-012): return, assess, close, cancel. */
@Injectable()
export class PipOutcomesService {
  private readonly readers: ScopeReaders;

  constructor(
    @InjectRepository(PipWeek) private readonly weeks: Repository<PipWeek>,
    @InjectRepository(EmployeeDomain) employees: Repository<EmployeeDomain>,
    @InjectRepository(ManagerAssignment) managers: Repository<ManagerAssignment>,
    @InjectRepository(User) users: Repository<User>,
    companies: CompanyResolver,
    private readonly dataSource: DataSource,
  ) {
    this.readers = { users, employees, managers, companies };
  }

  returnUpdate(userId: string, weekId: string, body: ReturnPlanWeekRequestDto): Promise<PipWeekUpdate> {
    return this.changeOpenWeek(userId, weekId, async ({ manager, plan, actorId }) => {
      const updates = manager.getRepository(PipWeekUpdate);
      const update = await updates.findOne({ where: { weekId } });
      if (update?.status !== 'submitted') throw new ConflictException('There is no submitted update to return.');
      const returned = { ...update, status: 'returned' as const, returnedReason: body.returnedReason, updatedAt: new Date() };
      await updates.save(returned);
      // The reason stays on the update, which checks who reads it: the message names no plan text.
      await this.notify(manager, plan, 'Your weekly update on your improvement plan was returned for a correction. Open PIP to read why.');
      await writeAudit(manager, {
        entityType: 'pip_plan',
        entityId: plan.planId,
        action: 'update_returned',
        actorId,
        beforeJson: { weekId, status: 'submitted' },
        afterJson: { weekId, status: 'returned' },
        reason: body.returnedReason,
      });
      return returned;
    });
  }

  /**
   * Pip-010: on or after the week end. The server derives the outcome: missed with no submitted
   * update (a reason is then required), else met or not met against the week target.
   */
  assess(userId: string, weekId: string, body: AssessPlanWeekRequestDto): Promise<PipWeekAssessment> {
    return this.changeOpenWeek(userId, weekId, async ({ manager, plan, actorId, week }) => {
      if (dayOf(new Date()) < week.endDate) throw new UnprocessableEntityException('Assess a week on or after its last day.');
      const update = await manager.getRepository(PipWeekUpdate).findOne({ where: { weekId } });
      const submitted = update?.status === 'submitted' ? update : null;
      if (!submitted && !body.missedReason) throw new UnprocessableEntityException('Explain why the weekly update is missing.');

      const isReached = reachesTarget(week.direction, week.targetValue, body.verifiedActual);
      const assessments = manager.getRepository(PipWeekAssessment);
      const assessment = assessments.create({
        assessmentId: randomUUID(),
        weekId,
        updateId: submitted?.updateId ?? null,
        assessorId: actorId,
        outcome: submitted ? (isReached ? 'met' : 'not_met') : 'missed',
        verifiedActual: body.verifiedActual,
        remarks: body.remarks,
        missedReason: submitted ? null : body.missedReason,
        assessedAt: new Date(),
      });
      await assessments.save(assessment);
      await manager.getRepository(PipWeek).save({
        ...week,
        status: isReached ? 'completed' : 'not_met',
        assessmentReasonMissed: assessment.missedReason,
        updatedAt: new Date(),
      });
      await writeAudit(manager, {
        entityType: 'pip_plan',
        entityId: plan.planId,
        action: 'week_assessed',
        actorId,
        beforeJson: null,
        afterJson: { weekId, outcome: assessment.outcome, verifiedActual: body.verifiedActual },
        reason: assessment.missedReason,
      });
      return assessment;
    });
  }

  /** Pip-012: every week assessed, coverage resolved, referrals reviewed. The latest week of each chain decides (Pip-011). */
  close(userId: string, planId: string, body: ClosePlanRequestDto): Promise<PipPlan> {
    return this.asStaff(userId, planId, async ({ manager, plan, actorId }) => {
      if (plan.state !== 'active') throw new ConflictException('Only an active plan can close.');
      const weeks = await manager.getRepository(PipWeek).find({ where: { planId } });
      const assessments = weeks.length
        ? await manager.getRepository(PipWeekAssessment).find({ where: { weekId: In(weeks.map((week) => week.weekId)) } })
        : [];
      const sources = await manager.getRepository(PipSource).find({ where: { planId } });
      const blockers: PlanBlocker[] = [
        ...(weeks.length === 0 ? [{ field: 'weeks', code: 'NO_WEEK', message: 'Plan at least one week.' }] : []),
        ...weeks
          .filter((week) => !assessments.some((row) => row.weekId === week.weekId))
          .map((week) => ({
            field: `weeks.${week.weekId}`,
            code: 'WEEK_NOT_ASSESSED',
            message: `Assess the week of ${week.startDate} to ${week.endDate}.`,
          })),
        ...coverageBlockers(plan, sources),
      ];
      if (blockers.length > 0) throw new UnprocessableEntityException({ message: 'The plan cannot close yet.', details: blockers });

      const latest = weeks.filter((week) => !weeks.some((child) => child.followUpOfWeekId === week.weekId));
      const isMet = latest.every((week) => isWeekMet(week, assessments.find((row) => row.weekId === week.weekId)));
      return this.finish(manager, actorId, plan, {
        state: isMet ? 'completed' : 'not_met',
        completionNote: body.completionNote,
        action: 'closed',
        reason: null,
      });
    });
  }

  cancel(userId: string, planId: string, body: CancelPlanRequestDto): Promise<PipPlan> {
    return this.asStaff(userId, planId, async ({ manager, plan, actorId }) => {
      if (!OPEN_STATES.includes(plan.state)) throw new ConflictException('This plan is already closed.');
      return this.finish(manager, actorId, plan, { state: 'cancelled', cancelReason: body.cancelReason, action: 'cancelled', reason: body.cancelReason });
    });
  }

  /** Ends a plan: read-only from now on (Pip-012). */
  private async finish(
    manager: EntityManager,
    actorId: string,
    plan: PipPlan,
    end: { state: PipStatus; completionNote?: string; cancelReason?: string; action: string; reason: string | null },
  ): Promise<PipPlan> {
    const { action, reason, ...fields } = end;
    const finished = { ...plan, ...fields, closedAt: new Date() };
    await manager.getRepository(PipPlan).save(finished);
    await writeAudit(manager, {
      entityType: 'pip_plan',
      entityId: plan.planId,
      action,
      actorId,
      beforeJson: { state: plan.state },
      afterJson: { state: finished.state },
      reason,
    });
    return finished;
  }

  private async notify(manager: EntityManager, plan: PipPlan, message: string): Promise<void> {
    const notifications = manager.getRepository(Notification);
    await notifications.save(
      notifications.create({
        notificationId: randomUUID(),
        recipientId: plan.employeeId,
        sourceType: 'pip',
        sourceId: plan.planId,
        message,
        readAt: null,
        createdAt: new Date(),
      }),
    );
  }

  /** A staff change of one week of an active plan that is not assessed yet. */
  private async changeOpenWeek<T>(userId: string, weekId: string, run: (change: WeekChange) => Promise<T>): Promise<T> {
    const found = await this.weeks.findOne({ where: { weekId } });
    if (!found) throw new NotFoundException(WEEK_NOT_FOUND);
    return this.asStaff(userId, found.planId, async (change) => {
      if (change.plan.state !== 'active') throw new ConflictException(NOT_ACTIVE);
      const week = await change.manager.getRepository(PipWeek).findOne({ where: { weekId } });
      if (!week) throw new NotFoundException(WEEK_NOT_FOUND);
      if (await change.manager.getRepository(PipWeekAssessment).findOne({ where: { weekId } })) {
        throw new ConflictException('This week is assessed.');
      }
      return run({ ...change, week });
    }, WEEK_NOT_FOUND);
  }

  private asStaff<T>(userId: string, planId: string, run: (change: PlanChange) => Promise<T>, notFound?: string): Promise<T> {
    return changePlan({ dataSource: this.dataSource, readers: this.readers }, { userId, planId, role: 'staff', notFound }, run);
  }
}
