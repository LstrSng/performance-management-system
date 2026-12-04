import { REVIEW_TEXT_MAX_LENGTH, type ReviewQuestionDto } from "@pms/shared-types";
import { useId } from "react";

import { RequiredMark } from "@/components/atoms/required-mark";
import { FormSelect } from "@/components/molecules/form-select";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NOT_OBSERVED_LABEL, RATING_LABELS } from "@/constants/domain-labels";
import { MultiSelectField } from "@/features/evaluations/components/multi-select-field";
import { RatingField, type Choice } from "@/features/evaluations/components/rating-field";
import { NOT_OBSERVED } from "@/features/evaluations/services/assessment-request";

/** Clears an optional choice: a select has no other way back to empty. */
const NONE = "__none__";

const RATINGS = ([1, 2, 3, 4, 5] as const).map((rating) => ({
  value: String(rating),
  label: String(rating),
  word: RATING_LABELS[rating],
}));

/** The choices of a question that has them, or none for a written one. */
function choicesOf(question: ReviewQuestionDto): Choice[] | null {
  if (question.questionType === "rating_scale") {
    return question.allowNotObserved ? [...RATINGS, { value: NOT_OBSERVED, label: NOT_OBSERVED_LABEL }] : RATINGS;
  }
  if (["multiple_choice", "multi_select", "dropdown"].includes(question.questionType)) {
    return question.options.map(({ optionId, label }) => ({ value: optionId, label }));
  }
  return null;
}

/** The box of a written answer, and of the feedback. */
export const ANSWER_BOX_CLASS =
  "w-full rounded-pms-control border border-border bg-muted px-4 py-3 text-pms-table whitespace-pre-wrap wrap-break-word";

/** A saved answer as words, for a review that cannot be changed. */
export function ReviewAnswerText({ question, value }: { question: ReviewQuestionDto; value: string }) {
  // A multi select holds several ids joined by commas: every other value is one.
  const ids = question.questionType === "multi_select" ? value.split(",") : [value];
  const label = choicesOf(question)
    ?.filter((choice) => ids.includes(choice.value))
    .map((choice) => (choice.word ? `${choice.label} · ${choice.word}` : choice.label))
    .join(", ");
  return (
    <div className="grid gap-3">
      <p className="text-pms-table font-semibold">{question.prompt}</p>
      {question.description && <p className="text-pms-label text-(color:--pms-subtitle)">{question.description}</p>}
      <p className={ANSWER_BOX_CLASS}>{label || value || "No answer"}</p>
    </div>
  );
}

interface ReviewQuestionFieldProps {
  question: ReviewQuestionDto;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

/** The control of one question, by its type. */
export function ReviewQuestionField({ question, value, error, onChange }: ReviewQuestionFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const optionalId = `${id}-optional`;
  const descriptionId = `${id}-description`;
  const choices = choicesOf(question);

  if (choices && (question.questionType === "rating_scale" || question.questionType === "multiple_choice")) {
    const isList = question.questionType === "multiple_choice";
    return <RatingField question={question} choices={choices} value={value} error={error} isList={isList} onChange={onChange} />;
  }

  if (question.questionType === "multi_select") {
    return <MultiSelectField question={question} value={value} error={error} onChange={onChange} />;
  }

  if (choices) {
    const withNone = question.isRequired || !value ? choices : [{ value: NONE, label: "No answer" }, ...choices];
    return (
      <FormSelect
        id={id}
        label={question.prompt}
        required={question.isRequired}
        description={[question.description, !question.isRequired && "Optional"].filter(Boolean).join(" · ") || undefined}
        value={value || null}
        options={withNone}
        error={error}
        onChange={(next) => onChange(next === NONE ? "" : next)}
      />
    );
  }

  const Control = question.questionType === "short_answer" ? Input : Textarea;
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id} className="text-pms-label">
        {question.prompt}
        {question.isRequired && <RequiredMark />}
      </FieldLabel>
      {question.description && <FieldDescription id={descriptionId}>{question.description}</FieldDescription>}
      {!question.isRequired && <FieldDescription id={optionalId}>Optional</FieldDescription>}
      <Control
        id={id}
        value={value}
        maxLength={REVIEW_TEXT_MAX_LENGTH}
        required={question.isRequired}
        aria-invalid={Boolean(error)}
        aria-describedby={[question.description && descriptionId, !question.isRequired && optionalId, error && errorId].filter(Boolean).join(" ") || undefined}
        className="min-h-pms-touch rounded-pms-control bg-muted"
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  );
}
