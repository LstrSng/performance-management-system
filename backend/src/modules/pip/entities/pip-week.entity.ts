import { Column, Entity, PrimaryColumn } from 'typeorm';
import type { PipWeekStatus } from '@pms/shared-types';
import { NUMBER_OR_NULL } from './numeric-column.js';

/** A seven-day section of a plan, or a follow-up of one (Pip-006, Pip-011). */
@Entity({ name: 'pip_weeks', schema: 'pms' })
export class PipWeek {
  @PrimaryColumn({ name: 'week_id', type: 'uuid' })
  weekId: string;

  @Column({ name: 'plan_id', type: 'uuid' })
  planId: string;

  @Column({ name: 'source_id', type: 'uuid', nullable: true })
  sourceId: string | null;

  @Column({ type: 'text', nullable: true })
  focus: string | null;

  @Column({ name: 'goal_description', type: 'text', nullable: true })
  goalDescription: string | null;

  @Column({ type: 'text', nullable: true })
  actions: string | null;

  @Column({ type: 'text', nullable: true })
  support: string | null;

  @Column({ name: 'target_value', type: 'numeric', nullable: true, transformer: NUMBER_OR_NULL })
  targetValue: number | null;

  @Column({ type: 'text', nullable: true })
  unit: string | null;

  @Column({ type: 'text', nullable: true })
  direction: string | null;

  /** A calendar date, "YYYY-MM-DD". */
  @Column({ name: 'start_date', type: 'date' })
  startDate: string;

  /** A calendar date, "YYYY-MM-DD", inclusive. */
  @Column({ name: 'end_date', type: 'date' })
  endDate: string;

  @Column({ type: 'text' })
  status: PipWeekStatus;

  @Column({ name: 'follow_up_of_week_id', type: 'uuid', nullable: true })
  followUpOfWeekId: string | null;

  @Column({ name: 'follow_up_reason', type: 'text', nullable: true })
  followUpReason: string | null;

  @Column({ name: 'assessment_reason_missed', type: 'text', nullable: true })
  assessmentReasonMissed: string | null;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt: Date;

  @Column({ name: 'updated_at', type: 'timestamptz', default: () => 'now()' })
  updatedAt: Date;
}
