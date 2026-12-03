import 'reflect-metadata';
import { BadRequestException, HttpStatus, RequestMethod } from '@nestjs/common';
import { GUARDS_METADATA, HTTP_CODE_METADATA, METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { describe, expect, it, vi } from 'vitest';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import type { PipPlanningService } from '../services/pip-planning.service.js';
import type { PipPlansService } from '../services/pip-plans.service.js';
import { PipPlansController } from './pip-plans.controller.js';
import { PipSourcesController } from './pip-sources.controller.js';
import { PipWeeksController } from './pip-weeks.controller.js';

const ID = '00000000-0000-0000-0000-000000000301';
const request = { user: { userId: 'user-1' } };
type Target = { prototype: object };
const handler = (target: Target, method: string) => (target.prototype as Record<string, object>)[method]!;
const route = (target: Target, method: string) => [
  Reflect.getMetadata(METHOD_METADATA, handler(target, method)) as RequestMethod,
  Reflect.getMetadata(PATH_METADATA, handler(target, method)) as string,
];
const codeOf = (target: Target, method: string) => Reflect.getMetadata(HTTP_CODE_METADATA, handler(target, method));

const week = {
  focus: 'Defect leakage',
  goalDescription: 'Add a gate.',
  targetValue: 1,
  unit: 'defect',
  direction: 'lower_is_better',
  startDate: '2026-12-14',
  endDate: '2026-12-20',
};

describe('the PIP planning routes', () => {
  const planning = { planWeek: vi.fn(), updateWeek: vi.fn(), exclude: vi.fn(), restore: vi.fn(), reviewReferral: vi.fn(), activate: vi.fn() };
  const plans = new PipPlansController({} as PipPlansService, planning as unknown as PipPlanningService, {} as never, {} as never);
  const weeks = new PipWeeksController(planning as unknown as PipPlanningService, {} as never, {} as never);
  const sources = new PipSourcesController(planning as unknown as PipPlanningService);

  it('serves each planning route behind a valid token, with 201 for a new week and 200 for an action', () => {
    expect(Reflect.getMetadata(PATH_METADATA, PipWeeksController)).toBe('pip-weeks');
    expect(Reflect.getMetadata(PATH_METADATA, PipSourcesController)).toBe('pip-sources');
    for (const target of [PipPlansController, PipWeeksController, PipSourcesController]) {
      expect(Reflect.getMetadata(GUARDS_METADATA, target)).toEqual([JwtAuthGuard]);
    }
    expect([route(PipPlansController, 'planWeek'), route(PipPlansController, 'activate')]).toEqual([
      [RequestMethod.POST, ':id/weeks'],
      [RequestMethod.POST, ':id/activation'],
    ]);
    expect(route(PipWeeksController, 'update')).toEqual([RequestMethod.PUT, ':id']);
    expect(['exclude', 'restore', 'reviewReferral'].map((method) => route(PipSourcesController, method))).toEqual([
      [RequestMethod.POST, ':id/exclusion'],
      [RequestMethod.DELETE, ':id/exclusion'],
      [RequestMethod.POST, ':id/referral-review'],
    ]);
    expect(codeOf(PipPlansController, 'planWeek')).toBeUndefined();
    expect(codeOf(PipPlansController, 'activate')).toBe(HttpStatus.OK);
    for (const method of ['exclude', 'reviewReferral']) expect(codeOf(PipSourcesController, method), method).toBe(HttpStatus.OK);
  });

  it('parses each body by its shared schema, and answers 400 to a bad one', async () => {
    await plans.planWeek(ID, week, request);
    await plans.activate(ID, request);
    await weeks.update(ID, week, request);
    await sources.exclude(ID, { exclusionReason: 'Role changed.' }, request);
    await sources.restore(ID, request);
    await sources.reviewReferral(ID, request);

    expect(planning.planWeek).toHaveBeenCalledWith('user-1', ID, expect.objectContaining({ sourceId: null, followUpOfWeekId: null }));
    expect(planning.activate).toHaveBeenCalledWith('user-1', ID);
    expect(planning.updateWeek).toHaveBeenCalledWith('user-1', ID, expect.objectContaining({ startDate: '2026-12-14' }));
    expect(planning.exclude).toHaveBeenCalledWith('user-1', ID, { exclusionReason: 'Role changed.' });
    expect(planning.restore).toHaveBeenCalledWith('user-1', ID);
    expect(planning.reviewReferral).toHaveBeenCalledWith('user-1', ID);
    expect(() => plans.planWeek(ID, { ...week, endDate: '2026-12-21' }, request)).toThrow(BadRequestException);
    expect(() => weeks.update(ID, { ...week, focus: ' ' }, request)).toThrow(BadRequestException);
    expect(() => sources.exclude(ID, {}, request)).toThrow(BadRequestException);
  });
});
