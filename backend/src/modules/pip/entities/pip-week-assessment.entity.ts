import { Column, Entity, PrimaryColumn } from 'typeorm';
import type { PipWeekResult } from '@pms/shared-types';
import { NUMBER_OR_NULL } from './numeric-column.js';

/** Staff assessment of one week: one row per week (Pip-010). */
@Entity({ name: 'pip_week_assessments', schema: 'pms' })
export class PipWeekAssessment {
  @PrimaryColumn({ name: 'assessment_id', type: 'uuid' })
  assessmentId: string;

  @Column({ name: 'week_id', type: 'uuid' })
  weekId: string;

  @Column({ name: 'update_id', type: 'uuid', nullable: true })
  updateId: string | null;

  @Column({ name: 'assessor_id', type: 'uuid' })
  assessorId: string;

  @Column({ type: 'text' })
  outcome: PipWeekResult;

  @Column({ name: 'verified_actual', type: 'numeric', nullable: true, transformer: NUMBER_OR_NULL })
  verifiedActual: number | null;

  @Column({ type: 'text', nullable: true })
  remarks: string | null;

  @Column({ name: 'missed_reason', type: 'text', nullable: true })
  missedReason: string | null;

  @Column({ name: 'assessed_at', type: 'timestamptz' })
  assessedAt: Date;
}
