import { RequiredMark } from "@/components/atoms/required-mark";
import { DefinitionGrid } from "@/components/molecules/definition-grid";
import { FormSection } from "@/components/molecules/form-section";
import { FormSelect } from "@/components/molecules/form-select";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fieldMessages } from "@/features/review-templates/components/kpi-field-messages";
import type { KpiGoalTemplate } from "@/features/review-templates/services/kpi-goal-template-model";
import { POSITION_ID } from "@/features/review-templates/services/kpi-template-errors";

const CONTROL = "min-h-pms-touch rounded-pms-control";

interface KpiBasicInformationProps {
  template: KpiGoalTemplate;
  positions: readonly { value: string; label: string }[];
  isPreview: boolean;
  messages: Readonly<Record<string, string>>;
  onChange: (changes: Partial<KpiGoalTemplate>) => void;
}

/** The name, description, and position of the template: a form, or the same as text in the preview. */
export function KpiBasicInformation({ template, positions, isPreview, messages, onChange }: KpiBasicInformationProps) {
  const { invalidProps, inlineError } = fieldMessages(messages);
  if (isPreview) {
    return (
      <section
        aria-labelledby="basic-information-heading"
        className="grid min-w-0 gap-3"
      >
        <h2
          id="basic-information-heading"
          className="text-pms-section-title"
        >
          Basic Information
        </h2>
        <DefinitionGrid
          columns={1}
          items={[
            { label: "Template Name", value: template.name || null },
            {
              label: "Description",
              value: template.description || null,
            },
            {
              label: "Applicable Position / Role",
              value: positions.find(
                (item) => item.value === template.position,
              )?.label,
            },
          ]}
        />
      </section>
    );
  }
  return (
    <FormSection title="Basic Information">
      <Field>
        <FieldLabel htmlFor="template-name" className="text-pms-label">
          Template Name <RequiredMark />
        </FieldLabel>
        <Input
          id="template-name"
          {...invalidProps("template-name")}
          required
          maxLength={120}
          value={template.name}
          className={CONTROL}
          onChange={(event) =>
            onChange({ name: event.currentTarget.value })
          }
        />
        {inlineError("template-name")}
      </Field>
      <Field>
        <FieldLabel
          htmlFor="template-description"
          className="text-pms-label"
        >
          Description
        </FieldLabel>
        <Textarea
          id="template-description"
          maxLength={2000}
          value={template.description}
          onChange={(event) =>
            onChange({ description: event.currentTarget.value })
          }
        />
      </Field>
      <FormSelect
        id={POSITION_ID}
        error={messages[POSITION_ID]}
        label="Applicable Position / Role"
        required
        value={template.position || null}
        options={positions}
        onChange={(position) => onChange({ position })}
      />
    </FormSection>
  );
}
