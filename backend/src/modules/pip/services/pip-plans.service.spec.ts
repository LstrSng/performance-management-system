import { ForbiddenException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuditEvent } from '../../../common/entities/audit-event.entity.js';
import { User } from '../../auth/entities/user.entity.js';
import { EmployeeDomain } from '../../employees/entities/employee-domain.entity.js';
import { CompanyResolver } from '../../kpi-goals/services/company-resolver.service.js';
import { CycleParticipant } from '../../review-cycles/entities/cycle-participant.entity.js';
import { Cycle } from '../../review-cycles/entities/cycle.entity.js';
import { EvaluationSnapshot } from '../../review-cycles/entities/evaluation-snapshot.entity.js';
import { ManagerAssignment } from '../../review-cycles/entities/manager-assignment.entity.js';
import { table } from '../../review-cycles/testing/memory-table-spec.js';
import { PipPlan } from '../entities/pip-plan.entity.js';
import { PipSource } from '../entities/pip-source.entity.js';
import { PipWeekAssessment } from '../entities/pip-week-assessment.entity.js';
import { PipWeekUpdate } from '../entities/pip-week-update.entity.js';
import { PipWeek } from '../entities/pip-week.entity.js';
import { PipPlansService } from './pip-plans.service.js';

const guid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [HR, MANAGER, EMPLOYEE, OTHER, OUTSIDER, GONE] = [guid(25), guid(26), guid(27), guid(28), guid(29), guid(30)];
const [P_TEAM, P_DRAFT, P_OTHER, P_HR_OWN, P_HR_DRAFT, P_FOREIGN] = [guid(251), guid(252), guid(253), guid(254), guid(255), guid(256)];
const [SOURCE, WEEK, UPDATE, ASSESSMENT] = [guid(261), guid(271), guid(281), guid(291)];
const [CYCLE, OTHER_CYCLE] = [guid(141), guid(142)];
const [PART_EMPLOYEE, PART_OTHER, PART_FOREIGN] = [guid(151), guid(152), guid(153)];
const [SNAP_RELEASED, SNAP_UNRELEASED, SNAP_OF_OTHER, SNAP_FOREIGN] = [guid(171), guid(172), guid(173), guid(174)];

const accounts: Record<string, { company: string; actorId: string | null; role: string }> = {
  hr: { company: 'Acme', actorId: HR, role: '1' },
  manager: { company: 'Acme', actorId: MANAGER, role: '2' },
  employee: { company: 'Acme', actorId: EMPLOYEE, role: '3' },
  'hr-without-employee': { company: 'Acme', actorId: null, role: '1' },
};

const plan = (planId: string, employeeId: string, extra: object = {}) => ({
  planId,
  employeeId,
  company: 'Acme',
  origin: 'manual',
  state: 'active',
  title: `Plan ${planId.slice(-3)}`,
  enrollmentReason: 'Below target.',
  isReferralReviewRequired: false,
  completionNote: null,
  cancelReason: null,
  linkedEvaluationSnapshotId: null,
  createdBy: HR,
  createdAt: new Date(`2026-11-0${planId.slice(-1)}T00:00:00Z`),
  acknowledgedAt: null,
  closedAt: null,
  ...extra,
});

const body = {
  employeeId: EMPLOYEE,
  title: 'Release quality plan',
  enrollmentReason: 'Defects reached production twice.',
  linkedEvaluationSnapshotId: null,
};

