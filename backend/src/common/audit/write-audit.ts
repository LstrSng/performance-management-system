import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import { AuditEvent } from '../entities/audit-event.entity.js';

/** A change, and the reason that a cancel or an exception gives (PRD 11.7). */
type AuditEntry = Pick<AuditEvent, 'entityType' | 'entityId' | 'action' | 'actorId' | 'beforeJson' | 'afterJson'> &
  Partial<Pick<AuditEvent, 'reason'>>;

/** Appends one audit row through the transaction of the change, so both stand or fall together. */
export async function writeAudit(manager: EntityManager, entry: AuditEntry): Promise<void> {
  await manager.save(manager.create(AuditEvent, { eventId: randomUUID(), reason: null, idempotencyKey: null, ...entry }));
}
