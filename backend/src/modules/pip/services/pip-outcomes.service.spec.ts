import { ConflictException, ForbiddenException, UnprocessableEntityException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuditEvent } from '../../../common/entities/audit-event.entity.js';
import { Notification } from '../../202-files/entities/notification.entity.js';
import { PipPlan } from '../entities/pip-plan.entity.js';
import { PipWeekAssessment } from '../entities/pip-week-assessment.entity.js';
import { PipWeek } from '../entities/pip-week.entity.js';
import { reachesTarget } from './pip-outcome.js';
import { PipOutcomesService } from './pip-outcomes.service.js';
import { EvaluationSnapshot } from '../../review-cycles/entities/evaluation-snapshot.entity.js';
import { EMPLOYEE, guid, HR, MANAGER, plan, testBed, week, type Row, type Table } from './pip-testing-spec.js';

const [P_ACTIVE, P_READY, P_FAILED, P_DRAFT, P_DONE] = [guid(501), guid(502), guid(503), guid(504), guid(505)];
const [W_SUBMITTED, W_NO_UPDATE, W_NOW, W_RETURNED, W_ASSESSED] = [guid(511), guid(512), guid(513), guid(514), guid(515)];
const [A1, A2, A3, B1, B2] = [guid(521), guid(522), guid(523), guid(524), guid(525)];
const [U_SUBMITTED, U_RETURNED, U_ASSESSED] = [guid(531), guid(532), guid(533)];
const [S_COVERED, S_GAP] = [guid(541), guid(542)];

const update = (updateId: string, weekId: string, status: string, progressActual = 3): Row => ({
  updateId,
  weekId,
  employeeId: EMPLOYEE,
  status,
  progressActual,
  remarks: 'Reported.',
  returnedReason: null,
  submittedAt: new Date('2026-11-30T00:00:00Z'),
  updatedAt: new Date('2026-11-30T00:00:00Z'),
});
const assessment = (weekId: string, outcome: string, verifiedActual: number): Row => ({
  assessmentId: `a-${weekId}`,
  weekId,
  updateId: null,
  assessorId: MANAGER,
  outcome,
  verifiedActual,
});

describe('reachesTarget', () => {
  it('reads the direction of the week; a missing target or actual never reaches it', () => {
    expect([reachesTarget('higher_is_better', 2, 2), reachesTarget('higher_is_better', 2, 1.9)]).toEqual([true, false]);
    expect([reachesTarget('lower_is_better', 2, 2), reachesTarget('lower_is_better', 2, 2.1)]).toEqual([true, false]);
    expect([reachesTarget('higher_is_better', null, 5), reachesTarget('higher_is_better', 2, null), reachesTarget(null, 2, 2)]).toEqual([
      false,
      false,
      false,
    ]);
  });
});

