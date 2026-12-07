import { z } from "zod";
import { kpiDirectionSchema } from "../domain/kpi-direction.enum.js";
import {
  addDays,
  dateOnlySchema,
  idSchema,
  nonNegativeInputSchema,
  requiredTextSchema,
  storableTextSchema,
} from "../common.js";
import {
  auditEventsRowSchema,
  pipPlansRowSchema,
  pipSourcesRowSchema,
  pipWeekAssessmentsRowSchema,
  pipWeekUpdatesRowSchema,
  pipWeeksRowSchema,
} from "../rows/index.js";

/** A failed indicator that opened the plan. An exclusion is `exclusionReason` on it. */
export const improvementPlanSourceDtoSchema = pipSourcesRowSchema;
export type ImprovementPlanSourceDto = z.infer<
  typeof improvementPlanSourceDtoSchema
>;

/** The employee's weekly update. */
export const improvementWeekSubmissionDtoSchema = pipWeekUpdatesRowSchema;
export type ImprovementWeekSubmissionDto = z.infer<
  typeof improvementWeekSubmissionDtoSchema
>;

/** The manager's weekly assessment. */
export const improvementWeekAssessmentDtoSchema = pipWeekAssessmentsRowSchema;
export type ImprovementWeekAssessmentDto = z.infer<
  typeof improvementWeekAssessmentDtoSchema
>;

/** A week holds at most one update and one assessment (unique by `week_id`). */
export const improvementPlanWeekDtoSchema = pipWeeksRowSchema.extend({
  update: improvementWeekSubmissionDtoSchema.nullable(),
  assessment: improvementWeekAssessmentDtoSchema.nullable(),
});
export type ImprovementPlanWeekDto = z.infer<
  typeof improvementPlanWeekDtoSchema
>;

/** `GET /pip-plans/:id` for HR and the manager: weeks in date order. */
export const improvementPlanDtoSchema = pipPlansRowSchema.extend({
  sources: z.array(improvementPlanSourceDtoSchema),
  weeks: z.array(improvementPlanWeekDtoSchema),
});
export type ImprovementPlanDto = z.infer<typeof improvementPlanDtoSchema>;

/** A plan in the list of its employee: no company and no author. */
export const improvementPlanSummaryForSubjectSchema = pipPlansRowSchema.omit({
  company: true,
  createdBy: true,
});
export type ImprovementPlanSummaryForSubjectDto = z.infer<
  typeof improvementPlanSummaryForSubjectSchema
>;

/** `GET /pip-plans/:id` for the employee of the plan: no company, author, or assessor. */
export const improvementPlanForSubjectSchema =
  improvementPlanSummaryForSubjectSchema.extend({
    sources: z.array(improvementPlanSourceDtoSchema),
    weeks: z.array(
      improvementPlanWeekDtoSchema.extend({
        assessment: improvementWeekAssessmentDtoSchema
          .omit({ assessorId: true })
          .nullable(),
      }),
    ),
  });
export type ImprovementPlanForSubjectDto = z.infer<
  typeof improvementPlanForSubjectSchema
>;

export const improvementPlanHistoryDtoSchema = auditEventsRowSchema;
export type ImprovementPlanHistoryDto = z.infer<
  typeof improvementPlanHistoryDtoSchema
>;

/**
 * Length limits of the PIP texts. The columns are plain `text` with no length CHECK:
 * these limits hold at the API boundary only.
 */
const LABEL_MAX = 200;
const REASON_MAX = 2000;
const DETAIL_MAX = 4000;

/** Required text that PostgreSQL can store. */
const storedText = (max: number) =>
  requiredTextSchema.max(max).pipe(storableTextSchema);

/** Optional text that PostgreSQL can store. An absent value is null. */
const optionalText = (max: number) =>
  z.string().trim().max(max).pipe(storableTextSchema).nullable().default(null);

