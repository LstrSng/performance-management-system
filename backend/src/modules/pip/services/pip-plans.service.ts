import { randomUUID } from 'node:crypto';
import { ForbiddenException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { CreateManualPlanRequestDto } from '@pms/shared-types';
import { DataSource, In, type EntityManager, type Repository } from 'typeorm';
import { writeAudit } from '../../../common/audit/write-audit.js';
import { AuditEvent } from '../../../common/entities/audit-event.entity.js';
import { User } from '../../auth/entities/user.entity.js';
import { EmployeeDomain } from '../../employees/entities/employee-domain.entity.js';
import { EmployeeStatus } from '../../employees/types/employee-status.enum.js';
import { CompanyResolver } from '../../kpi-goals/services/company-resolver.service.js';
import { CycleParticipant } from '../../review-cycles/entities/cycle-participant.entity.js';
import { Cycle } from '../../review-cycles/entities/cycle.entity.js';
import { EvaluationSnapshot } from '../../review-cycles/entities/evaluation-snapshot.entity.js';
import { ManagerAssignment } from '../../review-cycles/entities/manager-assignment.entity.js';
import { PipPlan } from '../entities/pip-plan.entity.js';
import { PipSource } from '../entities/pip-source.entity.js';
import { PipWeekAssessment } from '../entities/pip-week-assessment.entity.js';
import { PipWeekUpdate } from '../entities/pip-week-update.entity.js';
import { PipWeek } from '../entities/pip-week.entity.js';
import { scopeOf, type ScopeReaders } from '../../202-files/services/file-scope.js';
import { accessOf, PLAN_NOT_FOUND, type PlanAccess as Access } from './pip-access.js';
import { dayOf } from '../../review-cycles/services/cycle-facts.js';

const OWN_PLAN = 'You cannot enroll yourself in a plan. Ask HR or another manager.';

/** A plan as its employee reads it: no company and no author. */
export type PlanForSubject = Omit<PipPlan, 'company' | 'createdBy'>;
/** An assessment as the employee reads it: no assessor. */
export type AssessmentForSubject = Omit<PipWeekAssessment, 'assessorId'>;

export interface PlanWeekDetail extends PipWeek {
  update: PipWeekUpdate | null;
  assessment: PipWeekAssessment | AssessmentForSubject | null;
}

export type PlanDetail = (PipPlan | PlanForSubject) & { sources: PipSource[]; weeks: PlanWeekDetail[] };

function forSubject(plan: PipPlan): PlanForSubject {
  const { company: _company, createdBy: _createdBy, ...shown } = plan;
  return shown;
}

/**
 * Q12: no worker moves `pending` and `active`, so they are read from the company date. Only
 * an assessment writes the column (`completed`, `not_met`), and that result stays.
 */
function statusOn(today: string, week: PipWeek): PipWeek['status'] {
  if (week.status === 'completed' || week.status === 'not_met') return week.status;
  return today < week.startDate ? 'pending' : 'active';
}

function assessmentFor(access: Access, assessment: PipWeekAssessment | undefined) {
  if (!assessment) return null;
  if (access === 'staff') return assessment;
  const { assessorId: _assessorId, ...shown } = assessment;
  return shown;
}

/** Performance improvement plans (PRD section 12): reads and manual enrollment. */
@Injectable()
export class PipPlansService {
  private readonly readers: ScopeReaders;

  constructor(
    @InjectRepository(PipPlan) private readonly plans: Repository<PipPlan>,
    @InjectRepository(PipSource) private readonly sources: Repository<PipSource>,
    @InjectRepository(PipWeek) private readonly weeks: Repository<PipWeek>,
    @InjectRepository(PipWeekUpdate) private readonly updates: Repository<PipWeekUpdate>,
    @InjectRepository(PipWeekAssessment) private readonly assessments: Repository<PipWeekAssessment>,
    @InjectRepository(AuditEvent) private readonly events: Repository<AuditEvent>,
    @InjectRepository(EmployeeDomain) employees: Repository<EmployeeDomain>,
    @InjectRepository(ManagerAssignment) managers: Repository<ManagerAssignment>,
    @InjectRepository(User) users: Repository<User>,
    companies: CompanyResolver,
    private readonly dataSource: DataSource,
  ) {
    this.readers = { users, employees, managers, companies };
  }

  async list(userId: string, filter: { employeeId?: string }): Promise<(PipPlan | PlanForSubject)[]> {
    const scope = await scopeOf(this.readers, userId);
    const where = { company: scope.company, ...(filter.employeeId ? { employeeId: filter.employeeId } : {}) };
    const rows = await this.plans.find({ where, order: { createdAt: 'DESC' } });
    return rows.flatMap((plan) => {
      const access = accessOf(scope, plan);
      if (access === null) return [];
      return [access === 'staff' ? plan : forSubject(plan)];
    });
  }

  async get(userId: string, planId: string): Promise<PlanDetail> {
    const { plan, access } = await this.readable(userId, planId);
    const sources = await this.sources.find({ where: { planId } });
    const weeks = await this.weeks.find({ where: { planId }, order: { startDate: 'ASC' } });
    const weekIds = weeks.map((week) => week.weekId);
    const updates = weekIds.length ? await this.updates.find({ where: { weekId: In(weekIds) } }) : [];
    const assessments = weekIds.length ? await this.assessments.find({ where: { weekId: In(weekIds) } }) : [];
    const today = dayOf(new Date());
    return {
      ...(access === 'staff' ? plan : forSubject(plan)),
      sources,
      weeks: weeks.map((week) => ({
        ...week,
        status: statusOn(today, week),
        update: updates.find((row) => row.weekId === week.weekId) ?? null,
        assessment: assessmentFor(access, assessments.find((row) => row.weekId === week.weekId)),
      })),
    };
  }

  async history(userId: string, planId: string): Promise<AuditEvent[]> {
    const { access } = await this.readable(userId, planId);
    if (access !== 'staff') throw new ForbiddenException('Only HR and the manager of the employee read the history of a plan.');
    return this.events.find({ where: { entityType: 'pip_plan', entityId: planId }, order: { occurredAt: 'ASC' } });
  }

  async create(userId: string, body: CreateManualPlanRequestDto): Promise<PipPlan> {
    const scope = await scopeOf(this.readers, userId);
    const actorId = scope.actorId;
    if (actorId === null || (!scope.isAdmin && scope.team.size === 0)) {
      throw new ForbiddenException('Only HR and managers with an employee record enroll a plan.');
    }
    if (body.employeeId === actorId) throw new ForbiddenException(OWN_PLAN);
    if (!scope.isAdmin && !scope.team.has(body.employeeId)) {
      throw new UnprocessableEntityException('Choose an active employee of your team.');
    }
    return this.dataSource.transaction(async (manager) => {
      await this.requireActiveEmployee(manager, scope.company, body.employeeId);
      if (body.linkedEvaluationSnapshotId) {
        await this.requireReleasedResult(manager, scope.company, body.employeeId, body.linkedEvaluationSnapshotId);
      }
      const plans = manager.getRepository(PipPlan);
      const plan = plans.create({
        ...body,
        planId: randomUUID(),
        company: scope.company,
        origin: 'manual',
        state: 'draft',
        isReferralReviewRequired: false,
        completionNote: null,
        cancelReason: null,
        createdBy: actorId,
        createdAt: new Date(),
        acknowledgedAt: null,
        closedAt: null,
      });
      await plans.save(plan);
      await writeAudit(manager, {
        entityType: 'pip_plan',
        entityId: plan.planId,
        action: 'created',
        actorId,
        beforeJson: null,
        afterJson: { employeeId: plan.employeeId, origin: plan.origin, state: plan.state },
      });
      return plan;
    });
  }

  /** The plan of the caller's company that the caller may read, or 404. */
  private async readable(userId: string, planId: string): Promise<{ plan: PipPlan; access: Exclude<Access, null> }> {
    const scope = await scopeOf(this.readers, userId);
    const plan = await this.plans.findOne({ where: { planId, company: scope.company } });
    const access = plan ? accessOf(scope, plan) : null;
    if (!plan || access === null) throw new NotFoundException(PLAN_NOT_FOUND);
    return { plan, access };
  }

  private async requireActiveEmployee(manager: EntityManager, company: string, employeeId: string): Promise<void> {
    const person = await manager.getRepository(EmployeeDomain).findOne({ where: { guid: employeeId, company } });
    if (!person || person.status !== EmployeeStatus.ACTIVE) {
      throw new UnprocessableEntityException('Choose an active employee of your company.');
    }
  }

  /** Pip-003: a manual plan may link a released result of the same employee, in the same company. */
  private async requireReleasedResult(manager: EntityManager, company: string, employeeId: string, snapshotId: string): Promise<void> {
    const refused = new UnprocessableEntityException('Choose a released result of this employee.');
    const snapshot = await manager.getRepository(EvaluationSnapshot).findOne({ where: { snapshotId } });
    if (!snapshot?.releasedAt) throw refused;
    const participant = await manager
      .getRepository(CycleParticipant)
      .findOne({ where: { participantId: snapshot.participantId, cycleId: snapshot.cycleId } });
    const cycle = await manager.getRepository(Cycle).findOne({ where: { cycleId: snapshot.cycleId, company } });
    if (participant?.employeeId !== employeeId || !cycle) throw refused;
  }
}
