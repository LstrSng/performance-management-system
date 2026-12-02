import { PlusIcon, XIcon } from "lucide-react";
import { BEHAVIORAL_QUESTION_TYPES } from "@pms/shared-types";

import { FormSelect } from "@/components/molecules/form-select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { BEHAVIORAL_QUESTION_TYPE_LABELS } from "@/constants/domain-labels";
import { BehavioralMoveButtons } from "@/features/review-templates/components/behavioral-move-buttons";
import { BehavioralScaleStrip } from "@/features/review-templates/components/behavioral-scale-strip";
import {
  DEFAULT_CHOICES,
  type Question,
} from "@/features/review-templates/services/behavioral-template-state";

const QUESTION_TYPES = BEHAVIORAL_QUESTION_TYPES.map((value) => ({
  value,
  label: BEHAVIORAL_QUESTION_TYPE_LABELS[value],
}));

interface BehavioralQuestionCardProps {
  question: Question;
  /** Its place in the section, from zero. */
  index: number;
  isFirst: boolean;
  isLast: boolean;
  onChange: (changes: Partial<Question>) => void;
  onMove: (by: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

/** One question of a section: its title, type, whether it is required, and its answer options. */
export function BehavioralQuestionCard({
  question,
  index,
  isFirst,
  isLast,
  onChange,
  onMove,
  onDuplicate,
  onDelete,
}: BehavioralQuestionCardProps) {
  return (
    <div className="grid min-w-0 gap-4 rounded-pms-card border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-pms-label font-semibold uppercase text-muted-foreground">
          Question {index + 1}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <BehavioralMoveButtons kind="question" isFirst={isFirst} isLast={isLast} onMove={onMove} />
          <Button
            type="button"
            variant="outline"
            className="min-h-pms-touch"
            aria-label={`Duplicate question ${index + 1}`}
            onClick={onDuplicate}
          >
            Duplicate
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-pms-touch"
            aria-label={`Delete question ${index + 1}`}
            onClick={onDelete}
          >
            Delete
          </Button>
        </div>
      </div>
      <Field>
        <FieldLabel htmlFor={`question-${question.id}`}>Question Title *</FieldLabel>
        <Input
          id={`question-${question.id}`}
          required
          maxLength={2000}
          placeholder="Ask about a specific behavior or outcome…"
          value={question.title}
          className="min-h-pms-touch rounded-pms-control"
          onChange={(event) => onChange({ title: event.currentTarget.value })}
        />
      </Field>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-48 flex-1">
          <FormSelect
            label="Question Type"
            value={question.type}
            options={QUESTION_TYPES}
            onChange={(type) =>
              onChange({
                type,
                // A new multiple choice question starts with two options, like the legacy builder.
                ...(type === "multiple_choice" && question.choices.length === 0
                  ? { choices: [...DEFAULT_CHOICES] }
                  : {}),
              })
            }
          />
        </div>
        <div className="flex flex-wrap items-center gap-4 pb-2">
          <label className="flex items-center gap-2 text-pms-label">
            <Checkbox
              aria-label="Required"
              checked={question.required}
              onCheckedChange={(required) => onChange({ required: required === true })}
            />
            Required
          </label>
          {question.type === "rating_scale" && (
            <label className="flex items-center gap-2 text-pms-label">
              <Checkbox
                aria-label="Allow Not Observed"
                checked={question.notObserved}
                onCheckedChange={(notObserved) => onChange({ notObserved: notObserved === true })}
              />
              Allow Not Observed
            </label>
          )}
        </div>
      </div>
      {question.type === "rating_scale" && <BehavioralScaleStrip />}
      {question.type === "multiple_choice" && (
        <div className="grid gap-2">
          {question.choices.map((choice, choiceIndex) => (
            <div key={choiceIndex} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-3 shrink-0 rounded-full border border-muted-foreground" />
              <Input
                id={`choice-${question.id}-${choiceIndex}`}
                aria-label={`Option ${choiceIndex + 1}`}
                placeholder={`Option ${choiceIndex + 1}`}
                maxLength={200}
                value={choice}
                className="min-h-pms-touch max-w-xs rounded-pms-control"
                onChange={(event) =>
                  onChange({
                    choices: question.choices.map((item, at) =>
                      at === choiceIndex ? event.currentTarget.value : item,
                    ),
                  })
                }
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="min-h-pms-touch min-w-pms-touch"
                aria-label={`Remove option ${choiceIndex + 1}`}
                onClick={() =>
                  onChange({
                    choices: question.choices.filter((_, at) => at !== choiceIndex),
                  })
                }
              >
                <XIcon aria-hidden="true" />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="ghost"
            className="min-h-pms-touch justify-self-start text-primary"
            onClick={() => onChange({ choices: [...question.choices, ""] })}
          >
            <PlusIcon aria-hidden="true" data-icon="inline-start" />
            Add answer option
          </Button>
        </div>
      )}
    </div>
  );
}
