import 'reflect-metadata';
import { BadRequestException, RequestMethod } from '@nestjs/common';
import { GUARDS_METADATA, METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { describe, expect, it, vi } from 'vitest';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import type { PipPlanningService } from '../services/pip-planning.service.js';
import type { PipPlansService } from '../services/pip-plans.service.js';
import { PipPlansController } from './pip-plans.controller.js';

const ID = '00000000-0000-0000-0000-000000000251';
const EMPLOYEE = '00000000-0000-0000-0000-000000000027';
const request = { user: { userId: 'user-1' } };

type Handler = object;
const handler = (method: string) => (PipPlansController.prototype as unknown as Record<string, Handler>)[method]!;
const route = (method: string) => [
  Reflect.getMetadata(METHOD_METADATA, handler(method)) as RequestMethod,
  Reflect.getMetadata(PATH_METADATA, handler(method)) as string,
];

describe('PipPlansController', () => {
  const service = { list: vi.fn(), get: vi.fn(), history: vi.fn(), create: vi.fn() };
  const controller = new PipPlansController(service as unknown as PipPlansService, {} as PipPlanningService, {} as never, {} as never);

  it('serves the plan routes of Phase 2 behind a valid token; the service decides each role', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, PipPlansController)).toEqual([JwtAuthGuard]);
    expect(Reflect.getMetadata(PATH_METADATA, PipPlansController)).toBe('pip-plans');
    expect(['list', 'get', 'history', 'create'].map(route)).toEqual([
      [RequestMethod.GET, '/'],
      [RequestMethod.GET, ':id'],
      [RequestMethod.GET, ':id/history'],
      [RequestMethod.POST, '/'],
    ]);
    for (const method of ['list', 'get', 'history', 'create']) {
      expect(Reflect.getMetadata(GUARDS_METADATA, handler(method)) ?? [], method).toEqual([]);
    }
  });

  it('parses the query and the body by the shared schemas, and answers 400 to a bad one', async () => {
    const body = { employeeId: EMPLOYEE, title: 'Quality plan', enrollmentReason: 'Below target.' };
    await controller.list({ employeeId: EMPLOYEE }, request);
    await controller.get(ID, request);
    await controller.history(ID, request);
    await controller.create(body, request);

    expect(service.list).toHaveBeenCalledWith('user-1', { employeeId: EMPLOYEE });
    expect(service.get).toHaveBeenCalledWith('user-1', ID);
    expect(service.history).toHaveBeenCalledWith('user-1', ID);
    expect(service.create).toHaveBeenCalledWith('user-1', { ...body, linkedEvaluationSnapshotId: null });
    expect(() => controller.list({ state: 'active' }, request)).toThrow(BadRequestException);
    expect(() => controller.create({ ...body, title: ' ' }, request)).toThrow(BadRequestException);
  });
});
