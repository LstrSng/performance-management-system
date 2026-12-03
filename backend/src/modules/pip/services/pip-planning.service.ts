import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { ExcludeIndicatorRequestDto, PipStatus, PlanWeekRequestDto } from '@pms/shared-types';
import { DataSource, type EntityManager, type Repository } from 'typeorm';
import { writeAudit } from '../../../common/audit/write-audit.js';
import { Notification } from '../../202-files/entities/notification.entity.js';
import type { ScopeReaders } from '../../202-files/services/file-scope.js';
import { User } from '../../auth/entities/user.entity.js';
import { EmployeeDomain } from '../../employees/entities/employee-domain.entity.js';
import { CompanyResolver } from '../../kpi-goals/services/company-resolver.service.js';
import { ManagerAssignment } from '../../review-cycles/entities/manager-assignment.entity.js';
import { PipPlan } from '../entities/pip-plan.entity.js';
import { PipSource } from '../entities/pip-source.entity.js';
import { PipWeek } from '../entities/pip-week.entity.js';
import { coverageBlockers } from './pip-coverage.js';
import { changePlan, type PlanChange } from './pip-plan-change.js';

/** New weeks are planned before the plan starts (PRD 12.3). */
const PLANNING_STATES: readonly PipStatus[] = ['awaiting_planning', 'draft'];
/** A later referral can reopen coverage of an active plan (Pip-008). */
const COVERAGE_STATES: readonly PipStatus[] = [...PLANNING_STATES, 'active'];
const SOURCE_NOT_FOUND = 'Failed indicator not found.';
const WEEK_NOT_FOUND = 'Plan week not found.';
const CLOSED = 'This plan is closed: its indicators cannot change.';


/** The dates of a week, as the overlap check reads them. */
type Dates = Pick<PipWeek, 'startDate' | 'endDate'>;

/** Pip-006: weeks of one plan never share a day. `selfId` is the week being edited. */
function requireNoOverlap(siblings: PipWeek[], dates: Dates, selfId: string | null): void {
  const clash = siblings.some(
    (week) => week.weekId !== selfId && dates.startDate <= week.endDate && dates.endDate >= week.startDate,
  );
  if (clash) throw new UnprocessableEntityException('A plan week cannot overlap another week of the plan.');
}

/** Pip-011: a follow-up keeps the source of its week, starts after it, and joins an active plan. */
function requireFollowUp(plan: PipPlan, siblings: PipWeek[], body: PlanWeekRequestDto): void {
  if (plan.state !== 'active') throw new ConflictException('A follow-up week is added to an active plan.');
  const parent = siblings.find((week) => week.weekId === body.followUpOfWeekId);
  if (!parent) throw new UnprocessableEntityException('Choose a week of this plan to follow up.');
  if (parent.sourceId !== body.sourceId) throw new UnprocessableEntityException('A follow-up week keeps the indicator of its week.');
  if (body.startDate <= parent.endDate) throw new UnprocessableEntityException('A follow-up week starts after the week it follows.');
  // One chain has one latest week, which decides its outcome: a chain never branches.
  if (siblings.some((week) => week.followUpOfWeekId === parent.weekId)) {
    throw new UnprocessableEntityException('Follow up the latest week of this chain.');
  }
}

/** The fields that a week takes from its body. */
const weekFields = (body: PlanWeekRequestDto) => ({
  focus: body.focus,
  goalDescription: body.goalDescription,
  actions: body.actions || null,
  support: body.support || null,
  targetValue: body.targetValue,
  unit: body.unit,
  direction: body.direction,
  startDate: body.startDate,
  endDate: body.endDate,
  sourceId: body.sourceId,
});

const datesOf = (week: Pick<PipWeek, 'sourceId' | 'startDate' | 'endDate'>) => ({
  sourceId: week.sourceId,
  startDate: week.startDate,
  endDate: week.endDate,
});

/** Planning of a plan (PRD 12, Pip-006 to Pip-008, Pip-011): weeks, coverage, activation. */
@Injectable()
export class PipPlanningService {
  private readonly readers: ScopeReaders;

  constructor(
    @InjectRepository(PipSource) private readonly sources: Repository<PipSource>,
    @InjectRepository(PipWeek) private readonly weeks: Repository<PipWeek>,
    @InjectRepository(EmployeeDomain) employees: Repository<EmployeeDomain>,
    @InjectRepository(ManagerAssignment) managers: Repository<ManagerAssignment>,
    @InjectRepository(User) users: Repository<User>,
    companies: CompanyResolver,
    private readonly dataSource: DataSource,
  ) {
    this.readers = { users, employees, managers, companies };
  }

