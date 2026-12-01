import { Column, Entity, PrimaryColumn } from 'typeorm';

/** One in-app message to an employee. Only the issue of a notice writes one here; no screen reads it yet (D7). */
@Entity({ name: 'notifications', schema: 'pms' })
export class Notification {
  @PrimaryColumn({ name: 'notification_id', type: 'uuid' })
  notificationId: string;

  @Column({ name: 'recipient_id', type: 'uuid' })
  recipientId: string;

  @Column({ name: 'source_type', type: 'text' })
  sourceType: 'assignment' | 'nte' | 'pip';

  @Column({ name: 'source_id', type: 'uuid' })
  sourceId: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ name: 'read_at', type: 'timestamptz', nullable: true })
  readAt: Date | null;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt: Date;
}
