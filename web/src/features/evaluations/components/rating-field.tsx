import type { ReviewQuestionDto } from "@pms/shared-types";
import { useId } from "react";

import { RequiredMark } from "@/components/atoms/required-mark";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError } from "@/components/ui/field";
import { RadioGroup, RadioGroupCard } from "@/components/ui/radio-group";

export interface Choice {
  value: string;
  label: string;
  /** What a rating means, under its number. */
  word?: string;
}

interface RatingFieldProps {
  question: ReviewQuestionDto;
  choices: readonly Choice[];
  value: string;
  error?: string;
  /** One choice under another, for options that are words. */
  isList?: boolean;
  onChange: (value: string) => void;
}

/** One choice as buttons: a radio group, so one tab stop and the arrow keys. A rating is a row. */
export function RatingField({ question, choices, value, error, isList = false, onChange }: RatingFieldProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const optionalId = `${id}-optional`;
  const errorId = `${id}-error`;
  const descriptionId = `${id}-description`;
  const describedBy = [question.description && descriptionId, !question.isRequired && optionalId, error && errorId].filter(Boolean).join(" ") || undefined;
  const invalid = error ? true : undefined;

  return (
    <Field data-invalid={invalid}>
      <p id={labelId} className="text-pms-table font-semibold">
        {question.prompt}
        {question.isRequired && <> <RequiredMark /></>}
      </p>
      {question.description && <FieldDescription id={descriptionId}>{question.description}</FieldDescription>}
      {!question.isRequired && <FieldDescription id={optionalId}>Optional</FieldDescription>}
      <RadioGroup
        aria-labelledby={labelId}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        required={question.isRequired}
        value={value || null}
        onValueChange={(next) => onChange(String(next))}
        // A rating: one row of equal tiles where the question has room for six, whatever their number.
        className={isList ? "grid-cols-1" : "grid-cols-2 @sm:grid-cols-3 @lg:auto-cols-fr @lg:grid-flow-col @lg:grid-cols-none"}
      >
        {choices.map((choice) => (
          <RadioGroupCard
            key={choice.value}
            value={choice.value}
            aria-invalid={invalid}
            aria-label={choice.word ? `${choice.label} ${choice.word}` : choice.label}
            className={`border-border bg-muted data-checked:ring-1 ${isList ? "items-start px-4 text-left" : "min-h-14"}`}
          >
            <span className={choice.word ? "text-pms-card-title tabular-nums" : "text-pms-label font-semibold"}>{choice.label}</span>
            {choice.word && <span className="text-pms-label text-(color:--pms-subtitle)">{choice.word}</span>}
          </RadioGroupCard>
        ))}
      </RadioGroup>
      {/* A radio group has no way back to empty, which an optional question allows. */}
      {!question.isRequired && value && (
        <Button
          type="button"
          variant="ghost"
          className="min-h-pms-touch w-fit rounded-pms-control"
          aria-label={`Clear answer to ${question.prompt}`}
          onClick={() => onChange("")}
        >
          Clear answer
        </Button>
      )}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  );
}
