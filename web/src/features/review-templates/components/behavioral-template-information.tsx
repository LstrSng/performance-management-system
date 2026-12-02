import {
  BEHAVIORAL_REVIEW_TYPES,
  BEHAVIORAL_TEMPLATE_CATEGORIES,
} from "@pms/shared-types";

import type { ErrorSummaryItem } from "@/components/molecules/error-summary";
import { FormSelect } from "@/components/molecules/form-select";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  BEHAVIORAL_REVIEW_TYPE_LABELS,
  BEHAVIORAL_TEMPLATE_CATEGORY_LABELS,
} from "@/constants/domain-labels";
import { NAME_ID } from "@/features/review-templates/services/behavioral-template-errors";
import type { BehavioralTemplate } from "@/features/review-templates/services/behavioral-template-state";

const CATEGORIES = BEHAVIORAL_TEMPLATE_CATEGORIES.map((value) => ({
  value,
  label: BEHAVIORAL_TEMPLATE_CATEGORY_LABELS[value],
}));
const REVIEW_TYPES = BEHAVIORAL_REVIEW_TYPES.map((value) => ({
  value,
  label: BEHAVIORAL_REVIEW_TYPE_LABELS[value],
}));

interface BehavioralTemplateInformationProps {
  template: BehavioralTemplate;
  /** The problem with the name, when the last save found one. */
  nameError?: ErrorSummaryItem;
  onChange: (changes: Partial<BehavioralTemplate>) => void;
}

/** The name, description, category, and review type of the template. */
export function BehavioralTemplateInformation({ template, nameError, onChange }: BehavioralTemplateInformationProps) {
  return (
    <section
      aria-labelledby="template-information-heading"
      className="grid min-w-0 gap-4 rounded-pms-card border border-border bg-card p-4"
    >
      <h2
        id="template-information-heading"
        className="text-pms-label font-semibold uppercase text-muted-foreground"
      >
        Template information
      </h2>
      <Field data-invalid={Boolean(nameError)}>
        <FieldLabel htmlFor={NAME_ID}>Template Name *</FieldLabel>
        <Input
          id={NAME_ID}
          required
          maxLength={120}
          placeholder="e.g. Quarterly Performance Review"
          value={template.name}
          aria-invalid={Boolean(nameError)}
          className="min-h-pms-touch rounded-pms-control"
          onChange={(event) => onChange({ name: event.currentTarget.value })}
        />
        {nameError && <FieldError>{nameError.message}</FieldError>}
      </Field>
      <Field>
        <FieldLabel htmlFor="template-description">Description / Instructions</FieldLabel>
        <Textarea
          id="template-description"
          rows={3}
          maxLength={2000}
          value={template.description}
          onChange={(event) => onChange({ description: event.currentTarget.value })}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormSelect
          label="Template Category"
          value={template.category}
          options={CATEGORIES}
          onChange={(category) => onChange({ category })}
        />
        <FormSelect
          label="Review Type"
          value={template.reviewType}
          options={REVIEW_TYPES}
          onChange={(reviewType) => onChange({ reviewType })}
        />
      </div>
    </section>
  );
}
