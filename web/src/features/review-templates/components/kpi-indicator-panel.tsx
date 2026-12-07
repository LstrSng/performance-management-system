import { DefinitionGrid } from "@/components/molecules/definition-grid";
import { FormSelect } from "@/components/molecules/form-select";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fieldMessages } from "@/features/review-templates/components/kpi-field-messages";
import { IndicatorMatrixEditor } from "@/features/review-templates/components/indicator-matrix-editor";
import { KpiNumberField } from "@/features/review-templates/components/kpi-number-field";
import { KpiScoringRules } from "@/features/review-templates/components/kpi-scoring-rules";
import {
  TARGET,
  WEIGHT,
  clampToMax,
  maxOf,
  type Indicator,
} from "@/features/review-templates/services/kpi-goal-template-model";

/** The units of the legacy builder. The API stores the unit as text. */
const MEASUREMENT_UNITS = [
  "Percentage",
  "Count",
  "Days",
  "Hours",
  "Currency",
] as const;

const UNIT_OPTIONS = MEASUREMENT_UNITS.map((value) => ({
  value,
  label: value,
}));

const CONTROL = "min-h-pms-touch rounded-pms-control";

interface KpiIndicatorPanelProps {
  indicator: Indicator;
  /** Its place in the list, from zero. */
  index: number;
  isPreview: boolean;
  /** A saved indicator of a published template keeps its unit and direction. */
  isLocked: boolean;
  messages: Readonly<Record<string, string>>;
  onChange: (changes: Partial<Indicator>) => void;
  onRemove: () => void;
}

/** One indicator of the template: its name, unit, target, weight, scoring rules, and matrix. */
export function KpiIndicatorPanel({
  indicator,
  index,
  isPreview,
  isLocked,
  messages,
  onChange,
  onRemove,
}: KpiIndicatorPanelProps) {
  const { invalidProps, inlineError } = fieldMessages(messages);
  return (
    <FieldSet
      aria-labelledby={`${indicator.id}-heading`}
      className="@container min-w-0 gap-5 rounded-pms-card border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3
          id={`${indicator.id}-heading`}
          className="text-pms-body font-semibold"
        >
          Indicator {index + 1}
        </h3>
        {!isPreview && (
          <Button
            type="button"
            variant="ghost"
            className="min-h-pms-touch"
            aria-label={`Remove indicator ${index + 1}`}
            onClick={onRemove}
          >
            Remove
          </Button>
        )}
      </div>

      {isPreview ? (
        <>
          <DefinitionGrid
            columns={1}
            items={[
              {
                label: "Indicator Name",
                value: indicator.name || null,
              },
              {
                label: "Description",
                value: (
                  <span className="whitespace-pre-wrap">
                    {indicator.description || "Not set"}
                  </span>
                ),
              },
            ]}
          />
          <DefinitionGrid
            columns={3}
            items={[
              {
                label: "Measurement Unit",
                value: indicator.unit || null,
              },
              {
                label: TARGET.label,
                value: indicator.target || null,
              },
              {
                label: WEIGHT.label,
                value: indicator.weight || null,
              },
            ]}
          />
        </>
      ) : (
        <>
          <div className="grid min-w-0 gap-4">
            <Field>
              <FieldLabel
                htmlFor={`${indicator.id}-name`}
                className="text-pms-label"
              >
                Indicator Name
              </FieldLabel>
              <Input
                id={`${indicator.id}-name`}
                {...invalidProps(`${indicator.id}-name`)}
                required
                maxLength={300}
                value={indicator.name}
                className={CONTROL}
                onChange={(event) =>
                  onChange({ name: event.currentTarget.value })
                }
              />
              {inlineError(`${indicator.id}-name`)}
            </Field>
            <Field>
              <FieldLabel
                htmlFor={`${indicator.id}-description`}
                className="text-pms-label"
              >
                Description
              </FieldLabel>
              <Textarea
                id={`${indicator.id}-description`}
                maxLength={2000}
                value={indicator.description}
                className={CONTROL}
                onChange={(event) =>
                  onChange({ description: event.currentTarget.value })
                }
              />
            </Field>
          </div>
          <div className="grid min-w-0 gap-4 @lg:grid-cols-3">
            <FormSelect
              id={`${indicator.id}-unit`}
              error={messages[indicator.id + "-unit"]}
              label="Measurement Unit"
              disabled={isLocked}
              value={indicator.unit || null}
              options={UNIT_OPTIONS}
              onChange={(unit) =>
                onChange({
                  unit,
                  target: clampToMax(indicator.target, maxOf("target", { ...indicator, unit })),
                })
              }
            />
            {[TARGET, WEIGHT].map((spec) => (
              <KpiNumberField
                key={spec.field}
                indicator={indicator}
                spec={spec}
                isPreview={isPreview}
                messages={messages}
                onChange={onChange}
              />
            ))}
          </div>
        </>
      )}
      <KpiScoringRules
        indicator={indicator}
        isPreview={isPreview}
        isLocked={isLocked}
        messages={messages}
        onChange={onChange}
      />
      <IndicatorMatrixEditor
        indicator={indicator}
        isPreview={isPreview}
        error={messages[`${indicator.id}-matrix-kind`]}
        onChange={(matrix) => onChange({ matrix })}
      />
    </FieldSet>
  );
}
