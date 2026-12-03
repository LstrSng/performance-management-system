import 'reflect-metadata';
import { BadRequestException, HttpStatus, RequestMethod } from '@nestjs/common';
import { HTTP_CODE_METADATA, METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { describe, expect, it, vi } from 'vitest';
import type { PipOutcomesService } from '../services/pip-outcomes.service.js';
import type { PipPlanningService } from '../services/pip-planning.service.js';
import type { PipPlansService } from '../services/pip-plans.service.js';
import type { PipProgressService } from '../services/pip-progress.service.js';
import { PipPlansController } from './pip-plans.controller.js';
import { PipWeeksController } from './pip-weeks.controller.js';

const ID = '00000000-0000-0000-0000-000000000401';
const request = { user: { userId: 'user-1' } };
type Target = { prototype: object };
const handler = (target: Target, method: string) => (target.prototype as Record<string, object>)[method]!;
const route = (target: Target, method: string) => [
  Reflect.getMetadata(METHOD_METADATA, handler(target, method)) as RequestMethod,
  Reflect.getMetadata(PATH_METADATA, handler(target, method)) as string,
];
const codeOf = (target: Target, method: string) => Reflect.getMetadata(HTTP_CODE_METADATA, handler(target, method));

describe('the PIP progress and outcome routes', () => {
  const progress = { acknowledge: vi.fn(), saveProgress: vi.fn() };
  const outcomes = { returnUpdate: vi.fn(), assess: vi.fn(), close: vi.fn(), cancel: vi.fn() };
  const plans = new PipPlansController(
    {} as PipPlansService,
    {} as PipPlanningService,
    progress as unknown as PipProgressService,
    outcomes as unknown as PipOutcomesService,
  );
  const weeks = new PipWeeksController({} as PipPlanningService, progress as unknown as PipProgressService, outcomes as unknown as PipOutcomesService);

  it('serves each route of Phase 4, every action answering 200', () => {
    expect(['acknowledge', 'close', 'cancel'].map((method) => route(PipPlansController, method))).toEqual([
      [RequestMethod.POST, ':id/acknowledgement'],
      [RequestMethod.POST, ':id/close'],
      [RequestMethod.POST, ':id/cancel'],
    ]);
    expect(['saveProgress', 'returnUpdate', 'assess'].map((method) => route(PipWeeksController, method))).toEqual([
      [RequestMethod.PUT, ':id/progress'],
      [RequestMethod.POST, ':id/return'],
      [RequestMethod.POST, ':id/assess'],
    ]);
    for (const method of ['acknowledge', 'close', 'cancel']) expect(codeOf(PipPlansController, method), method).toBe(HttpStatus.OK);
    for (const method of ['returnUpdate', 'assess']) expect(codeOf(PipWeeksController, method), method).toBe(HttpStatus.OK);
  });

  it('parses each body by its shared schema, and answers 400 to a bad one', async () => {
    await plans.acknowledge(ID, request);
    await plans.close(ID, { completionNote: 'All met.', outcome: 'completed' }, request);
    await plans.cancel(ID, { cancelReason: 'By mistake.' }, request);
    await weeks.saveProgress(ID, { progressActual: 2, remarks: 'Half.', isFinal: false }, request);
    await weeks.returnUpdate(ID, { returnedReason: 'Attach the log.' }, request);
    await weeks.assess(ID, { verifiedActual: 0, remarks: 'Checked.', outcome: 'met' }, request);

    expect(progress.acknowledge).toHaveBeenCalledWith('user-1', ID);
    expect(outcomes.close).toHaveBeenCalledWith('user-1', ID, { completionNote: 'All met.' });
    expect(outcomes.cancel).toHaveBeenCalledWith('user-1', ID, { cancelReason: 'By mistake.' });
    expect(progress.saveProgress).toHaveBeenCalledWith('user-1', ID, { progressActual: 2, remarks: 'Half.', isFinal: false });
    expect(outcomes.returnUpdate).toHaveBeenCalledWith('user-1', ID, { returnedReason: 'Attach the log.' });
    expect(outcomes.assess).toHaveBeenCalledWith('user-1', ID, { verifiedActual: 0, remarks: 'Checked.', missedReason: null });
    expect(() => plans.close(ID, {}, request)).toThrow(BadRequestException);
    expect(() => plans.cancel(ID, { cancelReason: ' ' }, request)).toThrow(BadRequestException);
    expect(() => weeks.saveProgress(ID, { progressActual: -1, remarks: 'x', isFinal: true }, request)).toThrow(BadRequestException);
    expect(() => weeks.returnUpdate(ID, {}, request)).toThrow(BadRequestException);
    expect(() => weeks.assess(ID, { remarks: 'No actual.' }, request)).toThrow(BadRequestException);
  });
});
