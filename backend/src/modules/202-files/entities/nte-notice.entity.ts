import type { NteStatus } from '@pms/shared-types';
import { Column, Entity, PrimaryColumn } from 'typeorm';

/** One notice to explain (PRD 11.3). The service changes its status under a row lock. */
@Entity({ name: 'nte_notices', schema: 'pms' })
export class NteNotice {
  @PrimaryColumn({ name: 'notice_id', type: 'uuid' })
  noticeId: string;

  @Column({ name: 'employee_id', type: 'uuid' })
  employeeId: string;

  @Column({ type: 'text' })
  company: string;

  @Column({ type: 'text' })
  category: string;

  @Column({ type: 'text' })
  subject: string;

  @Column({ type: 'text' })
  body: string;

  /** A calendar date, "YYYY-MM-DD". */
  @Column({ name: 'explanation_deadline', type: 'date' })
  explanationDeadline: string;

  @Column({ name: 'incident_date', type: 'date', nullable: true })
  incidentDate: string | null;

  @Column({ name: 'incident_reference', type: 'text', nullable: true })
  incidentReference: string | null;

  @Column({ type: 'text' })
  status: NteStatus;

  @Column({ name: 'explanation_text', type: 'text', nullable: true })
  explanationText: string | null;

  @Column({ name: 'explanation_submitted_at', type: 'timestamptz', nullable: true })
  explanationSubmittedAt: Date | null;

  @Column({ name: 'early_close_reason', type: 'text', nullable: true })
  earlyCloseReason: string | null;

  @Column({ name: 'cancel_reason', type: 'text', nullable: true })
  cancelReason: string | null;

  @Column({ name: 'issued_by', type: 'uuid', nullable: true })
  issuedBy: string | null;

  @Column({ name: 'issued_at', type: 'timestamptz', nullable: true })
  issuedAt: Date | null;

  @Column({ name: 'closed_by', type: 'uuid', nullable: true })
  closedBy: string | null;

  @Column({ name: 'closed_at', type: 'timestamptz', nullable: true })
  closedAt: Date | null;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt: Date;

  /** TypeORM does not set it on a save: the service sets it on every change. */
  @Column({ name: 'updated_at', type: 'timestamptz', default: () => 'now()' })
  updatedAt: Date;
}
