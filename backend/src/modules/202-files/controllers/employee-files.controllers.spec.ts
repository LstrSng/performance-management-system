import 'reflect-metadata';
import { BadRequestException, HttpStatus, RequestMethod } from '@nestjs/common';
import { GUARDS_METADATA, HTTP_CODE_METADATA, METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { describe, expect, it, vi } from 'vitest';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { AdminRoleGuard } from '../../employees/guards/admin-role.guard.js';
import type { JournalEntriesService } from '../services/journal-entries.service.js';
import type { NteNoticesService } from '../services/nte-notices.service.js';
import { JournalEntriesController } from './journal-entries.controller.js';
import { NteEmployeesController } from './nte-employees.controller.js';
import { NteNoticesController } from './nte-notices.controller.js';

const ID = '00000000-0000-0000-0000-000000000231';
const EMPLOYEE = '00000000-0000-0000-0000-000000000027';
const request = { user: { userId: 'user-1' } };

type Handler = object;
const handler = (target: { prototype: object }, method: string) => (target.prototype as Record<string, Handler>)[method]!;
const route = (target: { prototype: object }, method: string) => [
  Reflect.getMetadata(METHOD_METADATA, handler(target, method)) as RequestMethod,
  Reflect.getMetadata(PATH_METADATA, handler(target, method)) as string,
];
const guardsOf = (target: { prototype: object }, method: string) => Reflect.getMetadata(GUARDS_METADATA, handler(target, method)) ?? [];
const codeOf = (target: { prototype: object }, method: string) => Reflect.getMetadata(HTTP_CODE_METADATA, handler(target, method));

const draft = {
  employeeId: EMPLOYEE,
  category: 'conduct',
  subject: 'Late arrival',
  body: 'Body',
  explanationDeadline: '2026-12-12',
};

describe('NteNoticesController', () => {
  const service = {
    list: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    issue: vi.fn(),
    recordRead: vi.fn(),
    respond: vi.fn(),
    close: vi.fn(),
    cancel: vi.fn(),
    history: vi.fn(),
  };
  const controller = new NteNoticesController(service as unknown as NteNoticesService);

  it('serves the plural noun routes behind a valid token', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, NteNoticesController)).toEqual([JwtAuthGuard]);
    expect(Reflect.getMetadata(PATH_METADATA, NteNoticesController)).toBe('nte-notices');
    expect(
      ['list', 'get', 'create', 'update', 'issue', 'recordRead', 'respond', 'close', 'cancel', 'history'].map((method) =>
        route(NteNoticesController, method),
      ),
    ).toEqual([
      [RequestMethod.GET, '/'],
      [RequestMethod.GET, ':id'],
      [RequestMethod.POST, '/'],
      [RequestMethod.PUT, ':id'],
      [RequestMethod.POST, ':id/issuance'],
      [RequestMethod.POST, ':id/read-receipt'],
      [RequestMethod.POST, ':id/response'],
      [RequestMethod.POST, ':id/closure'],
      [RequestMethod.POST, ':id/cancellation'],
      [RequestMethod.GET, ':id/history'],
    ]);
  });

  it('checks the HR role before any lookup on the HR routes only', () => {
    for (const method of ['create', 'update', 'issue', 'close', 'cancel', 'history']) {
      expect(guardsOf(NteNoticesController, method), method).toEqual([AdminRoleGuard]);
    }
    for (const method of ['list', 'get', 'recordRead', 'respond']) {
      expect(guardsOf(NteNoticesController, method), method).toEqual([]);
    }
  });

  it('answers 200 to an action, as the other action routes do', () => {
    for (const method of ['issue', 'recordRead', 'respond', 'close', 'cancel']) {
      expect(codeOf(NteNoticesController, method), method).toBe(HttpStatus.OK);
    }
  });

  it('parses the body and the query by the shared schemas, and answers 400 to a bad one', async () => {
    await controller.list({ employeeId: EMPLOYEE }, request);
    await controller.create(draft, request);
    await controller.close(ID, {}, request);

    expect(service.list).toHaveBeenCalledWith('user-1', { employeeId: EMPLOYEE });
    expect(service.create).toHaveBeenCalledWith('user-1', expect.objectContaining({ incidentDate: null, incidentReference: null }));
    expect(service.close).toHaveBeenCalledWith('user-1', ID, {});
    expect(() => controller.list({ employeeId: 'x' }, request)).toThrow(BadRequestException);
    expect(() => controller.respond(ID, { explanationText: ' ' }, request)).toThrow(BadRequestException);
    expect(() => controller.cancel(ID, {}, request)).toThrow(BadRequestException);
  });
});

describe('NteEmployeesController', () => {
  it('serves the masterlist to any signed-in role: the service refuses who has no team', async () => {
    const service = { listEmployees: vi.fn() };
    const controller = new NteEmployeesController(service as unknown as NteNoticesService);

    await controller.list(request);

    expect(Reflect.getMetadata(GUARDS_METADATA, NteEmployeesController)).toEqual([JwtAuthGuard]);
    expect(Reflect.getMetadata(PATH_METADATA, NteEmployeesController)).toBe('nte-employees');
    expect(service.listEmployees).toHaveBeenCalledWith('user-1');
  });
});

describe('JournalEntriesController', () => {
  const service = { list: vi.fn(), get: vi.fn(), create: vi.fn() };
  const controller = new JournalEntriesController(service as unknown as JournalEntriesService);

  it('reads and adds entries, with no route to edit or delete one', () => {
    expect(Reflect.getMetadata(PATH_METADATA, JournalEntriesController)).toBe('journal-entries');
    expect(Reflect.getMetadata(GUARDS_METADATA, JournalEntriesController)).toEqual([JwtAuthGuard]);
    expect(['list', 'get', 'create'].map((method) => route(JournalEntriesController, method))).toEqual([
      [RequestMethod.GET, '/'],
      [RequestMethod.GET, ':id'],
      [RequestMethod.POST, '/'],
    ]);
    expect(guardsOf(JournalEntriesController, 'create')).toEqual([AdminRoleGuard]);
    expect(Object.getOwnPropertyNames(JournalEntriesController.prototype).sort()).toEqual(['constructor', 'create', 'get', 'list']);
  });

  it('parses the new entry by the shared schema', async () => {
    const body = { employeeId: EMPLOYEE, entryDate: '2026-12-04', entryType: 'progress', title: 'T', description: 'D' };
    await controller.create(body, request);

    expect(service.create).toHaveBeenCalledWith('user-1', { ...body, cycleId: null });
    expect(() => controller.create({ ...body, description: '' }, request)).toThrow(BadRequestException);
  });
});
