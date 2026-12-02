import { PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { BehavioralMoveButtons } from "@/features/review-templates/components/behavioral-move-buttons";
import { BehavioralQuestionCard } from "@/features/review-templates/components/behavioral-question-card";
import {
  duplicateQuestion,
  moveItem,
  newQuestion,
  type Section,
} from "@/features/review-templates/services/behavioral-template-state";

interface BehavioralSectionEditorProps {
  section: Section;
  /** Its place in the template, from zero. */
  index: number;
  sectionCount: number;
  onChange: (changes: Partial<Section>) => void;
  onMove: (by: -1 | 1) => void;
  onDelete: () => void;
}

/** One section: its title, its order, and its questions, with a way to add one. */
export function BehavioralSectionEditor({
  section,
  index,
  sectionCount,
  onChange,
  onMove,
  onDelete,
}: BehavioralSectionEditorProps) {
  return (
    <section aria-label={`Section ${index + 1}`} className="grid min-w-0 gap-3">
      <div className="flex min-w-0 items-end gap-3 rounded-pms-card bg-muted p-3">
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-full bg-card text-pms-label"
        >
          {index + 1}
        </span>
        <Field className="min-w-0 flex-1">
          <FieldLabel htmlFor={`section-${section.id}`} className="text-pms-label text-muted-foreground">
            Section title
          </FieldLabel>
          <Input
            id={`section-${section.id}`}
            maxLength={300}
            value={section.name}
            placeholder="e.g. Job Performance"
            className="min-h-pms-touch rounded-pms-control"
            onChange={(event) => onChange({ name: event.currentTarget.value })}
          />
        </Field>
        <BehavioralMoveButtons
          kind="section"
          isFirst={index === 0}
          isLast={index === sectionCount - 1}
          onMove={onMove}
        />
        {sectionCount > 1 && (
          <Button
            type="button"
            variant="outline"
            className="min-h-pms-touch"
            aria-label={`Delete section ${index + 1}`}
            onClick={onDelete}
          >
            Delete
          </Button>
        )}
      </div>

      {section.questions.map((question, questionIndex) => (
        <BehavioralQuestionCard
          key={question.id}
          question={question}
          index={questionIndex}
          isFirst={questionIndex === 0}
          isLast={questionIndex === section.questions.length - 1}
          onChange={(changes) =>
            onChange({
              questions: section.questions.map((item) => (item.id === question.id ? { ...item, ...changes } : item)),
            })
          }
          onMove={(by) => onChange({ questions: moveItem(section.questions, questionIndex, by) })}
          onDuplicate={() => onChange({ questions: duplicateQuestion(section.questions, question.id) })}
          onDelete={() =>
            onChange({
              questions: section.questions.filter((item) => item.id !== question.id),
            })
          }
        />
      ))}

      <Button
        type="button"
        variant="outline"
        className="min-h-pms-touch w-full border-dashed"
        onClick={() => onChange({ questions: [...section.questions, newQuestion()] })}
      >
        <PlusIcon aria-hidden="true" data-icon="inline-start" />
        Add question to section
      </Button>
    </section>
  );
}
