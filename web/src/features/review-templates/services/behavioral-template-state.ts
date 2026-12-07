import {
  BEHAVIORAL_CHOICE_QUESTION_TYPES,
  type BehavioralQuestionType,
  type BehavioralReviewType,
  type BehavioralTemplateCategory,
} from "@pms/shared-types";

import { isAnswerable } from "@/utils/question-count";

export interface Question {
  id: string;
  title: string;
  /** The words under the title. Empty for none. */
  description: string;
  type: BehavioralQuestionType;
  /** For a type that lists options: one entry per answer option, in order. */
  choices: string[];
  required: boolean;
  /** Read for a rating scale question only. */
  notObserved: boolean;
}

export interface Section {
  id: string;
  name: string;
  questions: Question[];
}

export interface BehavioralTemplate {
  name: string;
  description: string;
  category: BehavioralTemplateCategory;
  reviewType: BehavioralReviewType;
  sections: Section[];
}

/** True for a type that lists options to choose from. */
export const hasChoices = (type: BehavioralQuestionType) => BEHAVIORAL_CHOICE_QUESTION_TYPES.includes(type);

/** A new question of a type. Without one it is a rating question: the legacy builder starts with one. */
export function newQuestion(type: BehavioralQuestionType = "rating_scale"): Question {
  return {
    id: crypto.randomUUID(),
    title: "",
    description: "",
    type,
    choices: hasChoices(type) ? [...DEFAULT_CHOICES] : [],
    required: isAnswerable(type),
    notObserved: false,
  };
}

export function newSection(): Section {
  return { id: crypto.randomUUID(), name: "", questions: [newQuestion()] };
}

/**
 * An empty builder: no name, one section with one question, and the first category and review type.
 * The ids are fixed: the server and the browser both render this template, and random ids make
 * their HTML differ (a hydration mismatch). Sections and questions added later get random ids,
 * because they are made in the browser only.
 */
export function newBehavioralTemplate(): BehavioralTemplate {
  return {
    name: "",
    description: "",
    category: "general_performance",
    reviewType: "self",
    sections: [{ ...newSection(), id: "section-1", questions: [{ ...newQuestion(), id: "question-1" }] }],
  };
}

/** The list with the item at `index` moved by `by` places. A move past either end changes nothing. */
export function moveItem<Item>(list: readonly Item[], index: number, by: -1 | 1): Item[] {
  const target = index + by;
  if (index < 0 || index >= list.length || target < 0 || target >= list.length) {
    return [...list];
  }
  const moved = [...list];
  [moved[index], moved[target]] = [moved[target]!, moved[index]!];
  return moved;
}

/** Two empty options when a question becomes multiple choice: the inputs show "Option 1" and "Option 2" as placeholders only. */
export const DEFAULT_CHOICES = ["", ""] as const;
/** The card that had the focus last: a question, or the section itself when it has no question id. */
export interface BuilderTarget {
  sectionId: string;
  questionId?: string;
}

/**
 * The sections with a new question of `type`: after the card of `target` (first in the section for
 * the section card), or at the end of the last section when the target is gone or unknown.
 */
export function addQuestion(sections: readonly Section[], target: BuilderTarget | null, type: BehavioralQuestionType) {
  const question = newQuestion(type);
  const found = sections.find((section) => section.id === target?.sectionId);
  const section = found ?? sections.at(-1);
  if (!section) return { id: question.id, sections: [{ ...newSection(), questions: [question] }] };

  const after = section.questions.findIndex((item) => item.id === target?.questionId);
  const at = found ? after + 1 : section.questions.length;
  const questions = section.questions.toSpliced(at, 0, question);
  return { id: question.id, sections: sections.map((item) => (item.id === section.id ? { ...item, questions } : item)) };
}

/** The sections with a new one: after the section of `target`, or at the end. */
export function addSection(sections: readonly Section[], target: BuilderTarget | null) {
  const section = newSection();
  const index = sections.findIndex((item) => item.id === target?.sectionId);
  return { id: section.id, sections: sections.toSpliced(index < 0 ? sections.length : index + 1, 0, section) };
}

/**
 * The sections after the card `from` is dropped on the card `to`, of the same kind. A section takes
 * the place of the other. A question takes the place of the question it lands on, in any section; a
 * `to` with no question is the slot of a section that has none. The same list comes back when
 * nothing moves.
 */
export function moveCard(sections: Section[], from: BuilderTarget, to: BuilderTarget): Section[] {
  const source = sections.find((section) => section.id === from.sectionId);
  const goal = sections.find((section) => section.id === to.sectionId);
  if (!source || !goal) return sections;

  if (!from.questionId) {
    if (to.questionId || source === goal) return sections;
    return sections.toSpliced(sections.indexOf(source), 1).toSpliced(sections.indexOf(goal), 0, source);
  }

  const question = source.questions.find((item) => item.id === from.questionId);
  const slot = goal.questions.length === 0 ? 0 : -1;
  const at = to.questionId ? goal.questions.findIndex((item) => item.id === to.questionId) : slot;
  if (!question || at < 0 || from.questionId === to.questionId) return sections;
  return sections.map((section) => {
    if (section !== source && section !== goal) return section;
    const rest = section.questions.filter((item) => item !== question);
    return { ...section, questions: section === goal ? rest.toSpliced(at, 0, question) : rest };
  });
}

/** The questions with a copy of the question `id`, with a new id, right after it. */
export function duplicateQuestion(questions: readonly Question[], id: string): Question[] {
  const index = questions.findIndex((question) => question.id === id);
  if (index < 0) return [...questions];
  const copy = { ...questions[index]!, id: crypto.randomUUID(), choices: [...questions[index]!.choices] };
  return [...questions.slice(0, index + 1), copy, ...questions.slice(index + 1)];
}
