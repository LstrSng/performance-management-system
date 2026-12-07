import { randomUUID } from 'node:crypto';
import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { PipStatus, PlanWeekProgressRequestDto } from '@pms/shared-types';
import { DataSource, type Repository } from 'typeorm';
import { writeAudit } from '../../../common/audit/write-audit.js';
import type { ScopeReaders } from '../../202-files/services/file-scope.js';
import { User } from '../../auth/entities/user.entity.js';
import { EmployeeDomain } from '../../employees/entities/employee-domain.entity.js';
import { CompanyResolver } from '../../kpi-goals/services/company-resolver.service.js';
import { ManagerAssignment } from '../../review-cycles/entities/manager-assignment.entity.js';
import { dayOf } from '../../review-cycles/services/cycle-facts.js';
import { PipPlan } from '../entities/pip-plan.entity.js';
import { PipWeekAssessment } from '../entities/pip-week-assessment.entity.js';
import { PipWeekUpdate } from '../entities/pip-week-update.entity.js';
import { PipWeek } from '../entities/pip-week.entity.js';
import { changePlan, type PlanChange } from './pip-plan-change.js';

/** The employee sees and acknowledges a plan once it leaves draft, until it closes. */
const ACKNOWLEDGEABLE: readonly PipStatus[] = ['awaiting_planning', 'active'];
const WEEK_NOT_FOUND = 'Plan week not found.';

/** What the employee of a plan does (Pip-001, Pip-009): acknowledge, and report weekly progress. */
@Injectable()
export class PipProgressService {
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

  acknowledge(userId: string, planId: string): Promise<PipPlan> {
    return this.asEmployee(userId, planId, async ({ manager, plan, actorId }) => {
      if (!ACKNOWLEDGEABLE.includes(plan.state)) throw new ConflictException('This plan is closed.');
      if (plan.acknowledgedAt) throw new ConflictException('You already acknowledged this plan.');
      const acknowledged = { ...plan, acknowledgedAt: new Date() };
      await manager.getRepository(PipPlan).save(acknowledged);
      await writeAudit(manager, {
        entityType: 'pip_plan',
        entityId: planId,
        action: 'acknowledged',
        actorId,
        beforeJson: { acknowledgedAt: null },
        afterJson: { acknowledgedAt: acknowledged.acknowledgedAt.toISOString() },
      });
      return acknowledged;
    });
  }

  /**
   * Pip-009: a draft from the first day of the week; the final submit on or after its last day,
   * late too while the plan is active. A submitted update is read-only until staff return it.
   */
  async saveProgress(userId: string, weekId: string, body: PlanWeekProgressRequestDto): Promise<PipWeekUpdate> {
    const found = await this.weeks.findOne({ where: { weekId } });
    if (!found) throw new NotFoundException(WEEK_NOT_FOUND);
    return this.asEmployee(userId, found.planId, async ({ manager, plan, actorId }) => {
      if (plan.state !== 'active') throw new ConflictException('Progress is reported on an active plan.');
      const today = dayOf(new Date());
      if (today < found.startDate) throw new UnprocessableEntityException('This week has not started yet.');
      if (body.isFinal && today < found.endDate) {
        throw new UnprocessableEntityException('Submit the final progress on or after the last day of the week.');
      }
      if (await manager.getRepository(PipWeekAssessment).findOne({ where: { weekId } })) {
        throw new ConflictException('This week is assessed.');
      }
      const updates = manager.getRepository(PipWeekUpdate);
      const existing = await updates.findOne({ where: { weekId } });
      if (existing?.status === 'submitted') {
        throw new ConflictException('This update is submitted. Ask HR or your manager to return it for a correction.');
      }
      const now = new Date();
      const saved: PipWeekUpdate = {
        ...(existing ?? { updateId: randomUUID(), weekId, employeeId: actorId, returnedReason: null, submittedAt: null }),
        progressActual: body.progressActual,
        remarks: body.remarks,
        status: body.isFinal ? 'submitted' : (existing?.status ?? 'draft'),
        submittedAt: body.isFinal ? now : (existing?.submittedAt ?? null),
        updatedAt: now,
      };
      await updates.save(saved);
      if (body.isFinal) {
        await writeAudit(manager, {
          entityType: 'pip_plan',
          entityId: plan.planId,
          action: 'progress_submitted',
          actorId,
          beforeJson: existing ? { status: existing.status } : null,
          afterJson: { weekId, progressActual: body.progressActual },
        });
      }
      return saved;
    }, WEEK_NOT_FOUND);
  }

  private asEmployee<T>(userId: string, planId: string, run: (change: PlanChange) => Promise<T>, notFound?: string): Promise<T> {
    return changePlan({ dataSource: this.dataSource, readers: this.readers }, { userId, planId, role: 'subject', notFound }, run);
  }
}