describe('PipOutcomesService', () => {
  let service: PipOutcomesService;
  let rows: (entity: unknown) => Row[];
  let tables: Map<unknown, Table>;
  const row = (entity: unknown, key: string, id: string) => rows(entity).find((found) => found[key] === id);

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-05T02:00:00Z'));
    ({ service, rows, tables } = await testBed(PipOutcomesService, {
      plans: [
        plan(P_ACTIVE, 'active'),
        plan(P_READY, 'active'),
        plan(P_FAILED, 'active'),
        plan(P_DRAFT, 'draft'),
        plan(P_DONE, 'completed'),
        // A plan of HR: not on the team of the manager.
        plan(guid(506), 'active', { employeeId: HR }),
      ],
      weeks: [
        week(W_SUBMITTED, P_ACTIVE, '2026-11-24', '2026-11-30'),
        week(W_NO_UPDATE, P_ACTIVE, '2026-11-17', '2026-11-23', { targetValue: 5, direction: 'lower_is_better' }),
        week(W_NOW, P_ACTIVE, '2026-12-01', '2026-12-07'),
        week(W_RETURNED, P_ACTIVE, '2026-11-10', '2026-11-16'),
        week(W_ASSESSED, P_ACTIVE, '2026-11-03', '2026-11-09', { status: 'completed' }),
        // A chain A1 -> A2 whose latest week is met, and a missed week whose actual reached its target.
        week(A1, P_READY, '2026-10-05', '2026-10-11', { sourceId: S_COVERED, status: 'not_met' }),
        week(A2, P_READY, '2026-10-12', '2026-10-18', { sourceId: S_COVERED, followUpOfWeekId: A1, status: 'completed' }),
        week(A3, P_READY, '2026-10-19', '2026-10-25', { status: 'completed' }),
        week(B1, P_FAILED, '2026-10-05', '2026-10-11', { status: 'completed' }),
        week(B2, P_FAILED, '2026-10-12', '2026-10-18', { status: 'not_met' }),
        week(guid(516), guid(506), '2026-11-24', '2026-11-30'),
      ],
      sources: [
        { sourceId: S_COVERED, planId: P_READY, coveredByWeekId: A1, exclusionReason: null, isReferralReviewed: true },
        { sourceId: S_GAP, planId: P_ACTIVE, coveredByWeekId: null, exclusionReason: null, isReferralReviewed: true },
      ],
      updates: [update(U_SUBMITTED, W_SUBMITTED, 'submitted'), update(U_RETURNED, W_RETURNED, 'returned'), update(U_ASSESSED, W_ASSESSED, 'submitted')],
      assessments: [
        assessment(W_ASSESSED, 'met', 3),
        assessment(A1, 'not_met', 1),
        assessment(A2, 'met', 2),
        assessment(A3, 'missed', 2),
        assessment(B1, 'met', 3),
        assessment(B2, 'not_met', 1),
      ],
    }));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('returnUpdate (Pip-009)', () => {
    it('returns a submitted update with its reason, tells the employee without the reason, and writes an audit row', async () => {
      const returned = await service.returnUpdate('manager', W_SUBMITTED, { returnedReason: 'Attach the release log.' });

      expect(returned).toMatchObject({ updateId: U_SUBMITTED, status: 'returned', returnedReason: 'Attach the release log.' });
      expect(rows(Notification)).toEqual([expect.objectContaining({ recipientId: EMPLOYEE, sourceType: 'pip', sourceId: P_ACTIVE })]);
      expect(rows(Notification)[0]?.message).not.toContain('release log');
      expect(rows(AuditEvent).at(-1)).toMatchObject({ entityId: P_ACTIVE, action: 'update_returned', reason: 'Attach the release log.' });
    });

    it('refuses a week with no submitted update, an assessed week, and the employee', async () => {
      await expect(service.returnUpdate('hr', W_NO_UPDATE, { returnedReason: 'x' })).rejects.toThrow(ConflictException);
      await expect(service.returnUpdate('hr', W_RETURNED, { returnedReason: 'x' })).rejects.toThrow(ConflictException);
      await expect(service.returnUpdate('hr', W_ASSESSED, { returnedReason: 'x' })).rejects.toThrow(ConflictException);
      await expect(service.returnUpdate('employee', W_SUBMITTED, { returnedReason: 'x' })).rejects.toThrow(ForbiddenException);
    });
  });

  it('answers a week of another team exactly as an id that does not exist (CWE-204)', async () => {
    const rejection = (run: Promise<unknown>) => run.then(() => null, (error: Error) => [error.constructor.name, error.message]);
    const body = { verifiedActual: 1, remarks: 'x', missedReason: 'x' };
    expect(await rejection(service.assess('manager', guid(516), body))).toEqual(await rejection(service.assess('manager', guid(599), body)));
    expect(await rejection(service.returnUpdate('manager', guid(516), { returnedReason: 'x' }))).toEqual(
      await rejection(service.returnUpdate('manager', guid(599), { returnedReason: 'x' })),
    );
  });

  describe('assess (Pip-010)', () => {
    it('derives met from a submitted update and a verified actual that reaches the target', async () => {
      const assessed = await service.assess('manager', W_SUBMITTED, { verifiedActual: 3, remarks: 'Checked the log.', missedReason: null });

      expect(assessed).toMatchObject({ weekId: W_SUBMITTED, updateId: U_SUBMITTED, assessorId: MANAGER, outcome: 'met', verifiedActual: 3 });
      expect(row(PipWeek, 'weekId', W_SUBMITTED)).toMatchObject({ status: 'completed' });
      expect(rows(AuditEvent).at(-1)).toMatchObject({ entityId: P_ACTIVE, action: 'week_assessed', afterJson: { weekId: W_SUBMITTED, outcome: 'met' } });
    });

    it('derives not met below the target, whatever the employee reported', async () => {
      expect((await service.assess('hr', W_SUBMITTED, { verifiedActual: 1, remarks: 'Below.', missedReason: null })).outcome).toBe('not_met');
      expect(row(PipWeek, 'weekId', W_SUBMITTED)).toMatchObject({ status: 'not_met' });
    });

    it('records a missed week only with a reason; a returned update counts as missed', async () => {
      await expect(service.assess('hr', W_NO_UPDATE, { verifiedActual: 4, remarks: 'No update.', missedReason: null })).rejects.toThrow(
        UnprocessableEntityException,
      );
      const missed = await service.assess('hr', W_NO_UPDATE, { verifiedActual: 4, remarks: 'No update.', missedReason: 'On leave.' });

      expect(missed).toMatchObject({ outcome: 'missed', updateId: null, missedReason: 'On leave.' });
      // 4 is at or under the target of 5 on a lower-is-better week: the week reached it.
      expect(row(PipWeek, 'weekId', W_NO_UPDATE)).toMatchObject({ status: 'completed', assessmentReasonMissed: 'On leave.' });
      expect((await service.assess('hr', W_RETURNED, { verifiedActual: 0, remarks: 'Never resent.', missedReason: 'No answer.' })).outcome).toBe(
        'missed',
      );
      expect(row(PipWeek, 'weekId', W_RETURNED)).toMatchObject({ status: 'not_met' });
    });

    it('waits for the week end, assesses once, and is for staff only', async () => {
      await expect(service.assess('hr', W_NOW, { verifiedActual: 2, remarks: 'Early.', missedReason: 'x' })).rejects.toThrow(
        UnprocessableEntityException,
      );
      await expect(service.assess('hr', W_ASSESSED, { verifiedActual: 2, remarks: 'Again.', missedReason: null })).rejects.toThrow(
        ConflictException,
      );
      await expect(service.assess('employee', W_SUBMITTED, { verifiedActual: 2, remarks: 'Self.', missedReason: null })).rejects.toThrow(
        ForbiddenException,
      );
      expect(rows(PipWeekAssessment)).toHaveLength(6);
    });
  });

  describe('close (Pip-011, Pip-012)', () => {
    it('completes a plan whose every chain ends met, a reached missed week included', async () => {
      const closed = await service.close('hr', P_READY, { completionNote: 'All weeks met.' });

      expect(closed).toMatchObject({ state: 'completed', completionNote: 'All weeks met.', closedAt: new Date('2026-12-05T02:00:00Z') });
      expect(rows(AuditEvent).at(-1)).toMatchObject({ entityId: P_READY, action: 'closed', actorId: HR, afterJson: { state: 'completed' } });
    });

    it('leaves the released KPI result as it is, whatever the outcome (Pip-013)', async () => {
      await service.close('hr', P_FAILED, { completionNote: 'Not met.' });
      await service.cancel('hr', P_DRAFT, { cancelReason: 'Ended.' });

      expect((tables.get(EvaluationSnapshot) as Table).save).not.toHaveBeenCalled();
      expect(rows(EvaluationSnapshot)).toEqual([{ snapshotId: guid(171), overallScore: 2.4 }]);
    });

    it('closes as not met when the latest week of a chain is not met', async () => {
      expect((await service.close('manager', P_FAILED, { completionNote: 'Week two missed the target.' })).state).toBe('not_met');
    });

    it('lists every blocker: each week not assessed and each uncovered source', async () => {
      await expect(service.close('hr', P_ACTIVE, { completionNote: 'Too early.' })).rejects.toMatchObject({
        response: {
          details: expect.arrayContaining([
            expect.objectContaining({ field: `weeks.${W_SUBMITTED}`, code: 'WEEK_NOT_ASSESSED', message: 'Assess the week of 2026-11-24 to 2026-11-30.' }),
            expect.objectContaining({ field: `weeks.${W_NOW}`, code: 'WEEK_NOT_ASSESSED' }),
            expect.objectContaining({ field: `sources.${S_GAP}`, code: 'NOT_COVERED' }),
          ]),
        },
      });
      expect(row(PipPlan, 'planId', P_ACTIVE)).toMatchObject({ state: 'active' });
    });

    it('closes only an active plan, and only staff close it', async () => {
      await expect(service.close('hr', P_DRAFT, { completionNote: 'x' })).rejects.toThrow(ConflictException);
      await expect(service.close('employee', P_READY, { completionNote: 'x' })).rejects.toThrow(ForbiddenException);
    });
  });

  describe('cancel (Pip-012)', () => {
    it('cancels an open plan with its reason', async () => {
      const cancelled = await service.cancel('hr', P_DRAFT, { cancelReason: 'Enrolled by mistake.' });

      expect(cancelled).toMatchObject({ state: 'cancelled', cancelReason: 'Enrolled by mistake.', closedAt: new Date('2026-12-05T02:00:00Z') });
      expect(rows(AuditEvent).at(-1)).toMatchObject({ entityId: P_DRAFT, action: 'cancelled', reason: 'Enrolled by mistake.' });
    });

    it('refuses a closed plan and the employee', async () => {
      await expect(service.cancel('hr', P_DONE, { cancelReason: 'x' })).rejects.toThrow(ConflictException);
      await expect(service.cancel('employee', P_ACTIVE, { cancelReason: 'x' })).rejects.toThrow(ForbiddenException);
    });
  });
});
