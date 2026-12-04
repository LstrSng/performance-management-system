import type { ErrorSummaryItem } from "@/components/molecules/error-summary";
import { hasChoices, type BehavioralTemplate } from "@/features/review-templates/services/behavioral-template-state";
import { isAnswerable } from "@/utils/question-count";

export const NAME_ID = "template-name";

export function choiceList(choices: readonly string[]): string[] {
  return choices.map((choice) => choice.trim()).filter(Boolean);
}

/** The id of the builder form: a problem under it belongs to no single field. */
export const FORM_ID = "behavioral-template-form";

/** Every problem of a template, in page order, each by the field it belongs to. The API checks the same rules again. */
export function findErrors(template: BehavioralTemplate): ErrorSummaryItem[] {
  const errors: ErrorSummaryItem[] = [];
  const add = (fieldId: string, message: string) => errors.push({ fieldId, message });

  if (!template.name.trim()) add(NAME_ID, "Enter a template name.");
  if (!template.sections.length) add(FORM_ID, "Add a section and at least one question.");
  for (const section of template.sections) {
    if (!section.name.trim()) add(`section-${section.id}`, "Enter a section title.");
    if (!section.questions.some((question) => isAnswerable(question.type))) {
      add(`questions-${section.id}`, "Add at least one question to this section.");
    }
    for (const question of section.questions) {
      if (!question.title.trim()) {
        add(`question-${question.id}`, isAnswerable(question.type) ? "Enter a question title." : "Enter a title.");
      }
      if (hasChoices(question.type)) {
        const labels = choiceList(question.choices).map((choice) => choice.toLowerCase());
        if (labels.length !== question.choices.length) add(`choice-${question.id}-0`, "Fill in or remove the empty option.");
        if (labels.length < 2 || new Set(labels).size !== labels.length) {
          add(`choice-${question.id}-0`, "Enter at least two different options.");
        }
      }
    }
  }
  return errors;
}
