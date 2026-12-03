import { Column, Entity, PrimaryColumn } from 'typeorm';
import { NUMBER_OR_NULL } from './numeric-column.js';

/** One failed indicator of one cycle that a plan covers. Its evidence is frozen (Pip-005). */
@Entity({ name: 'pip_sources', schema: 'pms' })
export class PipSource {
  @PrimaryColumn({ name: 'source_id', type: 'uuid' })
  sourceId: string;

  @Column({ name: 'plan_id', type: 'uuid' })
  planId: string;

  @Column({ name: 'cycle_id', type: 'uuid' })
  cycleId: string;

  @Column({ name: 'indicator_id', type: 'uuid' })
  indicatorId: string;

  @Column({ name: 'frozen_actual', type: 'numeric', nullable: true, transformer: NUMBER_OR_NULL })
  frozenActual: number | null;

  @Column({ name: 'frozen_target', type: 'numeric', nullable: true, transformer: NUMBER_OR_NULL })
  frozenTarget: number | null;

  @Column({ type: 'text', nullable: true })
  direction: string | null;

  @Column({ type: 'text', nullable: true })
  unit: string | null;

  @Column({ type: 'numeric', nullable: true, transformer: NUMBER_OR_NULL })
  score: number | null;

  @Column({ name: 'matrix_criteria_json', type: 'jsonb', nullable: true })
  matrixCriteriaJson: unknown;

  @Column({ name: 'covered_by_week_id', type: 'uuid', nullable: true })
  coveredByWeekId: string | null;

  @Column({ name: 'exclusion_reason', type: 'text', nullable: true })
  exclusionReason: string | null;

  @Column({ name: 'referral_reviewed', type: 'boolean', default: false })
  isReferralReviewed: boolean;
}
