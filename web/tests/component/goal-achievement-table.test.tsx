import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { AccomplishmentDetailDto } from "@pms/shared-types";

import { GoalAchievementTable } from "@/features/position-goals/components/goal-achievement-table";
import { cellText } from "../helpers/cell-text";
import { accomplishmentDetail, DEFECTS, SPRINT } from "../utils/accomplishment";

const actuals = [
  { indicatorId: SPRINT, actualValue: 92, remarks: null },
  { indicatorId: DEFECTS, actualValue: 3, remarks: null },
];
const show = (change: Partial<AccomplishmentDetailDto> = {}, scores = new Map<string, string>()) =>
  render(<GoalAchievementTable detail={accomplishmentDetail({ status: "verified", actuals, ...change })} scores={scores} noScore="Pending" />);
const table = () => within(screen.getByRole("table", { name: "Goals performance" }));
const cellsOf = (name: string) =>
  within(table().getByRole("row", { name: new RegExp(name) }))
    .getAllByRole("cell")
    // A progress bar holds a hidden "x" for some screen readers.
    .map((cell) => cellText(cell).replace(/x$/, ""));
const bar = (name: string) => table().getByRole("progressbar", { name: `Achievement of ${name}` });

describe("GoalAchievementTable", () => {
  it("lists each indicator with its weight, target, actual result, achievement, and score, in its unit", () => {
    show({}, new Map([[SPRINT, "4.5 / 5"]]));

    expect(table().getAllByRole("columnheader").map((header) => header.textContent)).toEqual([
      "Indicator",
      "Weight",
      "Target",
      "Actual Result",
      "Achievement",
      "Score",
    ]);
    expect(cellsOf("Sprint completion")).toEqual(["Sprint completion", "50%", "90%", "92%", "102.2%Target Met", "4.5 / 5"]);
    expect(cellsOf("Escaped defects")).toEqual(["Escaped defects", "50%", "2 Count", "3 Count", "50.0%-50.0%", "Pending"]);
  });

  it("marks a score as a chip, and writes a missing one quietly", () => {
    show({}, new Map([[SPRINT, "4.5 / 5"]]));

    expect(table().getByText("4.5 / 5")).toHaveClass("bg-(--pms-review-complete-surface)", "text-(color:--pms-review-complete-ink)");
    expect(table().getByText("Pending")).not.toHaveClass("bg-(--pms-review-complete-surface)");
  });

  it("draws the achievement as a green bar that stops at full, with the real percent in words", () => {
    show();

    expect(bar("Sprint completion")).toHaveAttribute("aria-valuenow", "100");
    expect(bar("Escaped defects")).toHaveAttribute("aria-valuenow", "50");
    // Without a width of its own the bar shrinks to nothing under the words.
    expect(bar("Escaped defects")).toHaveClass("w-full", "[&_[data-slot=progress-indicator]]:bg-(--pms-review-complete-accent)");
  });

  // The ink of a badge reads on its pale surface only: on a dark card it disappears.
  it("writes the percent in the green that reads on the card of both themes", () => {
    show();

    expect(table().getByText("102.2%")).toHaveClass("text-(color:--pms-feedback-success)");
  });

  it("has a gray header and taller rows than the lists, in this table only", () => {
    const { container } = show();

    expect(container.firstElementChild).toHaveClass("[&_thead]:bg-muted/60", "sm:[&_td]:py-5", "rounded-pms-control", "border");
    // Six columns fit beside the sidebar at 1440 only with tighter sides.
    expect(container.firstElementChild).toHaveClass("sm:[&_td]:px-3", "sm:[&_th]:px-3");
  });

  it("says that a submitted value is not verified", () => {
    show({ status: "submitted" });

    expect(cellsOf("Sprint completion")[4]).toBe("102.2%Target Met · Unverified");
  });

  it.each(["draft", "returned"] as const)("states no achievement on a %s report, even to its employee", (status) => {
    show({ status });

    expect(cellsOf("Sprint completion").slice(3, 5)).toEqual(["92%", "Not available"]);
    expect(table().queryByRole("progressbar")).toBeNull();
  });

  it("shows no value of a draft that the caller may not read", () => {
    show({ status: "draft", actuals: [] });

    expect(cellsOf("Sprint completion").slice(3, 5)).toEqual(["Not shown", "Not available"]);
  });

  it("says which value was not reported", () => {
    show({ actuals: [actuals[0]!] });

    expect(cellsOf("Escaped defects").slice(3, 5)).toEqual(["Not reported", "Not available"]);
  });

  it("keeps the words of the target for a target that gives no percent", () => {
    const detail = accomplishmentDetail();
    const indicators = detail.kpi.indicators.map((indicator) => ({ ...indicator, target: 0 }));
    show({ kpi: { ...detail.kpi, indicators } });

    expect(cellsOf("Escaped defects")[4]).toBe("Below Target");
    expect(table().queryByRole("progressbar", { name: "Achievement of Escaped defects" })).toBeNull();
  });

  it("says below target where the difference rounds to nothing", () => {
    show({ actuals: [{ indicatorId: SPRINT, actualValue: 89.999, remarks: null }] });

    expect(cellsOf("Sprint completion")[4]).toBe("100.0%Below Target");
  });
});