describe('PipPlansService', () => {
  let service: PipPlansService;
  let tables: Map<unknown, ReturnType<typeof table>>;
  const rows = (entity: unknown) => (tables.get(entity) as ReturnType<typeof table>).rows;
  const dataSource = { transaction: vi.fn() };
  const ids = (found: object[]) => found.map((row) => (row as { planId: string }).planId);

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-05T02:00:00Z'));
    tables = new Map<unknown, ReturnType<typeof table>>([
      [
        PipPlan,
        table('planId', [
          plan(P_TEAM, EMPLOYEE),
          plan(P_DRAFT, EMPLOYEE, { state: 'draft' }),
          plan(P_OTHER, OTHER),
          plan(P_HR_OWN, HR, { createdBy: MANAGER }),
          plan(P_HR_DRAFT, HR, { state: 'draft', createdBy: MANAGER }),
          plan(P_FOREIGN, OUTSIDER, { company: 'Other' }),
        ]),
      ],
      [
        PipSource,
        table('sourceId', [
          { sourceId: SOURCE, planId: P_TEAM, cycleId: CYCLE, indicatorId: guid(62), frozenActual: 3, frozenTarget: 2, exclusionReason: null },
        ]),
      ],
      [
        PipWeek,
        table('weekId', [
          { weekId: guid(272), planId: P_TEAM, sourceId: SOURCE, startDate: '2026-11-11', endDate: '2026-11-17', status: 'pending' },
          { weekId: WEEK, planId: P_TEAM, sourceId: SOURCE, startDate: '2026-11-04', endDate: '2026-11-10', status: 'completed' },
          { weekId: guid(273), planId: P_TEAM, sourceId: null, startDate: '2026-12-08', endDate: '2026-12-14', status: 'active' },
        ]),
      ],
      [PipWeekUpdate, table('updateId', [{ updateId: UPDATE, weekId: WEEK, employeeId: EMPLOYEE, status: 'submitted', progressActual: 1 }])],
      [
        PipWeekAssessment,
        table('assessmentId', [{ assessmentId: ASSESSMENT, weekId: WEEK, updateId: UPDATE, assessorId: MANAGER, outcome: 'met', verifiedActual: 1 }]),
      ],
      [AuditEvent, table('eventId', [{ eventId: guid(901), entityType: 'pip_plan', entityId: P_TEAM, action: 'created', occurredAt: new Date('2026-11-01T00:00:00Z') }])],
      [
        EmployeeDomain,
        table('guid', [
          { guid: HR, company: 'Acme', status: 'active' },
          { guid: MANAGER, company: 'Acme', status: 'active' },
          { guid: EMPLOYEE, company: 'Acme', status: 'active' },
          { guid: OTHER, company: 'Acme', status: 'active' },
          { guid: OUTSIDER, company: 'Other', status: 'active' },
          { guid: GONE, company: 'Acme', status: 'inactive' },
        ]),
      ],
      [
        ManagerAssignment,
        table('assignmentId', [
          { assignmentId: guid(911), employeeId: EMPLOYEE, managerId: MANAGER, company: 'Acme', effectiveDate: '2026-01-01', status: 'applied' },
          { assignmentId: guid(912), employeeId: GONE, managerId: MANAGER, company: 'Acme', effectiveDate: '2026-01-01', status: 'applied' },
        ]),
      ],
      [
        Cycle,
        table('cycleId', [
          { cycleId: CYCLE, company: 'Acme' },
          { cycleId: OTHER_CYCLE, company: 'Other' },
        ]),
      ],
      [
        CycleParticipant,
        table('participantId', [
          { participantId: PART_EMPLOYEE, cycleId: CYCLE, employeeId: EMPLOYEE },
          { participantId: PART_OTHER, cycleId: CYCLE, employeeId: OTHER },
          { participantId: PART_FOREIGN, cycleId: OTHER_CYCLE, employeeId: EMPLOYEE },
        ]),
      ],
      [
        EvaluationSnapshot,
        table('snapshotId', [
          { snapshotId: SNAP_RELEASED, cycleId: CYCLE, participantId: PART_EMPLOYEE, releasedAt: new Date('2026-11-20T00:00:00Z') },
          { snapshotId: SNAP_UNRELEASED, cycleId: CYCLE, participantId: PART_EMPLOYEE, releasedAt: null },
          { snapshotId: SNAP_OF_OTHER, cycleId: CYCLE, participantId: PART_OTHER, releasedAt: new Date('2026-11-20T00:00:00Z') },
          { snapshotId: SNAP_FOREIGN, cycleId: OTHER_CYCLE, participantId: PART_FOREIGN, releasedAt: new Date('2026-11-20T00:00:00Z') },
        ]),
      ],
    ]);
    const auditTable = tables.get(AuditEvent) as ReturnType<typeof table>;
    dataSource.transaction.mockReset().mockImplementation(async (run: (manager: unknown) => unknown) =>
      run({
        getRepository: (entity: unknown) => tables.get(entity),
        create: (_entity: unknown, data: object) => ({ ...data }),
        save: (row: Record<string, unknown>) => auditTable.save(row),
      }),
    );
    const moduleRef = await Test.createTestingModule({
      providers: [
        PipPlansService,
        ...[...tables].map(([entity, value]) => ({ provide: getRepositoryToken(entity as never), useValue: value })),
        {
          provide: getRepositoryToken(User),
          useValue: { findOne: vi.fn(async (query: { where: { id: string } }) => ({ userRoleId: accounts[query.where.id]?.role })) },
        },
        { provide: CompanyResolver, useValue: { resolveAccount: vi.fn(async (id: string) => accounts[id]) } },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();
    service = moduleRef.get(PipPlansService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('list', () => {
    it('gives HR every plan of the company, newest first, and their own plan only once it leaves draft', async () => {
      expect(ids(await service.list('hr', {}))).toEqual([P_HR_OWN, P_OTHER, P_DRAFT, P_TEAM]);
      expect(ids(await service.list('hr', { employeeId: OTHER }))).toEqual([P_OTHER]);
    });

    it('gives a manager the plans of their current team, drafts included', async () => {
      expect(ids(await service.list('manager', {}))).toEqual([P_DRAFT, P_TEAM]);
      expect(await service.list('manager', { employeeId: OTHER })).toEqual([]);
    });

    it('gives an employee their own plans out of draft, without the company or the author', async () => {
      const own = await service.list('employee', {});
      expect(ids(own)).toEqual([P_TEAM]);
      expect(own[0]).not.toHaveProperty('company');
      expect(own[0]).not.toHaveProperty('createdBy');
    });

    it('shows HR their own plan as its employee sees it', async () => {
      const own = (await service.list('hr', { employeeId: HR }))[0];
      expect(own).toMatchObject({ planId: P_HR_OWN });
      expect(own).not.toHaveProperty('createdBy');
    });
  });

  describe('get', () => {
    it('gives staff the plan with its sources, and each week in date order with its update and assessment', async () => {
      const detail = await service.get('manager', P_TEAM);
      expect(detail).toMatchObject({ planId: P_TEAM, createdBy: HR, sources: [{ sourceId: SOURCE }] });
      expect(detail.weeks.map((week) => week.weekId)).toEqual([WEEK, guid(272), guid(273)]);
      expect(detail.weeks[0]).toMatchObject({ update: { updateId: UPDATE }, assessment: { assessmentId: ASSESSMENT, assessorId: MANAGER } });
      expect(detail.weeks[1]).toMatchObject({ update: null, assessment: null });
    });

    it('reads the status of an unassessed week from the company date; an assessed week keeps its result (Q12)', async () => {
      const detail = await service.get('hr', P_TEAM);
      // Today is 2026-12-05: 11-11 has started, 12-08 has not. No worker moves these rows.
      expect(detail.weeks.map((week) => week.status)).toEqual(['completed', 'active', 'pending']);
    });

    it('hides the author, the company, and the assessor from the employee', async () => {
      const detail = await service.get('employee', P_TEAM);
      expect(detail).not.toHaveProperty('createdBy');
      expect(detail).not.toHaveProperty('company');
      expect(detail.weeks[0]?.assessment).toMatchObject({ outcome: 'met' });
      expect(detail.weeks[0]?.assessment).not.toHaveProperty('assessorId');
    });

    it('answers 404 for a plan that the caller may not see', async () => {
      await expect(service.get('employee', P_DRAFT)).rejects.toThrow(NotFoundException);
      await expect(service.get('manager', P_OTHER)).rejects.toThrow(NotFoundException);
      await expect(service.get('hr', P_FOREIGN)).rejects.toThrow(NotFoundException);
      await expect(service.get('hr', P_HR_DRAFT)).rejects.toThrow(NotFoundException);
    });
  });

  describe('history', () => {
    it('gives staff the audit rows of the plan', async () => {
      expect((await service.history('hr', P_TEAM)).map((event) => event.eventId)).toEqual([guid(901)]);
      expect(await service.history('manager', P_TEAM)).toHaveLength(1);
    });

    it('refuses the employee of the plan, and answers 404 outside the scope', async () => {
      await expect(service.history('employee', P_TEAM)).rejects.toThrow(ForbiddenException);
      await expect(service.history('hr', P_HR_OWN)).rejects.toThrow(ForbiddenException);
      await expect(service.history('manager', P_OTHER)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('enrolls a draft manual plan with the caller as author, and writes an audit row', async () => {
      const created = await service.create('hr', body);

      expect(created).toMatchObject({
        ...body,
        company: 'Acme',
        origin: 'manual',
        state: 'draft',
        createdBy: HR,
        isReferralReviewRequired: false,
        acknowledgedAt: null,
        closedAt: null,
      });
      expect(rows(PipPlan).find((row) => row.planId === created.planId)).toMatchObject({ state: 'draft' });
      expect(rows(AuditEvent).at(-1)).toMatchObject({
        entityType: 'pip_plan',
        entityId: created.planId,
        action: 'created',
        actorId: HR,
        beforeJson: null,
        afterJson: { employeeId: EMPLOYEE, origin: 'manual', state: 'draft' },
      });
    });

    it('lets a manager enroll a member of their current team only', async () => {
      expect((await service.create('manager', body)).createdBy).toBe(MANAGER);
      await expect(service.create('manager', { ...body, employeeId: OTHER })).rejects.toThrow(UnprocessableEntityException);
    });

    it('refuses an employee, a plan about yourself, and an HR account with no employee record', async () => {
      await expect(service.create('employee', { ...body, employeeId: OTHER })).rejects.toThrow(ForbiddenException);
      await expect(service.create('hr', { ...body, employeeId: HR })).rejects.toThrow(ForbiddenException);
      await expect(service.create('hr-without-employee', body)).rejects.toThrow(ForbiddenException);
      expect(rows(PipPlan)).toHaveLength(6);
    });

    it('refuses an employee who left or belongs to another company', async () => {
      await expect(service.create('hr', { ...body, employeeId: GONE })).rejects.toThrow(UnprocessableEntityException);
      await expect(service.create('manager', { ...body, employeeId: GONE })).rejects.toThrow(UnprocessableEntityException);
      await expect(service.create('hr', { ...body, employeeId: OUTSIDER })).rejects.toThrow(UnprocessableEntityException);
    });

    it('links a released result of the same employee only (Pip-003)', async () => {
      const linked = await service.create('hr', { ...body, linkedEvaluationSnapshotId: SNAP_RELEASED });
      expect(linked.linkedEvaluationSnapshotId).toBe(SNAP_RELEASED);
      for (const snapshotId of [SNAP_UNRELEASED, SNAP_OF_OTHER, SNAP_FOREIGN, guid(179)]) {
        await expect(service.create('hr', { ...body, linkedEvaluationSnapshotId: snapshotId })).rejects.toThrow(
          UnprocessableEntityException,
        );
      }
      expect(rows(AuditEvent)).toHaveLength(2);
    });
  });
});
