import type { ErrorSummaryItem } from "@/components/molecules/error-summary";
import type { BehavioralTemplate } from "@/features/review-templates/services/behavioral-template-state";

export const NAME_ID = "template-name";

export function choiceList(choices: readonly string[]): string[] {
  return choices.map((choice) => choice.trim()).filter(Boolean);
}

/** Every problem of a template, in page order. The API checks the same rules again. */
export function findErrors(template: BehavioralTemplate): ErrorSummaryItem[] {
  const errors: ErrorSummaryItem[] = [];
  if (!template.name.trim()) {
    errors.push({ fieldId: NAME_ID, message: "Enter a template name." });
  }
  if (!template.sections.length) {
    errors.push({ fieldId: NAME_ID, message: "Add a section and at least one question." });
  }
  for (const [index, section] of template.sections.entries()) {
    const label = section.name.trim() || `section ${index + 1}`;
    if (!section.name.trim()) {
      errors.push({ fieldId: `section-${section.id}`, message: `Section ${index + 1}: enter a title.` });
    }
    if (!section.questions.length) {
      errors.push({ fieldId: `section-${section.id}`, message: `Add at least one question to ${label}.` });
    }
    for (const question of section.questions) {
      if (!question.title.trim()) {
        errors.push({
          fieldId: `question-${question.id}`,
          message: `Enter a title for every question in ${label}.`,
        });
      }
      if (question.type === "multiple_choice") {
        const name = question.title.trim() || "A multiple choice question";
        const labels = choiceList(question.choices).map((choice) => choice.toLowerCase());
        if (labels.length !== question.choices.length) {
          errors.push({
            fieldId: `choice-${question.id}-0`,
            message: `${name}: fill in or remove the empty option.`,
          });
        }
        if (labels.length < 2 || new Set(labels).size !== labels.length) {
          errors.push({
            fieldId: `choice-${question.id}-0`,
            message: `${name}: enter at least two different options.`,
          });
        }
      }
    }
  }
  return errors;
}
