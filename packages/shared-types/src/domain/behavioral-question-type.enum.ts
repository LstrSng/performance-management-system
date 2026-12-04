import { z } from "zod";

/**
 * Source: CHECK on pms.behavioral_questions.question_type in packages/database/schema.sql.
 */
export const BEHAVIORAL_QUESTION_TYPES = [
  "rating_scale",
  "short_answer",
  "paragraph",
  "multiple_choice",
  "multi_select",
  "dropdown",
  "title_description",
] as const;

/** The types that list options to choose from. */
export const BEHAVIORAL_CHOICE_QUESTION_TYPES: readonly string[] = [
  "multiple_choice",
  "multi_select",
  "dropdown",
];

export const behavioralQuestionTypeSchema = z.enum(BEHAVIORAL_QUESTION_TYPES);
export type BehavioralQuestionType = z.infer<
  typeof behavioralQuestionTypeSchema
>;
