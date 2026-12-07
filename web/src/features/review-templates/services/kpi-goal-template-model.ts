import {
  PERCENTAGE_TARGET_MAX,
  PERCENTAGE_UNIT,
  type KpiDirection,
} from "@pms/shared-types";

import {
  noMatrix,
  type IndicatorMatrix,
} from "@/features/review-templates/services/indicator-matrix";

export interface Indicator {
  id: string;
  name: string;
  description: string;
  unit: string;
  direction: KpiDirection;
  target: string;
  weight: string;
  scoreMet: string;
  scoreBelow: string;
  matrix: IndicatorMatrix;
}

export interface KpiGoalTemplate {
  name: string;
  position: string;
  description: string;
  indicators: Indicator[];
}

/** What a save asks for. "update" is a published template: it publishes the next version. */
export type SaveIntent = "draft" | "publish" | "update";

export const NUMBER_FIELDS = [
  {
    field: "target",
    label: "Target Value",
    min: 0,
    max: undefined,
    rule: "0 or more",
  },
  {
    field: "weight",
    label: "Weight (%)",
    min: 0,
    max: 100,
    rule: "more than 0 and up to 100",
  },
  {
    field: "scoreMet",
    label: "Score When Target Is Met",
    suffix: " (1–5)",
    min: 1,
    max: 5,
    rule: "from 1 to 5, with up to two decimal places",
  },
  {
    field: "scoreBelow",
    label: "Score When Target Is Missed",
    suffix: " (1–5)",
    min: 1,
    max: 5,
    rule: "from 1 to 5, with up to two decimal places",
  },
] as const;

export type NumberFieldSpec = (typeof NUMBER_FIELDS)[number];
export const [TARGET, WEIGHT, SCORE_MET, SCORE_BELOW] = NUMBER_FIELDS;

/** The most a field accepts for this indicator: a percentage target stops at 100. */
export function maxOf(field: NumberFieldSpec["field"], indicator: Indicator): number | undefined {
  if (field === "target" && indicator.unit === PERCENTAGE_UNIT) return PERCENTAGE_TARGET_MAX;
  return NUMBER_FIELDS.find((spec) => spec.field === field)?.max;
}

/** A typed number above the maximum becomes the maximum. */
export function clampToMax(value: string, max: number | undefined): string {
  return max !== undefined && Number(value) > max ? String(max) : value;
}

/** A target the user has not typed yet is treated as zero. */
export function targetOf(indicator: Pick<Indicator, "target">): number {
  const target = Number(indicator.target);
  return Number.isFinite(target) && target >= 0 ? target : 0;
}

/** The legacy defaults for a new indicator. */
export function newIndicator(id: string): Indicator {
  return {
    id,
    name: "",
    description: "",
    unit: "Percentage",
    direction: "higher_is_better",
    target: "100",
    weight: "25",
    scoreMet: "5",
    scoreBelow: "2",
    matrix: noMatrix(),
  };
}
