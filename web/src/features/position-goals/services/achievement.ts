import type { AccomplishmentDetailDto } from "@pms/shared-types";

type Indicator = Pick<AccomplishmentDetailDto["kpi"]["indicators"][number], "target" | "direction">;

/**
 * A reported value as a percent of its target, in the direction of the indicator, to one decimal.
 * Where less is better, each part under the target counts above 100 percent, and the percent stops
 * at zero. It is a display value: the score of a report comes from finalization. Null without a
 * value, or without a target to measure against.
 */
export function achievementPercent({ target, direction }: Indicator, actualValue: number | null): number | null {
  if (actualValue === null || target === null || target === 0) return null;
  const ratio = direction === "higher_is_better" ? actualValue / target : 2 - actualValue / target;
  return Math.max(0, Math.round(ratio * 1000) / 10);
}
