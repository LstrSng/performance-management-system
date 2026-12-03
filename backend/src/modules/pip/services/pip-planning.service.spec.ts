import { ConflictException, ForbiddenException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import type { PlanWeekRequestDto } from '@pms/shared-types';
import { DataSource } from 'typeorm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuditEvent } from '../../../common/entities/audit-event.entity.js';
import { Notification } from '../../202-files/entities/notification.entity.js';
import { User } from '../../auth/entities/user.entity.js';
import { EmployeeDomain } from '../../employees/entities/employee-domain.entity.js';
import { CompanyResolver } from '../../kpi-goals/services/company-resolver.service.js';
import { ManagerAssignment } from '../../review-cycles/entities/manager-assignment.entity.js';
import { table } from '../../review-cycles/testing/memory-table-spec.js';
import { PipPlan } from '../entities/pip-plan.entity.js';
import { PipSource } from '../entities/pip-source.entity.js';
import { PipWeek } from '../entities/pip-week.entity.js';
import { PipPlanningService } from './pip-planning.service.js';

const guid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [HR, MANAGER, EMPLOYEE, OTHER] = [guid(25), guid(26), guid(27), guid(28)];
const [P_DRAFT, P_AWAIT, P_ACTIVE, P_OTHER, P_HR_OWN, P_CLOSED, P_EMPTY, P_REFERRAL] = [
  guid(301),
  guid(302),
  guid(303),
  guid(304),
  guid(305),
  guid(306),
  guid(307),
  guid(308),
];
const [S_OPEN, S_COVERED, S_EXCLUDED, S_AWAIT, S_ACT, S_ACT_NEW, S_CLOSED, S_R1, S_R2] = [
  guid(311),
  guid(312),
  guid(313),
  guid(314),
  guid(315),
  guid(316),
  guid(317),
  guid(318),
  guid(319),
];
const [W1, W2, WA1, WR1] = [guid(321), guid(322), guid(323), guid(324)];

const accounts: Record<string, { company: string; actorId: string | null; role: string }> = {
  hr: { company: 'Acme', actorId: HR, role: '1' },
  manager: { company: 'Acme', actorId: MANAGER, role: '2' },
  employee: { company: 'Acme', actorId: EMPLOYEE, role: '3' },
};

const plan = (planId: string, employeeId: string, state: string, extra: object = {}) => ({
  planId,
  employeeId,
  company: 'Acme',
  origin: 'automatic',
  state,
  title: null,
  isReferralReviewRequired: false,
  createdBy: HR,
  ...extra,
});
const source = (sourceId: string, planId: string, extra: object = {}) => ({
  sourceId,
  planId,
  cycleId: guid(141),
  indicatorId: guid(60 + Number(sourceId.slice(-1))),
  coveredByWeekId: null,
  exclusionReason: null,
  isReferralReviewed: true,
  ...extra,
});
const week = (weekId: string, planId: string, startDate: string, endDate: string, extra: object = {}) => ({
  weekId,
  planId,
  sourceId: null,
  startDate,
  endDate,
  status: 'pending',
  followUpOfWeekId: null,
  ...extra,
});
const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const weekBody = (startDate: string, extra: Partial<PlanWeekRequestDto> = {}): PlanWeekRequestDto => ({
  focus: 'Defect leakage',
  goalDescription: 'Add a smoke test gate.',
  actions: null,
  support: null,
  targetValue: 1,
  unit: 'defect',
  direction: 'lower_is_better',
  startDate,
  endDate: addDays(startDate, 6),
  sourceId: null,
  followUpOfWeekId: null,
  followUpReason: null,
  ...extra,
});

describe('PipPlanningService', () => {
  let service: PipPlanningService;
  let tables: Map<unknown, ReturnType<typeof table>>;
  const rows = (entity: unknown) => (tables.get(entity) as ReturnType<typeof table>).rows;
  const row = (entity: unknown, key: string, id: string) => rows(entity).find((found) => found[key] === id);
  const dataSource = { transaction: vi.fn() };

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-05T02:00:00Z'));
    tables = new Map<unknown, ReturnType<typeof table>>([
      [
        PipPlan,
        table('planId', [
          plan(P_DRAFT, EMPLOYEE, 'draft'),
          plan(P_AWAIT, EMPLOYEE, 'awaiting_planning'),
          plan(P_ACTIVE, EMPLOYEE, 'active'),
          plan(P_OTHER, OTHER, 'draft'),
          plan(P_HR_OWN, HR, 'draft', { createdBy: MANAGER }),
          plan(P_CLOSED, EMPLOYEE, 'completed'),
          plan(P_EMPTY, EMPLOYEE, 'draft', { origin: 'manual' }),
          plan(P_REFERRAL, EMPLOYEE, 'draft', { isReferralReviewRequired: true }),
        ]),
      ],
      [
        PipSource,
        table('sourceId', [
          source(S_OPEN, P_DRAFT),
          source(S_COVERED, P_DRAFT, { coveredByWeekId: W1 }),
          source(S_EXCLUDED, P_DRAFT, { exclusionReason: 'Role changed.' }),
          source(S_AWAIT, P_AWAIT),
          source(S_ACT, P_ACTIVE, { coveredByWeekId: WA1 }),
          source(S_ACT_NEW, P_ACTIVE, { isReferralReviewed: false }),
          source(S_CLOSED, P_CLOSED),
          source(S_R1, P_REFERRAL, { coveredByWeekId: WR1, isReferralReviewed: false }),
          source(S_R2, P_REFERRAL, { isReferralReviewed: false }),
          source(guid(331), P_OTHER),
        ]),
      ],
      [
        PipWeek,
        table('weekId', [
          week(W1, P_DRAFT, '2026-12-07', '2026-12-13', { sourceId: S_COVERED }),
          week(W2, P_DRAFT, '2026-12-21', '2026-12-27'),
          week(WA1, P_ACTIVE, '2026-11-23', '2026-11-29', { sourceId: S_ACT, status: 'not_met' }),
          week(WR1, P_REFERRAL, '2026-12-07', '2026-12-13', { sourceId: S_R1 }),
          week(guid(332), P_OTHER, '2026-12-07', '2026-12-13'),
        ]),
      ],
      [Notification, table('notificationId', [])],
      [AuditEvent, table('eventId', [])],
      [
        EmployeeDomain,
        table('guid', [
          { guid: HR, company: 'Acme', status: 'active' },
          { guid: MANAGER, company: 'Acme', status: 'active' },
          { guid: EMPLOYEE, company: 'Acme', status: 'active' },
          { guid: OTHER, company: 'Acme', status: 'active' },
        ]),
      ],
      [
        ManagerAssignment,
        table('assignmentId', [
          { assignmentId: guid(911), employeeId: EMPLOYEE, managerId: MANAGER, company: 'Acme', effectiveDate: '2026-01-01', status: 'applied' },
        ]),
      ],
    ]);
    const auditTable = tables.get(AuditEvent) as ReturnType<typeof table>;
    dataSource.transaction.mockReset().mockImplementation(async (run: (manager: unknown) => unknown) =>
      run({
        getRepository: (entity: unknown) => tables.get(entity),
        create: (_entity: unknown, data: object) => ({ ...data }),
        save: (saved: Record<string, unknown>) => auditTable.save(saved),
      }),
    );
    const moduleRef = await Test.createTestingModule({
      providers: [
        PipPlanningService,
        ...[...tables].map(([entity, value]) => ({ provide: getRepositoryToken(entity as never), useValue: value })),
        {
          provide: getRepositoryToken(User),
          useValue: { findOne: vi.fn(async (query: { where: { id: string } }) => ({ userRoleId: accounts[query.where.id]?.role })) },
        },
        { provide: CompanyResolver, useValue: { resolveAccount: vi.fn(async (id: string) => accounts[id]) } },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();
    service = moduleRef.get(PipPlanningService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('planWeek', () => {
    it('plans a pending week for an open source, covers the source, and writes an audit row on the plan', async () => {
      const planned = await service.planWeek('hr', P_DRAFT, weekBody('2026-12-14', { sourceId: S_OPEN }));

      expect(planned).toMatchObject({ planId: P_DRAFT, sourceId: S_OPEN, status: 'pending', startDate: '2026-12-14', endDate: '2026-12-20' });
      expect(row(PipSource, 'sourceId', S_OPEN)).toMatchObject({ coveredByWeekId: planned.weekId });
      expect(rows(AuditEvent).at(-1)).toMatchObject({
        entityType: 'pip_plan',
        entityId: P_DRAFT,
        action: 'week_planned',
        actorId: HR,
        afterJson: { weekId: planned.weekId, sourceId: S_OPEN, startDate: '2026-12-14', endDate: '2026-12-20' },
      });
    });

    it('locks the plan row before it reads the sibling weeks', async () => {
      await service.planWeek('hr', P_DRAFT, weekBody('2026-12-14'));
      expect((tables.get(PipPlan) as ReturnType<typeof table>).findOne).toHaveBeenCalledWith(
        expect.objectContaining({ where: { planId: P_DRAFT, company: 'Acme' }, lock: { mode: 'pessimistic_write' } }),
      );
    });

    it('moves a plan awaiting planning to draft, and plans a week with no source on a manual plan', async () => {
      await service.planWeek('manager', P_AWAIT, weekBody('2026-12-07', { sourceId: S_AWAIT }));
      expect(row(PipPlan, 'planId', P_AWAIT)).toMatchObject({ state: 'draft' });
      expect((await service.planWeek('manager', P_EMPTY, weekBody('2026-12-07'))).sourceId).toBeNull();
    });

    it('refuses a week that overlaps a sibling week by one day or more', async () => {
      await expect(service.planWeek('hr', P_DRAFT, weekBody('2026-12-13'))).rejects.toThrow(UnprocessableEntityException);
      await expect(service.planWeek('hr', P_DRAFT, weekBody('2026-12-01'))).rejects.toThrow(UnprocessableEntityException);
      expect(rows(PipWeek)).toHaveLength(5);
    });

    it('refuses a source that a week covers, an excluded source, and a source of another plan', async () => {
      for (const sourceId of [S_COVERED, S_EXCLUDED, S_ACT]) {
        await expect(service.planWeek('hr', P_DRAFT, weekBody('2026-12-14', { sourceId }))).rejects.toThrow(UnprocessableEntityException);
      }
    });

    it('plans a week with no source only before the plan starts, and nothing on a closed plan', async () => {
      await expect(service.planWeek('hr', P_ACTIVE, weekBody('2026-12-14'))).rejects.toThrow(ConflictException);
      await expect(service.planWeek('hr', P_CLOSED, weekBody('2026-12-14'))).rejects.toThrow(ConflictException);
      await expect(service.planWeek('hr', P_CLOSED, weekBody('2026-12-14', { sourceId: S_CLOSED }))).rejects.toThrow(ConflictException);
    });

    it('covers a source that joined an active plan with a new week (Pip-008)', async () => {
      const planned = await service.planWeek('manager', P_ACTIVE, weekBody('2026-12-14', { sourceId: S_ACT_NEW }));

      expect(planned).toMatchObject({ sourceId: S_ACT_NEW, followUpOfWeekId: null });
      expect(row(PipSource, 'sourceId', S_ACT_NEW)).toMatchObject({ coveredByWeekId: planned.weekId });
      expect(row(PipPlan, 'planId', P_ACTIVE)).toMatchObject({ state: 'active' });
      await expect(service.planWeek('hr', P_ACTIVE, weekBody('2026-12-21', { sourceId: S_ACT }))).rejects.toThrow(
        UnprocessableEntityException,
      );
    });

    it('lets only the staff of the plan plan it, never on their own plan', async () => {
      await expect(service.planWeek('manager', P_OTHER, weekBody('2026-12-14'))).rejects.toThrow(NotFoundException);
      await expect(service.planWeek('employee', P_ACTIVE, weekBody('2026-12-14'))).rejects.toThrow(ForbiddenException);
      await expect(service.planWeek('employee', P_DRAFT, weekBody('2026-12-14'))).rejects.toThrow(NotFoundException);
      await expect(service.planWeek('hr', P_HR_OWN, weekBody('2026-12-14'))).rejects.toThrow(NotFoundException);
    });
  });

  describe('follow-up weeks (Pip-011)', () => {
    const followUp = (startDate: string, extra: Partial<PlanWeekRequestDto> = {}) =>
      weekBody(startDate, { sourceId: S_ACT, followUpOfWeekId: WA1, followUpReason: 'Target not met.', ...extra });

    it('adds a follow-up on the same source after the week, while the plan is active', async () => {
      const planned = await service.planWeek('manager', P_ACTIVE, followUp('2026-11-30'));

      expect(planned).toMatchObject({ followUpOfWeekId: WA1, followUpReason: 'Target not met.', sourceId: S_ACT });
      expect(row(PipSource, 'sourceId', S_ACT)).toMatchObject({ coveredByWeekId: WA1 });
      expect(rows(AuditEvent).at(-1)).toMatchObject({ action: 'follow_up_planned', reason: 'Target not met.' });
    });

    it('refuses a follow-up that starts on or before the end of its week, or changes the source', async () => {
      await expect(service.planWeek('hr', P_ACTIVE, followUp('2026-11-29'))).rejects.toThrow(UnprocessableEntityException);
      await expect(service.planWeek('hr', P_ACTIVE, followUp('2026-11-30', { sourceId: S_ACT_NEW }))).rejects.toThrow(
        UnprocessableEntityException,
      );
      await expect(service.planWeek('hr', P_ACTIVE, followUp('2026-11-30', { followUpOfWeekId: W1 }))).rejects.toThrow(
        UnprocessableEntityException,
      );
    });

    it('keeps a chain without branches: only the latest week of a chain takes a follow-up', async () => {
      const first = await service.planWeek('hr', P_ACTIVE, followUp('2026-11-30'));
      await expect(service.planWeek('hr', P_ACTIVE, followUp('2026-12-14'))).rejects.toThrow(UnprocessableEntityException);
      await expect(service.planWeek('hr', P_ACTIVE, followUp('2026-12-14', { followUpOfWeekId: first.weekId }))).resolves.toMatchObject({
        followUpOfWeekId: first.weekId,
      });
    });

    it('refuses a follow-up before the plan starts', async () => {
      await expect(
        service.planWeek('hr', P_DRAFT, weekBody('2026-12-14', { sourceId: S_COVERED, followUpOfWeekId: W1, followUpReason: 'Again.' })),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('not found (CWE-204)', () => {
    const rejection = (run: Promise<unknown>) => run.then(() => null, (error: Error) => [error.constructor.name, error.message]);

    it('answers a week or a source of another team exactly as an id that does not exist', async () => {
      expect(await rejection(service.updateWeek('manager', guid(332), weekBody('2026-12-14')))).toEqual(
        await rejection(service.updateWeek('manager', guid(399), weekBody('2026-12-14'))),
      );
      expect(await rejection(service.exclude('manager', guid(331), { exclusionReason: 'x' }))).toEqual(
        await rejection(service.exclude('manager', guid(398), { exclusionReason: 'x' })),
      );
      expect(await rejection(service.restore('manager', guid(331)))).toEqual(['NotFoundException', 'Failed indicator not found.']);
    });
  });

  describe('updateWeek', () => {
    it('moves a draft week to another source and dates, and frees the source it left', async () => {
      const updated = await service.updateWeek('hr', W1, weekBody('2026-12-14', { sourceId: S_OPEN }));

      expect(updated).toMatchObject({ weekId: W1, sourceId: S_OPEN, startDate: '2026-12-14' });
      expect(row(PipSource, 'sourceId', S_COVERED)).toMatchObject({ coveredByWeekId: null });
      expect(row(PipSource, 'sourceId', S_OPEN)).toMatchObject({ coveredByWeekId: W1 });
      expect(rows(AuditEvent).at(-1)).toMatchObject({ action: 'week_updated', entityId: P_DRAFT });
    });

    it('keeps its own dates without a clash, and refuses an overlap with a sibling', async () => {
      await expect(service.updateWeek('hr', W1, weekBody('2026-12-07', { sourceId: S_COVERED }))).resolves.toMatchObject({ weekId: W1 });
      await expect(service.updateWeek('hr', W1, weekBody('2026-12-20', { sourceId: S_COVERED }))).rejects.toThrow(
        UnprocessableEntityException,
      );
    });

    it('edits only a week of a plan that has not started, and answers 404 for an unknown week', async () => {
      await expect(service.updateWeek('hr', WA1, weekBody('2026-11-23', { sourceId: S_ACT }))).rejects.toThrow(ConflictException);
      await expect(service.updateWeek('hr', guid(399), weekBody('2026-12-14'))).rejects.toThrow(NotFoundException);
      await expect(service.updateWeek('hr', W1, weekBody('2026-12-14', { followUpOfWeekId: W2, followUpReason: 'x' }))).rejects.toThrow(
        UnprocessableEntityException,
      );
    });
  });

  describe('exclude and restore (Pip-007, Pip-008)', () => {
    it('excludes an open source with its reason, also on an active plan, and moves a plan awaiting planning to draft', async () => {
      expect(await service.exclude('hr', S_OPEN, { exclusionReason: 'Role changed.' })).toMatchObject({ exclusionReason: 'Role changed.' });
      expect(rows(AuditEvent).at(-1)).toMatchObject({ action: 'source_excluded', entityId: P_DRAFT, reason: 'Role changed.' });
      await service.exclude('manager', S_ACT_NEW, { exclusionReason: 'Indicator retired.' });
      await service.exclude('manager', S_AWAIT, { exclusionReason: 'Indicator retired.' });
      expect(row(PipPlan, 'planId', P_AWAIT)).toMatchObject({ state: 'draft' });
    });

    it('refuses a covered source, a source already excluded, and a closed plan', async () => {
      await expect(service.exclude('hr', S_COVERED, { exclusionReason: 'x' })).rejects.toThrow(UnprocessableEntityException);
      await expect(service.exclude('hr', S_EXCLUDED, { exclusionReason: 'x' })).rejects.toThrow(ConflictException);
      await expect(service.exclude('hr', S_CLOSED, { exclusionReason: 'x' })).rejects.toThrow(ConflictException);
      await expect(service.exclude('employee', S_ACT_NEW, { exclusionReason: 'x' })).rejects.toThrow(ForbiddenException);
    });

    it('restores an excluded source, and refuses one that is not excluded', async () => {
      expect(await service.restore('hr', S_EXCLUDED)).toMatchObject({ exclusionReason: null });
      expect(rows(AuditEvent).at(-1)).toMatchObject({ action: 'source_restored', entityId: P_DRAFT, beforeJson: { exclusionReason: 'Role changed.' } });
      await expect(service.restore('hr', S_OPEN)).rejects.toThrow(ConflictException);
      await expect(service.restore('hr', guid(399))).rejects.toThrow(NotFoundException);
    });
  });

  describe('reviewReferral (Pip-004, Pip-008)', () => {
    it('reviews a covered source, and clears the plan flag once no source waits for review', async () => {
      expect(await service.reviewReferral('hr', S_R1)).toMatchObject({ isReferralReviewed: true });
      expect(row(PipPlan, 'planId', P_REFERRAL)).toMatchObject({ isReferralReviewRequired: true });

      await expect(service.reviewReferral('hr', S_R2)).rejects.toThrow(UnprocessableEntityException);
      await service.exclude('hr', S_R2, { exclusionReason: 'Indicator retired.' });
      await service.reviewReferral('hr', S_R2);

      expect(row(PipPlan, 'planId', P_REFERRAL)).toMatchObject({ isReferralReviewRequired: false });
      expect(rows(AuditEvent).at(-1)).toMatchObject({ action: 'referral_reviewed', entityId: P_REFERRAL });
      await expect(service.reviewReferral('hr', S_R2)).rejects.toThrow(ConflictException);
    });
  });

  describe('activate', () => {
    it('lists every blocker of a draft: an uncovered source', async () => {
      await expect(service.activate('hr', P_DRAFT)).rejects.toMatchObject({
        response: { details: [expect.objectContaining({ field: `sources.${S_OPEN}`, code: 'NOT_COVERED' })] },
      });
    });

    it('starts a covered draft, tells the employee without the plan text, and writes an audit row', async () => {
      await service.planWeek('hr', P_DRAFT, weekBody('2026-12-14', { sourceId: S_OPEN }));
      const started = await service.activate('manager', P_DRAFT);

      expect(started).toMatchObject({ planId: P_DRAFT, state: 'active' });
      expect(rows(Notification)).toEqual([
        expect.objectContaining({ recipientId: EMPLOYEE, sourceType: 'pip', sourceId: P_DRAFT, readAt: null }),
      ]);
      expect(rows(Notification)[0]?.message).not.toMatch(/Defect|Role changed/);
      expect(rows(AuditEvent).at(-1)).toMatchObject({ action: 'activated', beforeJson: { state: 'draft' }, afterJson: { state: 'active' } });
    });

    it('refuses a plan with no week, a referral to review, and a plan that is not a draft', async () => {
      await expect(service.activate('hr', P_EMPTY)).rejects.toMatchObject({
        response: { details: [expect.objectContaining({ code: 'NO_WEEK' })] },
      });
      await expect(service.activate('hr', P_REFERRAL)).rejects.toMatchObject({
        response: { details: expect.arrayContaining([expect.objectContaining({ code: 'REFERRAL_NOT_REVIEWED' })]) },
      });
      await expect(service.activate('hr', P_ACTIVE)).rejects.toThrow(ConflictException);
      await expect(service.activate('hr', P_AWAIT)).rejects.toThrow(ConflictException);
      expect(rows(Notification)).toEqual([]);
    });
  });
});
