import { Column, Entity, PrimaryColumn } from 'typeorm';
import type { PipOrigin, PipStatus } from '@pms/shared-types';

/** A performance improvement plan and its lifecycle state (PRD section 12). */
@Entity({ name: 'pip_plans', schema: 'pms' })
export class PipPlan {
  @PrimaryColumn({ name: 'plan_id', type: 'uuid' })
  planId: string;

  @Column({ name: 'employee_id', type: 'uuid' })
  employeeId: string;

  @Column({ type: 'text' })
  company: string;

  @Column({ type: 'text' })
  origin: PipOrigin;

  @Column({ type: 'text' })
  state: PipStatus;

  /** Null on a plan written before the 2026-12-03 expand migration. */
  @Column({ type: 'text', nullable: true })
  title: string | null;

  @Column({ name: 'enrollment_reason', type: 'text', nullable: true })
  enrollmentReason: string | null;

  @Column({ name: 'referral_review_required', type: 'boolean', nullable: true })
  isReferralReviewRequired: boolean | null;

  @Column({ name: 'completion_note', type: 'text', nullable: true })
  completionNote: string | null;

  @Column({ name: 'cancel_reason', type: 'text', nullable: true })
  cancelReason: string | null;

  @Column({ name: 'linked_evaluation_snapshot_id', type: 'uuid', nullable: true })
  linkedEvaluationSnapshotId: string | null;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string | null;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt: Date;

  @Column({ name: 'acknowledged_at', type: 'timestamptz', nullable: true })
  acknowledgedAt: Date | null;

  @Column({ name: 'closed_at', type: 'timestamptz', nullable: true })
  closedAt: Date | null;
}
