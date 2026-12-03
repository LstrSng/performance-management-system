/**
 * The test bed of the Phase 4 PIP specs. The name ends in `spec.ts`, so the build leaves it out,
 * and has no `.spec.ts`, so the test runner does not read it as a suite.
 */
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { vi } from 'vitest';
import { AuditEvent } from '../../../common/entities/audit-event.entity.js';
import { Notification } from '../../202-files/entities/notification.entity.js';
import { User } from '../../auth/entities/user.entity.js';
import { EmployeeDomain } from '../../employees/entities/employee-domain.entity.js';
import { CompanyResolver } from '../../kpi-goals/services/company-resolver.service.js';
import { EvaluationSnapshot } from '../../review-cycles/entities/evaluation-snapshot.entity.js';
import { ManagerAssignment } from '../../review-cycles/entities/manager-assignment.entity.js';
import { table } from '../../review-cycles/testing/memory-table-spec.js';
import { PipPlan } from '../entities/pip-plan.entity.js';
import { PipSource } from '../entities/pip-source.entity.js';
import { PipWeekAssessment } from '../entities/pip-week-assessment.entity.js';
import { PipWeekUpdate } from '../entities/pip-week-update.entity.js';
import { PipWeek } from '../entities/pip-week.entity.js';

export const guid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const [HR, MANAGER, EMPLOYEE] = [guid(25), guid(26), guid(27)];

const accounts: Record<string, { company: string; actorId: string; role: string }> = {
  hr: { company: 'Acme', actorId: HR, role: '1' },
  manager: { company: 'Acme', actorId: MANAGER, role: '2' },
  employee: { company: 'Acme', actorId: EMPLOYEE, role: '3' },
};

export type Table = ReturnType<typeof table>;
export type Row = Record<string, unknown>;

export const plan = (planId: string, state: string, extra: Row = {}): Row => ({
  planId,
  employeeId: EMPLOYEE,
  company: 'Acme',
  origin: 'manual',
  state,
  title: 'Quality plan',
  isReferralReviewRequired: false,
  completionNote: null,
  cancelReason: null,
  createdBy: HR,
  acknowledgedAt: null,
  closedAt: null,
  ...extra,
});

export const week = (weekId: string, planId: string, startDate: string, endDate: string, extra: Row = {}): Row => ({
  weekId,
  planId,
  sourceId: null,
  targetValue: 2,
  direction: 'higher_is_better',
  startDate,
  endDate,
  status: 'pending',
  followUpOfWeekId: null,
  assessmentReasonMissed: null,
  ...extra,
});

/** The service under test over tables in memory; today is 2026-12-05 in the company zone. */
export async function testBed<T>(
  service: new (...args: never[]) => T,
  data: { plans: Row[]; weeks: Row[]; sources?: Row[]; updates?: Row[]; assessments?: Row[] },
): Promise<{ service: T; tables: Map<unknown, Table>; rows: (entity: unknown) => Row[] }> {
  const tables = new Map<unknown, Table>([
    [PipPlan, table('planId', data.plans)],
    [PipWeek, table('weekId', data.weeks)],
    [PipSource, table('sourceId', data.sources ?? [])],
    [PipWeekUpdate, table('updateId', data.updates ?? [])],
    [PipWeekAssessment, table('assessmentId', data.assessments ?? [])],
    [Notification, table('notificationId', [])],
    // Pip-013: the KPI result stays as released. A spec asserts that PIP never saves here.
    [EvaluationSnapshot, table('snapshotId', [{ snapshotId: guid(171), overallScore: 2.4 }])],
    [AuditEvent, table('eventId', [])],
    [
      EmployeeDomain,
      table('guid', [HR, MANAGER, EMPLOYEE].map((id) => ({ guid: id, company: 'Acme', status: 'active' }))),
    ],
    [
      ManagerAssignment,
      table('assignmentId', [
        { assignmentId: guid(911), employeeId: EMPLOYEE, managerId: MANAGER, company: 'Acme', effectiveDate: '2026-01-01', status: 'applied' },
      ]),
    ],
  ]);
  const audit = tables.get(AuditEvent) as Table;
  const dataSource = {
    transaction: vi.fn(async (run: (manager: unknown) => unknown) =>
      run({
        getRepository: (entity: unknown) => tables.get(entity),
        create: (_entity: unknown, values: object) => ({ ...values }),
        save: (saved: Row) => audit.save(saved),
      }),
    ),
  };
  const moduleRef = await Test.createTestingModule({
    providers: [
      service,
      ...[...tables].map(([entity, value]) => ({ provide: getRepositoryToken(entity as never), useValue: value })),
      {
        provide: getRepositoryToken(User),
        useValue: { findOne: vi.fn(async (query: { where: { id: string } }) => ({ userRoleId: accounts[query.where.id]?.role })) },
      },
      { provide: CompanyResolver, useValue: { resolveAccount: vi.fn(async (id: string) => accounts[id]) } },
      { provide: DataSource, useValue: dataSource },
    ],
  }).compile();
  return { service: moduleRef.get(service), tables, rows: (entity) => (tables.get(entity) as Table).rows };
}