  planWeek(userId: string, planId: string, body: PlanWeekRequestDto): Promise<PipWeek> {
    return this.change(userId, planId, async ({ manager, plan, actorId }) => {
      const weeks = manager.getRepository(PipWeek);
      const siblings = await weeks.find({ where: { planId } });
      if (body.followUpOfWeekId) requireFollowUp(plan, siblings, body);
      else await this.requireOpenSource(manager, plan, body.sourceId, null);
      requireNoOverlap(siblings, body, null);

      const now = new Date();
      const planned = weeks.create({
        ...weekFields(body),
        weekId: randomUUID(),
        planId,
        status: 'pending',
        followUpOfWeekId: body.followUpOfWeekId,
        followUpReason: body.followUpOfWeekId ? body.followUpReason : null,
        assessmentReasonMissed: null,
        createdAt: now,
        updatedAt: now,
      });
      await weeks.save(planned);
      if (planned.sourceId && !planned.followUpOfWeekId) await this.cover(manager, planned.sourceId, planned.weekId);
      await this.leaveAwaitingPlanning(manager, plan);
      await writeAudit(manager, {
        entityType: 'pip_plan',
        entityId: planId,
        action: planned.followUpOfWeekId ? 'follow_up_planned' : 'week_planned',
        actorId,
        beforeJson: null,
        afterJson: { weekId: planned.weekId, ...datesOf(planned) },
        reason: planned.followUpReason,
      });
      return planned;
    });
  }

  async updateWeek(userId: string, weekId: string, body: PlanWeekRequestDto): Promise<PipWeek> {
    const found = await this.weeks.findOne({ where: { weekId } });
    if (!found) throw new NotFoundException(WEEK_NOT_FOUND);
    return this.change(userId, found.planId, async ({ manager, plan, actorId }) => {
      if (!PLANNING_STATES.includes(plan.state)) throw new ConflictException('A week is edited before the plan starts.');
      if (body.followUpOfWeekId) throw new UnprocessableEntityException('Follow-up weeks are added to an active plan.');
      const weeks = manager.getRepository(PipWeek);
      const current = await weeks.findOne({ where: { weekId } });
      if (!current) throw new NotFoundException(WEEK_NOT_FOUND);
      await this.requireOpenSource(manager, plan, body.sourceId, weekId);
      requireNoOverlap(await weeks.find({ where: { planId: plan.planId } }), body, weekId);

      const updated = { ...current, ...weekFields(body), updatedAt: new Date() };
      await weeks.save(updated);
      if (current.sourceId !== updated.sourceId) {
        if (current.sourceId) await this.uncover(manager, current.sourceId, weekId);
        if (updated.sourceId) await this.cover(manager, updated.sourceId, weekId);
      }
      await writeAudit(manager, {
        entityType: 'pip_plan',
        entityId: plan.planId,
        action: 'week_updated',
        actorId,
        beforeJson: { weekId, ...datesOf(current) },
        afterJson: { weekId, ...datesOf(updated) },
      });
      return updated;
    }, WEEK_NOT_FOUND);
  }

  exclude(userId: string, sourceId: string, body: ExcludeIndicatorRequestDto): Promise<PipSource> {
    return this.changeSource(userId, sourceId, async ({ manager, plan, actorId }, source) => {
      if (source.exclusionReason) throw new ConflictException('This indicator is already excluded.');
      if (source.coveredByWeekId) {
        throw new UnprocessableEntityException('A week covers this indicator. Move the week to another indicator first.');
      }
      const excluded = { ...source, exclusionReason: body.exclusionReason };
      await manager.getRepository(PipSource).save(excluded);
      await this.leaveAwaitingPlanning(manager, plan);
      await writeAudit(manager, {
        entityType: 'pip_plan',
        entityId: plan.planId,
        action: 'source_excluded',
        actorId,
        beforeJson: { sourceId, exclusionReason: null },
        afterJson: { sourceId, exclusionReason: body.exclusionReason },
        reason: body.exclusionReason,
      });
      return excluded;
    });
  }

  restore(userId: string, sourceId: string): Promise<PipSource> {
    return this.changeSource(userId, sourceId, async ({ manager, plan, actorId }, source) => {
      if (!source.exclusionReason) throw new ConflictException('This indicator is not excluded.');
      const restored = { ...source, exclusionReason: null };
      await manager.getRepository(PipSource).save(restored);
      await writeAudit(manager, {
        entityType: 'pip_plan',
        entityId: plan.planId,
        action: 'source_restored',
        actorId,
        beforeJson: { exclusionReason: source.exclusionReason },
        afterJson: { sourceId, exclusionReason: null },
      });
      return restored;
    });
  }

  reviewReferral(userId: string, sourceId: string): Promise<PipSource> {
    return this.changeSource(userId, sourceId, async ({ manager, plan, actorId }, source) => {
      if (source.isReferralReviewed) throw new ConflictException('This referral is already reviewed.');
      if (!source.coveredByWeekId && !source.exclusionReason) {
        throw new UnprocessableEntityException('Plan a week for this indicator or exclude it before you review the referral.');
      }
      const sources = manager.getRepository(PipSource);
      const reviewed = { ...source, isReferralReviewed: true };
      await sources.save(reviewed);
      const waiting = await sources.find({ where: { planId: plan.planId, isReferralReviewed: false } });
      if (waiting.length === 0 && plan.isReferralReviewRequired) {
        await manager.getRepository(PipPlan).save({ ...plan, isReferralReviewRequired: false });
      }
      await writeAudit(manager, {
        entityType: 'pip_plan',
        entityId: plan.planId,
        action: 'referral_reviewed',
        actorId,
        beforeJson: { sourceId, isReferralReviewed: false },
        afterJson: { sourceId, isReferralReviewed: true },
      });
      return reviewed;
    });
  }

