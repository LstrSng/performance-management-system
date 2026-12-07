import { describe, expect, it } from "vitest";

import { achievementPercent } from "@/features/position-goals/services/achievement";

const higher = (target: number | null) => ({ target, direction: "higher_is_better" as const });
const lower = (target: number | null) => ({ target, direction: "lower_is_better" as const });

describe("achievementPercent", () => {
  it.each([
    ["more than a target that asks for more", higher(90), 92, 102.2],
    ["less than a target that asks for more", higher(100), 98, 98],
    ["less than a target that asks for less", lower(3), 2.5, 116.7],
    ["more than a target that asks for less", lower(2), 3, 50],
    ["nothing of a target that asks for more", higher(90), 0, 0],
    ["far more than a target that asks for less", lower(3), 10, 0],
  ])("states %s", (_what, indicator, actual, percent) => {
    expect(achievementPercent(indicator, actual)).toBe(percent);
  });

  it.each([
    ["no reported value", higher(90), null],
    ["no target", higher(null), 5],
    ["a target of zero, which nothing divides", lower(0), 0],
  ])("states nothing for %s", (_what, indicator, actual) => {
    expect(achievementPercent(indicator, actual)).toBeNull();
  });
});
