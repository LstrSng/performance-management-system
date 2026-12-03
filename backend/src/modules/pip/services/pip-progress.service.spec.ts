import { ConflictException, ForbiddenException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuditEvent } from '../../../common/entities/audit-event.entity.js';
import { PipPlan } from '../entities/pip-plan.entity.js';
import { PipWeekUpdate } from '../entities/pip-week-update.entity.js';
import { PipProgressService } from './pip-progress.service.js';
import { EMPLOYEE, guid, plan, testBed, week, type Row } from './pip-testing-spec.js';

const [P_ACTIVE, P_AWAIT, P_DRAFT, P_DONE] = [guid(401), guid(402), guid(403), guid(404)];
const [W_NOW, W_FUTURE, W_PAST, W_SUBMITTED, W_RETURNED, W_ASSESSED] = [guid(411), guid(412), guid(413), guid(414), guid(415), guid(416)];
const [U_SUBMITTED, U_RETURNED, U_ASSESSED] = [guid(421), guid(422), guid(423)];

const update = (updateId: string, weekId: string, status: string): Row => ({
  updateId,
  weekId,
  employeeId: EMPLOYEE,
  status,
  progressActual: 1,
  remarks: 'Earlier remarks.',
  returnedReason: status === 'returned' ? 'Attach the log.' : null,
  submittedAt: new Date('2026-11-30T00:00:00Z'),
  updatedAt: new Date('2026-11-30T00:00:00Z'),
});

describe('PipProgressService', () => {
  let service: PipProgressService;
  let rows: (entity: unknown) => Row[];
  const byWeek = (weekId: string) => rows(PipWeekUpdate).filter((row) => row.weekId === weekId);

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-05T02:00:00Z'));
    ({ service, rows } = await testBed(PipProgressService, {
      plans: [plan(P_ACTIVE, 'active'), plan(P_AWAIT, 'awaiting_planning', { origin: 'automatic' }), plan(P_DRAFT, 'draft'), plan(P_DONE, 'completed')],
      weeks: [
        week(W_NOW, P_ACTIVE, '2026-12-01', '2026-12-07'),
        week(W_FUTURE, P_ACTIVE, '2026-12-08', '2026-12-14'),
        week(W_PAST, P_ACTIVE, '2026-11-24', '2026-11-30'),
        week(W_SUBMITTED, P_ACTIVE, '2026-11-17', '2026-11-23'),
        week(W_RETURNED, P_ACTIVE, '2026-11-10', '2026-11-16'),
        week(W_ASSESSED, P_ACTIVE, '2026-11-03', '2026-11-09', { status: 'completed' }),
        week(guid(417), P_DRAFT, '2026-11-24', '2026-11-30'),
      ],
      updates: [update(U_SUBMITTED, W_SUBMITTED, 'submitted'), update(U_RETURNED, W_RETURNED, 'returned'), update(U_ASSESSED, W_ASSESSED, 'submitted')],
      assessments: [{ assessmentId: guid(431), weekId: W_ASSESSED, updateId: U_ASSESSED, outcome: 'met' }],
    }));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('acknowledge (Pip-001)', () => {
    it('records the first acknowledgement of the employee, with an audit row', async () => {
      const acknowledged = await service.acknowledge('employee', P_ACTIVE);

      expect(acknowledged.acknowledgedAt).toEqual(new Date('2026-12-05T02:00:00Z'));
      expect(rows(AuditEvent).at(-1)).toMatchObject({ entityType: 'pip_plan', entityId: P_ACTIVE, action: 'acknowledged', actorId: EMPLOYEE });
      await expect(service.acknowledge('employee', P_ACTIVE)).rejects.toThrow(ConflictException);
      expect((await service.acknowledge('employee', P_AWAIT)).planId).toBe(P_AWAIT);
    });

    it('is for the employee of an open plan only', async () => {
      await expect(service.acknowledge('manager', P_ACTIVE)).rejects.toThrow(ForbiddenException);
      await expect(service.acknowledge('employee', P_DRAFT)).rejects.toThrow(NotFoundException);
      await expect(service.acknowledge('employee', P_DONE)).rejects.toThrow(ConflictException);
    });
  });

  describe('saveProgress (Pip-009)', () => {
    it('saves a draft during the week, and keeps one row per week', async () => {
      const first = await service.saveProgress('employee', W_NOW, { progressActual: 1, remarks: 'Started.', isFinal: false });
      const second = await service.saveProgress('employee', W_NOW, { progressActual: 2, remarks: 'Halfway.', isFinal: false });

      expect(second).toMatchObject({ updateId: first.updateId, status: 'draft', progressActual: 2, remarks: 'Halfway.', submittedAt: null });
      expect(byWeek(W_NOW)).toHaveLength(1);
      expect(rows(AuditEvent)).toEqual([]);
    });

    it('submits on or after the week end, late too while the plan is active, with an audit row', async () => {
      await expect(service.saveProgress('employee', W_NOW, { progressActual: 2, remarks: 'Done early.', isFinal: true })).rejects.toThrow(
        UnprocessableEntityException,
      );
      const submitted = await service.saveProgress('employee', W_PAST, { progressActual: 3, remarks: 'Done.', isFinal: true });

      expect(submitted).toMatchObject({ weekId: W_PAST, employeeId: EMPLOYEE, status: 'submitted', submittedAt: new Date('2026-12-05T02:00:00Z') });
      expect(rows(AuditEvent).at(-1)).toMatchObject({ entityId: P_ACTIVE, action: 'progress_submitted', afterJson: { weekId: W_PAST } });
    });

    it('locks a future week, a submitted update, and an assessed week', async () => {
      await expect(service.saveProgress('employee', W_FUTURE, { progressActual: 1, remarks: 'x', isFinal: false })).rejects.toThrow(
        UnprocessableEntityException,
      );
      await expect(service.saveProgress('employee', W_SUBMITTED, { progressActual: 1, remarks: 'x', isFinal: true })).rejects.toThrow(
        ConflictException,
      );
      await expect(service.saveProgress('employee', W_ASSESSED, { progressActual: 1, remarks: 'x', isFinal: true })).rejects.toThrow(
        ConflictException,
      );
    });

    it('lets the employee correct and submit a returned update', async () => {
      const corrected = await service.saveProgress('employee', W_RETURNED, { progressActual: 4, remarks: 'Log attached.', isFinal: true });
      expect(corrected).toMatchObject({ updateId: U_RETURNED, status: 'submitted', progressActual: 4, remarks: 'Log attached.' });
    });

    it('answers a week of a plan the employee may not see exactly as an id that does not exist (CWE-204)', async () => {
      const rejection = (run: Promise<unknown>) => run.then(() => null, (error: Error) => [error.constructor.name, error.message]);
      const body = { progressActual: 1, remarks: 'x', isFinal: false };
      expect(await rejection(service.saveProgress('employee', guid(417), body))).toEqual(await rejection(service.saveProgress('employee', guid(499), body)));
    });

    it('is for the employee of an active plan only', async () => {
      await expect(service.saveProgress('manager', W_PAST, { progressActual: 1, remarks: 'x', isFinal: true })).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.saveProgress('employee', guid(417), { progressActual: 1, remarks: 'x', isFinal: true })).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.saveProgress('employee', guid(499), { progressActual: 1, remarks: 'x', isFinal: true })).rejects.toThrow(
        NotFoundException,
      );
      expect(rows(PipPlan)).toHaveLength(4);
    });
  });
});