  activate(userId: string, planId: string): Promise<PipPlan> {
    return this.change(userId, planId, async ({ manager, plan, actorId }) => {
      if (plan.state !== 'draft') throw new ConflictException('Only a draft plan can start.');
      const blockers = await this.activationBlockers(manager, plan);
      if (blockers.length > 0) throw new UnprocessableEntityException({ message: 'The plan cannot start yet.', details: blockers });

      const started = { ...plan, state: 'active' as const };
      await manager.getRepository(PipPlan).save(started);
      const notifications = manager.getRepository(Notification);
      await notifications.save(
        notifications.create({
          notificationId: randomUUID(),
          recipientId: plan.employeeId,
          sourceType: 'pip',
          sourceId: planId,
          // No plan text here: the notice links to the plan, which checks who reads it.
          message: 'An improvement plan was started for you. Open PIP to read it.',
          readAt: null,
          createdAt: new Date(),
        }),
      );
      await writeAudit(manager, {
        entityType: 'pip_plan',
        entityId: planId,
        action: 'activated',
        actorId,
        beforeJson: { state: plan.state },
        afterJson: { state: started.state },
      });
      return started;
    });
  }

  /** Pip-006 to Pip-008: at least one week, every source covered or excluded, no referral to review. */
  private async activationBlockers(manager: EntityManager, plan: PipPlan) {
    const weeks = await manager.getRepository(PipWeek).find({ where: { planId: plan.planId } });
    const sources = await manager.getRepository(PipSource).find({ where: { planId: plan.planId } });
    return [
      ...(weeks.length === 0 ? [{ field: 'weeks', code: 'NO_WEEK', message: 'Plan at least one week.' }] : []),
      ...coverageBlockers(plan, sources),
    ];
  }

  /** A staff change of the plan, with the plan row locked (see `changePlan`). */
  private change<T>(userId: string, planId: string, run: (change: PlanChange) => Promise<T>, notFound?: string): Promise<T> {
    return changePlan({ dataSource: this.dataSource, readers: this.readers }, { userId, planId, role: 'staff', notFound }, run);
  }

  /** A change of one source, on a plan that is not closed. The source is read again under the plan lock. */
  private async changeSource<T>(
    userId: string,
    sourceId: string,
    run: (change: PlanChange, source: PipSource) => Promise<T>,
  ): Promise<T> {
    const found = await this.sources.findOne({ where: { sourceId } });
    if (!found) throw new NotFoundException(SOURCE_NOT_FOUND);
    return this.change(userId, found.planId, async (change) => {
      if (!COVERAGE_STATES.includes(change.plan.state)) throw new ConflictException(CLOSED);
      const source = await change.manager.getRepository(PipSource).findOne({ where: { sourceId } });
      if (!source) throw new NotFoundException(SOURCE_NOT_FOUND);
      return run(change, source);
    }, SOURCE_NOT_FOUND);
  }

  /**
   * A new or edited week names a source of the plan that is free. Before the plan starts a week
   * may name no source. In an active plan a new week only covers a source that joined it later
   * or was restored (Pip-008).
   */
  private async requireOpenSource(manager: EntityManager, plan: PipPlan, sourceId: string | null, weekId: string | null) {
    if (!COVERAGE_STATES.includes(plan.state)) throw new ConflictException(CLOSED);
    if (plan.state === 'active' && !sourceId) {
      throw new ConflictException('In an active plan, a new week covers a failed indicator. Add a follow-up week to continue a week.');
    }
    if (!sourceId) return;
    const source = await manager.getRepository(PipSource).findOne({ where: { sourceId, planId: plan.planId } });
    if (!source) throw new UnprocessableEntityException('Choose a failed indicator of this plan.');
    if (source.exclusionReason) throw new UnprocessableEntityException('Restore the excluded indicator before you plan a week for it.');
    if (source.coveredByWeekId && source.coveredByWeekId !== weekId) {
      throw new UnprocessableEntityException('Another week already covers this indicator.');
    }
  }

  private async cover(manager: EntityManager, sourceId: string, weekId: string): Promise<void> {
    const sources = manager.getRepository(PipSource);
    const source = await sources.findOne({ where: { sourceId } });
    if (source) await sources.save({ ...source, coveredByWeekId: weekId });
  }

  private async uncover(manager: EntityManager, sourceId: string, weekId: string): Promise<void> {
    const sources = manager.getRepository(PipSource);
    const source = await sources.findOne({ where: { sourceId } });
    if (source?.coveredByWeekId === weekId) await sources.save({ ...source, coveredByWeekId: null });
  }

  /** The first week or exclusion of an automatic plan moves it from awaiting planning to draft (Q4). */
  private async leaveAwaitingPlanning(manager: EntityManager, plan: PipPlan): Promise<void> {
    if (plan.state === 'awaiting_planning') await manager.getRepository(PipPlan).save({ ...plan, state: 'draft' });
  }
}
