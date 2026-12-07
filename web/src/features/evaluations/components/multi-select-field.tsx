import type { ReviewQuestionDto } from "@pms/shared-types";
import { useId } from "react";

import { RequiredMark } from "@/components/atoms/required-mark";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError } from "@/components/ui/field";

interface MultiSelectFieldProps {
  question: ReviewQuestionDto;
  /** The chosen option ids, joined by commas. Empty for none. */
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

/** One checkbox for each option: any number of them. */
export function MultiSelectField({ question, value, error, onChange }: MultiSelectFieldProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const descriptionId = `${id}-description`;
  const chosen = new Set(value ? value.split(",") : []);

  function toggle(optionId: string, isChecked: boolean) {
    if (isChecked) chosen.add(optionId);
    else chosen.delete(optionId);
    // In the order of the options, whatever the order of the clicks.
    onChange(question.options.flatMap((option) => (chosen.has(option.optionId) ? [option.optionId] : [])).join(","));
  }

  return (
    <Field data-invalid={error ? true : undefined}>
      <p id={labelId} className="text-pms-table font-semibold">
        {question.prompt}
        {question.isRequired && <> <RequiredMark /></>}
      </p>
      {question.description && <FieldDescription id={descriptionId}>{question.description}</FieldDescription>}
      <FieldDescription id={hintId}>{question.isRequired ? "Choose at least one" : "Optional"}</FieldDescription>
      <div role="group" aria-labelledby={labelId} aria-describedby={[question.description && descriptionId, hintId, error && errorId].filter(Boolean).join(" ")} className="grid gap-2">
        {question.options.map((option) => (
          <label key={option.optionId} className="flex min-h-pms-touch items-center gap-3 rounded-pms-control border border-border bg-muted px-4 text-pms-table">
            <Checkbox
              aria-label={option.label}
              aria-invalid={error ? true : undefined}
              checked={chosen.has(option.optionId)}
              onCheckedChange={(isChecked) => toggle(option.optionId, isChecked === true)}
            />
            <span className="min-w-0 wrap-break-word">{option.label}</span>
          </label>
        ))}
      </div>
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  );
}
