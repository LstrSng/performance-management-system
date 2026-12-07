import type { BuilderTarget } from "@/features/review-templates/services/behavioral-template-state";
import { isAnswerable } from "@/utils/question-count";

/** Where a dragged card can land: a card, or the slot of a section that has no question. */
export type DropTarget = BuilderTarget & { isSlot?: boolean };

/** A card lands on its own kind only: a section on a section, a question on a question or a slot. */
export function canDrop(from: BuilderTarget, to: DropTarget): boolean {
  if (from.questionId) return Boolean(to.questionId || to.isSlot);
  return !to.questionId && !to.isSlot;
}

/** A card by its place, for the words a screen reader hears: an id says nothing. */
export function cardName(sections: readonly { id: string; questions: readonly { id: string; type?: string }[] }[], card: DropTarget): string {
  const index = sections.findIndex((section) => section.id === card.sectionId);
  const place = `section ${index + 1}`;
  if (!card.questionId) return place;
  const questions = sections[index]?.questions ?? [];
  const position = questions.findIndex((question) => question.id === card.questionId);
  if (!isAnswerable(questions[position]?.type ?? "")) return `title block of ${place}`;
  // The number on the card: a title block takes none.
  const number = questions.slice(0, position + 1).filter((question) => isAnswerable(question.type ?? "")).length;
  return `question ${number} of ${place}`;
}
