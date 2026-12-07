import type { ReactNode } from "react";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Trash2Icon } from "lucide-react";

import { RequiredMark } from "@/components/atoms/required-mark";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DELETE_BUTTON_CLASS } from "@/features/review-templates/components/behavioral-card-header";
import { BehavioralMoveButtons } from "@/features/review-templates/components/behavioral-move-buttons";
import { BehavioralQuestionCard } from "@/features/review-templates/components/behavioral-question-card";
import { QuestionSlot, useSortableCard } from "@/features/review-templates/components/behavioral-sortable";
import { BehavioralTitleCard } from "@/features/review-templates/components/behavioral-title-card";
import {
  duplicateQuestion,
  moveItem,
  type BuilderTarget,
  type Question,
  type Section,
} from "@/features/review-templates/services/behavioral-template-state";
import { isAnswerable } from "@/utils/question-count";

interface BehavioralSectionEditorProps {
  section: Section;
  /** Its place in the template, from zero. */
  index: number;
  sectionCount: number;
  onChange: (changes: Partial<Section>) => void;
  onMove: (by: -1 | 1) => void;
  onDelete: () => void;
  /** A card of the section took the focus or a click: the menu adds after it. */
  onChooseCard: (target: BuilderTarget) => void;
  /** The chosen card, when it is in this section: it is outlined. */
  chosen: BuilderTarget | null;
  /** What is wrong with a field of the builder, by its id. */
  errorOf: (fieldId: string) => string | undefined;
}

/** The box of one question card: it moves when dragged by its grip, and is outlined when chosen. */
function SortableQuestion({
  card,
  label,
  isChosen,
  onChoose,
  children,
}: {
  card: BuilderTarget;
  label: string;
  isChosen: boolean;
  onChoose: () => void;
  children: (grip: ReactNode) => ReactNode;
}) {
  const sortable = useSortableCard(card, label);
  return (
    <div
      {...sortable.box}
      data-active={isChosen}
      className={`min-w-0 rounded-pms-card data-[active=true]:*:border-primary ${sortable.boxClass}`}
      onFocusCapture={onChoose}
      onPointerDownCapture={onChoose}
    >
      {children(sortable.grip)}
    </div>
  );
}

/**
 * One section: its own card with the title and the order, then one card for each question.
 * Dragged by its grip, it moves with its questions.
 */
export function BehavioralSectionEditor({
  section,
  index,
  sectionCount,
  onChange,
  onMove,
  onDelete,
  onChooseCard,
  chosen,
  errorOf,
}: BehavioralSectionEditorProps) {
  const sortable = useSortableCard({ sectionId: section.id }, `Reorder section ${index + 1}`);
  const titleId = `section-${section.id}`;
  const titleError = errorOf(titleId);
  const questionsError = errorOf(`questions-${section.id}`);
  // The numbers of the question cards: a title block takes none.
  const numberAt = (position: number) => section.questions.slice(0, position + 1).filter((item) => isAnswerable(item.type)).length;
  const changeQuestion = (id: string, changes: Partial<Question>) =>
    onChange({ questions: section.questions.map((item) => (item.id === id ? { ...item, ...changes } : item)) });

  return (
    <section {...sortable.box} aria-label={`Section ${index + 1}`} className={`grid min-w-0 gap-4 ${sortable.boxClass}`}>
      <div
        data-active={Boolean(chosen) && !chosen?.questionId}
        className="flex min-w-0 flex-wrap items-center gap-3 rounded-pms-card border border-border bg-card p-4 data-[active=true]:border-primary sm:p-6"
        onFocusCapture={() => onChooseCard({ sectionId: section.id })}
        onPointerDownCapture={() => onChooseCard({ sectionId: section.id })}
      >
        {sortable.grip}
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-pms-label">
          {index + 1}
        </span>
        <Field className="min-w-48 flex-1" data-invalid={titleError ? true : undefined}>
          <FieldLabel htmlFor={titleId} className="text-pms-label text-muted-foreground">
            <span>
              Section title <RequiredMark />
            </span>
          </FieldLabel>
          <Input
            id={titleId}
            required
            aria-invalid={Boolean(titleError)}
            aria-describedby={titleError ? `${titleId}-error` : undefined}
            maxLength={300}
            value={section.name}
            placeholder="Enter section title"
            className="min-h-pms-touch rounded-pms-control"
            onChange={(event) => onChange({ name: event.currentTarget.value })}
          />
          {titleError && <FieldError id={`${titleId}-error`}>{titleError}</FieldError>}
        </Field>
        <div className="flex items-center gap-2">
          <BehavioralMoveButtons kind="section" isFirst={index === 0} isLast={index === sectionCount - 1} onMove={onMove} />
          {sectionCount > 1 && (
            <Button
              type="button"
              variant="destructive"
              size="icon"
              className={`min-h-pms-touch min-w-pms-touch ${DELETE_BUTTON_CLASS}`}
              aria-label={`Delete section ${index + 1}`}
              onClick={onDelete}
            >
              <Trash2Icon aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      <SortableContext items={section.questions.map((question) => question.id)} strategy={verticalListSortingStrategy}>
        {section.questions.map((question, questionIndex) => (
          <SortableQuestion
            key={question.id}
            card={{ sectionId: section.id, questionId: question.id }}
            label={isAnswerable(question.type) ? `Reorder question ${numberAt(questionIndex)}` : "Reorder title block"}
            isChosen={chosen?.questionId === question.id}
            onChoose={() => onChooseCard({ sectionId: section.id, questionId: question.id })}
          >
            {(grip) => {
              const card = {
                grip,
                question,
                errorOf,
                isFirst: questionIndex === 0,
                isLast: questionIndex === section.questions.length - 1,
                onChange: (changes: Partial<Question>) => changeQuestion(question.id, changes),
                onMove: (by: -1 | 1) => onChange({ questions: moveItem(section.questions, questionIndex, by) }),
                onDuplicate: () => onChange({ questions: duplicateQuestion(section.questions, question.id) }),
                onDelete: () => onChange({ questions: section.questions.filter((item) => item.id !== question.id) }),
              };
              return isAnswerable(question.type) ? (
                <BehavioralQuestionCard {...card} number={numberAt(questionIndex)} />
              ) : (
                <BehavioralTitleCard {...card} />
              );
            }}
          </SortableQuestion>
        ))}
      </SortableContext>
      {section.questions.length === 0 && <QuestionSlot sectionId={section.id} />}
      {questionsError && (
        // Takes the focus when it is the first problem of a save.
        <FieldError id={`questions-${section.id}`} tabIndex={-1} className="rounded-pms-control">
          {questionsError}
        </FieldError>
      )}
    </section>
  );
}
