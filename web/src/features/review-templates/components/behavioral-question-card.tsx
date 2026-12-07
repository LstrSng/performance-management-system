import { BEHAVIORAL_QUESTION_TYPES } from "@pms/shared-types";

import { RequiredMark } from "@/components/atoms/required-mark";
import { FormSelect } from "@/components/molecules/form-select";
import { QuestionChip } from "@/components/molecules/question-chip";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BEHAVIORAL_QUESTION_TYPE_LABELS } from "@/constants/domain-labels";
import { BehavioralCardHeader, type BehavioralCardActions } from "@/features/review-templates/components/behavioral-card-header";
import { BehavioralChoiceInputs } from "@/features/review-templates/components/behavioral-choice-inputs";
import { BehavioralScaleStrip } from "@/features/review-templates/components/behavioral-scale-strip";
import { DEFAULT_CHOICES, hasChoices, type Question } from "@/features/review-templates/services/behavioral-template-state";
import { isAnswerable } from "@/utils/question-count";

// A title block is its own card, added from the menu: a question cannot turn into one.
const QUESTION_TYPES = BEHAVIORAL_QUESTION_TYPES.filter(isAnswerable).map((value) => ({
  value,
  label: BEHAVIORAL_QUESTION_TYPE_LABELS[value],
}));

interface BehavioralQuestionCardProps extends BehavioralCardActions {
  question: Question;
  /** Its number in the section, from one. A title block takes none. */
  number: number;
  onChange: (changes: Partial<Question>) => void;
  errorOf: (fieldId: string) => string | undefined;
}

/** One question of a section: its title, description, type, whether it is required, and its answer options. */
export function BehavioralQuestionCard({ question, number, onChange, errorOf, ...actions }: BehavioralQuestionCardProps) {
  const titleId = `question-${question.id}`;
  const titleError = errorOf(titleId);
  return (
    <div className="grid min-w-0 gap-4 rounded-pms-card border border-border bg-card p-4 sm:p-6">
      <BehavioralCardHeader kind="question" name={`question ${number}`} {...actions}>
        <QuestionChip number={number} />
      </BehavioralCardHeader>
      <Field data-invalid={titleError ? true : undefined}>
        <FieldLabel htmlFor={titleId}>
          <span>
            Question Title <RequiredMark />
          </span>
        </FieldLabel>
        <Input
          id={titleId}
          required
          aria-invalid={Boolean(titleError)}
          aria-describedby={titleError ? `${titleId}-error` : undefined}
          maxLength={2000}
          placeholder="Enter question title"
          value={question.title}
          className="min-h-pms-touch rounded-pms-control"
          onChange={(event) => onChange({ title: event.currentTarget.value })}
        />
        {titleError && <FieldError id={`${titleId}-error`}>{titleError}</FieldError>}
      </Field>
      <Field>
        <FieldLabel htmlFor={`description-${question.id}`}>Description</FieldLabel>
        <Textarea
          id={`description-${question.id}`}
          aria-label="Question description"
          rows={2}
          maxLength={2000}
          placeholder="Enter description"
          value={question.description}
          onChange={(event) => onChange({ description: event.currentTarget.value })}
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
                // A question that starts to list options gets two, like the legacy builder.
                ...(hasChoices(type) && question.choices.length === 0 ? { choices: [...DEFAULT_CHOICES] } : {}),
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
      {question.type === "rating_scale" && (
        <div className="grid gap-2">
          <p className="text-pms-label">Scale Preview</p>
          <BehavioralScaleStrip />
        </div>
      )}
      {hasChoices(question.type) && (
        <BehavioralChoiceInputs question={question} error={errorOf(`choice-${question.id}-0`)} onChange={onChange} />
      )}
    </div>
  );
}
