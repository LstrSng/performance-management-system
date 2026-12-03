import { Column, Entity, PrimaryColumn } from 'typeorm';
import type { PipWeekUpdateStatus } from '@pms/shared-types';
import { NUMBER_OR_NULL } from './numeric-column.js';

/** The employee's progress on one week: one row per week (Pip-009). */
@Entity({ name: 'pip_week_updates', schema: 'pms' })
export class PipWeekUpdate {
  @PrimaryColumn({ name: 'update_id', type: 'uuid' })
  updateId: string;

  @Column({ name: 'week_id', type: 'uuid' })
  weekId: string;

  @Column({ name: 'employee_id', type: 'uuid' })
  employeeId: string;

  @Column({ type: 'text' })
  status: PipWeekUpdateStatus;

  @Column({ name: 'progress_actual', type: 'numeric', nullable: true, transformer: NUMBER_OR_NULL })
  progressActual: number | null;

  @Column({ type: 'text', nullable: true })
  remarks: string | null;

  @Column({ name: 'returned_reason', type: 'text', nullable: true })
  returnedReason: string | null;

  @Column({ name: 'submitted_at', type: 'timestamptz', nullable: true })
  submittedAt: Date | null;

  @Column({ name: 'updated_at', type: 'timestamptz', nullable: true })
  updatedAt: Date | null;
}