/** A plan week lasts 7 days: the end date is the start date plus 6. */
export const planWeekRequestSchema = z
  .object({
    focus: storedText(LABEL_MAX),
    goalDescription: storedText(DETAIL_MAX),
    actions: optionalText(DETAIL_MAX),
    support: optionalText(DETAIL_MAX),
    /** Required: the server derives the week outcome from it (Pip-010). */
    targetValue: nonNegativeInputSchema,
    unit: storedText(LABEL_MAX),
    direction: kpiDirectionSchema,
    startDate: dateOnlySchema,
    endDate: dateOnlySchema,
    sourceId: idSchema.nullable().default(null),
    followUpOfWeekId: idSchema.nullable().default(null),
    followUpReason: optionalText(REASON_MAX),
  })
  .refine((week) => week.endDate === addDays(week.startDate, 6), {
    message: "A plan week must run for exactly 7 days.",
    path: ["endDate"],
  })
  // Pip-011: a follow-up week says why it is needed.
  .refine((week) => !week.followUpOfWeekId || Boolean(week.followUpReason), {
    message: "Explain why this follow-up week is needed.",
    path: ["followUpReason"],
  });
export type PlanWeekRequestDto = z.infer<typeof planWeekRequestSchema>;

/**
 * Pip-003: a manual plan names a title and a reason, and may link a released result.
 * Weeks are planned afterwards, one request each.
 */
export const createManualPlanRequestSchema = z.object({
  employeeId: idSchema,
  title: storedText(LABEL_MAX),
  enrollmentReason: storedText(REASON_MAX),
  linkedEvaluationSnapshotId: idSchema.nullable().default(null),
});
export type CreateManualPlanRequestDto = z.infer<
  typeof createManualPlanRequestSchema
>;

/** "Exclude Failed Indicator?" The source is in the path: `POST /pip-sources/:id/exclusion`. */
export const excludeIndicatorRequestSchema = z.object({
  exclusionReason: storedText(REASON_MAX),
});
export type ExcludeIndicatorRequestDto = z.infer<
  typeof excludeIndicatorRequestSchema
>;

/**
 * The employee's weekly progress (Pip-009). `isFinal: false` saves a draft during the
 * week; `isFinal: true` submits it on or after the week end. The server checks the dates.
 */
export const planWeekProgressRequestSchema = z.object({
  progressActual: nonNegativeInputSchema,
  remarks: storedText(REASON_MAX),
  isFinal: z.boolean(),
});
export type PlanWeekProgressRequestDto = z.infer<
  typeof planWeekProgressRequestSchema
>;

/** Staff return a submitted update for correction, with a reason (Pip-009). */
export const returnPlanWeekRequestSchema = z.object({
  returnedReason: storedText(REASON_MAX),
});
export type ReturnPlanWeekRequestDto = z.infer<
  typeof returnPlanWeekRequestSchema
>;

/**
 * Staff weekly assessment (Pip-010). The server derives the outcome: missed when no
 * update was submitted, else met or not met from the verified actual against the target.
 * A verified actual is always required; a missing value is never read as zero.
 * The server requires `missedReason` when no update was submitted.
 */
export const assessPlanWeekRequestSchema = z.object({
  verifiedActual: nonNegativeInputSchema,
  remarks: storedText(REASON_MAX),
  missedReason: optionalText(REASON_MAX),
});
export type AssessPlanWeekRequestDto = z.infer<
  typeof assessPlanWeekRequestSchema
>;

/** The outcome follows the latest assessed week of each chain (Pip-011, Pip-012). */
export const closePlanRequestSchema = z.object({
  completionNote: storedText(REASON_MAX),
});
export type ClosePlanRequestDto = z.infer<typeof closePlanRequestSchema>;

export const cancelPlanRequestSchema = z.object({
  cancelReason: storedText(REASON_MAX),
});
export type CancelPlanRequestDto = z.infer<typeof cancelPlanRequestSchema>;
