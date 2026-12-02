import { KPI_DIRECTIONS } from "@pms/shared-types";

import { DefinitionGrid } from "@/components/molecules/definition-grid";
import { FormSelect } from "@/components/molecules/form-select";
import { FieldDescription } from "@/components/ui/field";
import { KPI_DIRECTION_LABELS } from "@/constants/domain-labels";
import { KpiNumberField } from "@/features/review-templates/components/kpi-number-field";
import {
  SCORE_BELOW,
  SCORE_MET,
  type Indicator,
} from "@/features/review-templates/services/kpi-goal-template-model";

const DIRECTION_OPTIONS = KPI_DIRECTIONS.map((value) => ({
  value,
  label: KPI_DIRECTION_LABELS[value],
}));

function scoringHint(indicator: Indicator) {
  // A scale that scores replaces the target-met and below-target scores, as in the legacy builder.
  if (indicator.matrix.kind === "scale" && indicator.matrix.scoring) {
    return "Numeric matrix thresholds determine this indicator’s score. The target remains an achievement reference.";
  }
  const isLower = indicator.direction === "lower_is_better";
  return `${isLower ? "At or below" : "At or above"} the target earns ${indicator.scoreMet}/5; otherwise ${indicator.scoreBelow}/5. ${
    isLower
      ? "Lower is better; no inverse division is used."
      : "Achievement = actual ÷ target × 100; a zero target uses Target Met."
  }`;
}

interface KpiScoringRulesProps {
  indicator: Indicator;
  isPreview: boolean;
  /** A saved indicator of a published template keeps its direction. */
  isLocked: boolean;
  messages: Readonly<Record<string, string>>;
  onChange: (changes: Partial<Indicator>) => void;
}

/** How an indicator is scored: its direction, the two scores, and a sentence that says what they mean. */
export function KpiScoringRules({ indicator, isPreview, isLocked, messages, onChange }: KpiScoringRulesProps) {
  return (
    <section
      aria-labelledby={indicator.id + "-scoring"}
      className="grid min-w-0 gap-3 border-t border-border pt-4"
    >
      <h4
        id={indicator.id + "-scoring"}
        className="text-pms-label font-semibold"
      >
        Scoring rules
      </h4>
      {isPreview ? (
        <DefinitionGrid
          columns={3}
          items={[
            {
              label: "Achievement Direction",
              value: KPI_DIRECTION_LABELS[indicator.direction],
            },
            {
              label: SCORE_MET.label,
              value: indicator.scoreMet || null,
            },
            {
              label: SCORE_BELOW.label,
              value: indicator.scoreBelow || null,
            },
          ]}
        />
      ) : (
        <div className="grid min-w-0 gap-4 @lg:grid-cols-3">
          <FormSelect
            id={`${indicator.id}-direction`}
            label="Achievement Direction"
            disabled={isLocked}
            value={indicator.direction}
            options={DIRECTION_OPTIONS}
            onChange={(direction) => onChange({ direction })}
          />
          {[SCORE_MET, SCORE_BELOW].map((spec) => (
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
      )}
      <FieldDescription>{scoringHint(indicator)}</FieldDescription>
    </section>
  );
}
