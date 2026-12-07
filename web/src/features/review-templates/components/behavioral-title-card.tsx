import { RequiredMark } from "@/components/atoms/required-mark";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BehavioralCardHeader, type BehavioralCardActions } from "@/features/review-templates/components/behavioral-card-header";
import type { Question } from "@/features/review-templates/services/behavioral-template-state";

interface BehavioralTitleCardProps extends BehavioralCardActions {
  question: Question;
  onChange: (changes: Partial<Question>) => void;
  errorOf: (fieldId: string) => string | undefined;
}

/** A block of words in a section: a title and a description, with no answer. */
export function BehavioralTitleCard({ question, onChange, errorOf, ...actions }: BehavioralTitleCardProps) {
  const titleId = `question-${question.id}`;
  const titleError = errorOf(titleId);
  return (
    <div className="grid min-w-0 gap-4 rounded-pms-card border border-border bg-card p-4 sm:p-6">
      <BehavioralCardHeader kind="title block" name="title block" {...actions}>
        <span className="text-pms-label font-semibold">Title &amp; Desc</span>
      </BehavioralCardHeader>
      <Field data-invalid={titleError ? true : undefined}>
        <FieldLabel htmlFor={titleId}>
          <span>
            Title <RequiredMark />
          </span>
        </FieldLabel>
        <Input
          id={titleId}
          required
          aria-invalid={Boolean(titleError)}
          aria-describedby={titleError ? `${titleId}-error` : undefined}
          maxLength={2000}
          placeholder="Enter title"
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
          aria-label="Block description"
          rows={3}
          maxLength={2000}
          placeholder="Enter description"
          value={question.description}
          onChange={(event) => onChange({ description: event.currentTarget.value })}
        />
      </Field>
    </div>
  );
}
