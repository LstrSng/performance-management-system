import type { ReviewSectionDto } from "@pms/shared-types";

/** The answers of a form, by question id, as text. */
export type Values = Readonly<Record<string, string>>;

export const REQUIRED_MESSAGE = "Answer every required question before you submit.";

export const requiredOf = (sections: readonly ReviewSectionDto[]) =>
  sections.flatMap((section) => section.questions).filter((question) => question.isRequired);

/** The required questions with no value, each with its problem. */
export function missingRequired(sections: readonly ReviewSectionDto[], values: Values): Record<string, string> {
  const missing = requiredOf(sections).filter((question) => !values[question.questionId]?.trim());
  return Object.fromEntries(missing.map((question) => [question.questionId, "Answer this question."]));
}

/** True when a value differs from the saved one. Spaces around a text are not a change: the API trims them. */
export function differs(sections: readonly ReviewSectionDto[], values: Values, saved: Values): boolean {
  return sections
    .flatMap((section) => section.questions)
    .some(({ questionId }) => (values[questionId]?.trim() ?? "") !== (saved[questionId]?.trim() ?? ""));
}
