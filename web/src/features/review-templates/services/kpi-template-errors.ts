import {
  PERCENTAGE_UNIT,
  hasAtMostTwoDecimals,
  indicatorMatrixErrors,
} from "@pms/shared-types";

import {
  NUMBER_FIELDS,
  maxOf,
  type KpiGoalTemplate,
  type SaveIntent,
} from "@/features/review-templates/services/kpi-goal-template-model";
import { toMatrixInput } from "@/features/review-templates/services/indicator-matrix";

export const POSITION_ID = "template-position";
export const ADD_INDICATOR_ID = "add-indicator";

/** The weights of the indicators, added. A weight left blank counts as zero. */
export function totalWeightOf(template: KpiGoalTemplate): number {
  return template.indicators.reduce(
    (sum, item) => sum + Number(item.weight),
    0,
  );
}

interface KpiTemplateErrorsInput {
  template: KpiGoalTemplate;
  positions: readonly { value: string; label: string }[];
  /** The indicators a published template already has: their unit and direction are fixed. */
  lockedIds: ReadonlySet<string>;
  intent: SaveIntent;
}

/**
 * The problems of a template by control id, in page order, so the first key is the first control
 * to focus. The API checks the same rules again.
 */
export function kpiTemplateErrors({ template, positions, lockedIds, intent }: KpiTemplateErrorsInput) {
  const totalWeight = totalWeightOf(template);
  const messages: Record<string, string> = {};
  // In page order, so the first message is the first control to focus.
  if (!template.name.trim()) {
    messages["template-name"] = "Enter a template name.";
  }
  if (!positions.some((position) => position.value === template.position)) {
    messages[POSITION_ID] = "Choose an applicable position.";
  }
  // The API checks every indicator on a draft too, so the form does as well.
  if (!template.indicators.length) {
    messages[ADD_INDICATOR_ID] = "Add at least one KPI indicator.";
  }
  for (const [index, indicator] of template.indicators.entries()) {
    const label = `Indicator ${index + 1}`;
    if (!indicator.name.trim()) {
      messages[`${indicator.id}-name`] = `${label}: enter a name.`;
    }
    // A saved indicator of a published template cannot change its unit, so it cannot fix a blank one.
    if (!indicator.unit.trim() && !lockedIds.has(indicator.id)) {
      messages[`${indicator.id}-unit`] = `${label}: enter a unit.`;
    }
    // The matrix rules are the API's, so a matrix the form accepts is one the API accepts.
    const [matrixProblem] = indicatorMatrixErrors(toMatrixInput(indicator));
    if (matrixProblem) {
      messages[`${indicator.id}-matrix-kind`] = `${label}: ${matrixProblem}`;
    }
    for (const {
      field,
      label: fieldLabel,
      min,
      rule,
    } of NUMBER_FIELDS) {
      const value = Number(indicator[field]);
      const limit = maxOf(field, indicator);
      if (
        !indicator[field].trim() ||
        !Number.isFinite(value) ||
        value < min ||
        (limit !== undefined && value > limit) ||
        (field === "weight" && value === 0) ||
        // A score is numeric(3,2): one to five, at most two decimals.
        ((field === "scoreMet" || field === "scoreBelow") &&
          !hasAtMostTwoDecimals(value))
      ) {
        messages[`${indicator.id}-${field}`] =
          field === "target" && limit !== undefined
            ? `${label}: ${fieldLabel} must be from 0 to ${limit} when the unit is ${PERCENTAGE_UNIT}.`
            : `${label}: ${fieldLabel} must be ${rule}.`;
      }
    }
  }
  if (
    template.indicators.length > 0 &&
    intent !== "draft" &&
    Math.abs(totalWeight - 100) > 0.01 &&
    !template.indicators.some((item) => messages[item.id + "-weight"])
  ) {
    const difference = Number(Math.abs(100 - totalWeight).toFixed(2));
    messages["total-weight"] =
      totalWeight < 100
        ? `Allocate the remaining ${difference}% before publishing.`
        : `Reduce the total by ${difference}% before publishing.`;
  }
  return messages;
}
