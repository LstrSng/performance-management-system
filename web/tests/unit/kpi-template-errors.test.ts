import { describe, expect, it } from "vitest";
import { matrixOfKind } from "@/features/review-templates/services/indicator-matrix";
import {
  newIndicator,
  type Indicator,
  type KpiGoalTemplate,
  type SaveIntent,
} from "@/features/review-templates/services/kpi-goal-template-model";
import { kpiTemplateErrors, totalWeightOf } from "@/features/review-templates/services/kpi-template-errors";

const POSITIONS = [{ value: "developer", label: "Developer" }];

const indicator = (id: string, changes: Partial<Indicator> = {}): Indicator => ({
  ...newIndicator(id),
  name: `Name of ${id}`,
  weight: "100",
  ...changes,
});
const template = (changes: Partial<KpiGoalTemplate> = {}): KpiGoalTemplate => ({
  name: "Sales",
  position: "developer",
  description: "",
  indicators: [indicator("indicator-1")],
  ...changes,
});
const errorsOf = (given: KpiGoalTemplate, intent: SaveIntent = "publish", lockedIds: ReadonlySet<string> = new Set()) =>
  kpiTemplateErrors({ template: given, positions: POSITIONS, lockedIds, intent });

describe("kpiTemplateErrors", () => {
  it("finds no problem in a complete template", () => {
    expect(errorsOf(template())).toEqual({});
  });

  // The editor focuses the first key, so the order of the keys is the order of the page.
  it("names each problem under the id of its control, in the order of the page", () => {
    const blank = indicator("indicator-1", {
      name: " ",
      unit: "",
      target: "",
      weight: "",
      scoreMet: "",
      scoreBelow: "",
      matrix: { ...matrixOfKind("scale", "higher_is_better", 100), title: "" },
    });

    const keys = Object.keys(errorsOf(template({ name: " ", position: "other", indicators: [blank] })));

    expect(keys).toEqual([
      "template-name",
      "template-position",
      "indicator-1-name",
      "indicator-1-unit",
      "indicator-1-matrix-kind",
      "indicator-1-target",
      "indicator-1-weight",
      "indicator-1-scoreMet",
      "indicator-1-scoreBelow",
    ]);
  });

  it("asks for an indicator when there is none, and for no weight total", () => {
    expect(errorsOf(template({ indicators: [] }))).toEqual({ "add-indicator": "Add at least one KPI indicator." });
  });

  it("asks for a weight above zero, and up to 100", () => {
    expect(errorsOf(template({ indicators: [indicator("indicator-1", { weight: "0" })] }))).toEqual({
      "indicator-1-weight": "Indicator 1: Weight (%) must be more than 0 and up to 100.",
    });
    expect(errorsOf(template({ indicators: [indicator("indicator-1", { weight: "101" })] }))["indicator-1-weight"]).toBe(
      "Indicator 1: Weight (%) must be more than 0 and up to 100.",
    );
  });

  it("stops a percentage target at 100, and lets another unit go higher", () => {
    expect(errorsOf(template({ indicators: [indicator("indicator-1", { target: "101" })] }))).toEqual({
      "indicator-1-target": "Indicator 1: Target Value must be from 0 to 100 when the unit is Percentage.",
    });
    expect(errorsOf(template({ indicators: [indicator("indicator-1", { target: "101", unit: "Count" })] }))).toEqual({});
  });

  it("allows a score of one to five with two decimals at most", () => {
    const message = "Indicator 1: Score When Target Is Met must be from 1 to 5, with up to two decimal places.";

    expect(errorsOf(template({ indicators: [indicator("indicator-1", { scoreMet: "4.555" })] }))).toEqual({
      "indicator-1-scoreMet": message,
    });
    expect(errorsOf(template({ indicators: [indicator("indicator-1", { scoreMet: "4.55" })] }))).toEqual({});
    expect(errorsOf(template({ indicators: [indicator("indicator-1", { scoreMet: "6" })] }))).toEqual({
      "indicator-1-scoreMet": message,
    });
  });

  it("holds the weights to 100 for a publish or an update, and not for a draft", () => {
    const short = template({ indicators: [indicator("indicator-1", { weight: "40" }), indicator("indicator-2", { weight: "40" })] });
    const over = template({ indicators: [indicator("indicator-1", { weight: "60" }), indicator("indicator-2", { weight: "60" })] });

    expect(errorsOf(short)).toEqual({ "total-weight": "Allocate the remaining 20% before publishing." });
    expect(errorsOf(short, "update")).toEqual({ "total-weight": "Allocate the remaining 20% before publishing." });
    expect(errorsOf(over)).toEqual({ "total-weight": "Reduce the total by 20% before publishing." });
    expect(errorsOf(short, "draft")).toEqual({});
  });

  it("does not add the total when a weight has its own problem", () => {
    const given = template({ indicators: [indicator("indicator-1", { weight: "0" }), indicator("indicator-2", { weight: "40" })] });

    expect(Object.keys(errorsOf(given))).toEqual(["indicator-1-weight"]);
  });

  it("lets a saved indicator of a published template keep a blank unit, which it cannot change", () => {
    const given = template({ indicators: [indicator("indicator-1", { unit: "" })] });

    expect(errorsOf(given, "update", new Set(["indicator-1"]))).toEqual({});
    expect(errorsOf(given, "update")).toEqual({ "indicator-1-unit": "Indicator 1: enter a unit." });
  });
});

describe("totalWeightOf", () => {
  it("adds the weights, and counts a blank one as zero", () => {
    const given = template({
      indicators: [indicator("indicator-1", { weight: "30" }), indicator("indicator-2", { weight: "" }), indicator("indicator-3", { weight: "12.5" })],
    });

    expect(totalWeightOf(given)).toBe(42.5);
  });
});
