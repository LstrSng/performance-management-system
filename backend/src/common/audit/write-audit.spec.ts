import { describe, expect, it, vi } from 'vitest';
import type { EntityManager } from 'typeorm';
import { writeAudit } from './write-audit.js';

const entry = {
  entityType: 'nte_notice',
  entityId: '00000000-0000-0000-0000-000000000231',
  action: 'cancelled',
  actorId: '00000000-0000-0000-0000-000000000025',
  beforeJson: { status: 'issued' },
  afterJson: { status: 'cancelled' },
};

function managerThatKeeps() {
  const saved: Record<string, unknown>[] = [];
  const manager = {
    create: vi.fn((_entity: unknown, data: Record<string, unknown>) => ({ ...data })),
    save: vi.fn(async (row: Record<string, unknown>) => saved.push(row)),
  };
  return { manager: manager as unknown as EntityManager, saved };
}

describe('writeAudit', () => {
  it('keeps the reason of a change in its audit row', async () => {
    const { manager, saved } = managerThatKeeps();

    await writeAudit(manager, { ...entry, reason: 'Issued to the wrong employee' });

    expect(saved[0]).toMatchObject({ ...entry, reason: 'Issued to the wrong employee', idempotencyKey: null });
  });

  it('writes no reason when the change has none', async () => {
    const { manager, saved } = managerThatKeeps();

    await writeAudit(manager, entry);

    expect(saved[0]).toMatchObject({ reason: null });
  });
});
