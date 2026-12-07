import { describe, expect, it } from "vitest";
import {
  buildGoalTemplateHref,
  parseGoalTemplateParams,
  selectGoalTemplates,
  type GoalTemplateListParams,
} from "@/features/review-templates/services/goal-template-selection";

interface Item {
  id: string;
  status: "draft" | "published";
  name: string | null;
  position: string | null;
}

const DEFAULTS: GoalTemplateListParams = {
  status: "all",
  q: "",
  page: 1,
  pageSize: 10,
};

function item(
  id: string,
  status: Item["status"],
  title: string | null,
  name: string | null = null,
): Item {
  return { id, status, name, position: title };
}

const ITEMS = [
  item("1", "published", "UI/UX Designer"),
  item("2", "draft", "Marketing Specialist"),
  item("3", "draft", "Software Engineer"),
  item("4", "published", "Software Engineer"),
  item("5", "draft", null),
];

function ids(params: Partial<GoalTemplateListParams>) {
  return selectGoalTemplates(ITEMS, { ...DEFAULTS, ...params }).rows.map((row) => row.id);
}

describe("parseGoalTemplateParams", () => {
  it("returns the defaults for no params", () => {
    expect(parseGoalTemplateParams({})).toEqual(DEFAULTS);
  });

  it("reads valid params and trims the search", () => {
    expect(parseGoalTemplateParams({ status: "draft", q: "  engineer ", page: "3" })).toEqual({
      status: "draft",
      q: "engineer",
      page: 3,
      pageSize: 10,
    });
  });

  // The rows per page is a cookie of the person: a pageSize in an old address is not read.
  it("does not read the rows per page from the address", () => {
    expect(parseGoalTemplateParams({ pageSize: "50" }).pageSize).toBe(10);
  });

  it("falls back to the defaults for invalid values", () => {
    expect(parseGoalTemplateParams({ status: "y", page: "0" })).toEqual(DEFAULTS);
    // An old link with the status that no longer exists reads as no status.
    expect(parseGoalTemplateParams({ status: "archived" })).toEqual(DEFAULTS);
    expect(parseGoalTemplateParams({ page: "1.5" }).page).toBe(1);
    expect(parseGoalTemplateParams({ page: "abc" }).page).toBe(1);
  });

  it("takes the first value of a repeated param and caps the search length", () => {
    expect(parseGoalTemplateParams({ status: ["published", "draft"] }).status).toBe("published");
    expect(parseGoalTemplateParams({ q: "a".repeat(500) }).q).toHaveLength(100);
  });
});

describe("selectGoalTemplates", () => {
  it("shows every status with no status chosen", () => {
    expect(ids({})).toEqual(["1", "2", "3", "4", "5"]);
  });

  it("filters by the status", () => {
    expect(ids({ status: "draft" })).toEqual(["2", "3", "5"]);
  });

  it("searches the position title without regard to case", () => {
    expect(ids({ q: "SOFTWARE" })).toEqual(["3", "4"]);
  });

  it("searches the template name as well as the position title", () => {
    const named = [
      item("1", "draft", "Software Engineer", "Backend Performance Goals"),
      item("2", "draft", "Marketing Specialist", null),
    ];

    const byName = selectGoalTemplates(named, { ...DEFAULTS, q: "backend" });
    const byTitle = selectGoalTemplates(named, { ...DEFAULTS, q: "marketing" });

    expect(byName.rows.map((row) => row.id)).toEqual(["1"]);
    expect(byTitle.rows.map((row) => row.id)).toEqual(["2"]);
  });

  it("combines the status and the search", () => {
    expect(ids({ status: "published", q: "engineer" })).toEqual(["4"]);
  });

  it("pages the rows", () => {
    const many = Array.from({ length: 23 }, (_, index) =>
      item(String(index + 1), "draft", "Role"),
    );

    const second = selectGoalTemplates(many, { ...DEFAULTS, page: 2 });

    expect(second.rows).toHaveLength(10);
    expect(second).toMatchObject({ total: 23, page: 2 });
  });

  it("clamps a page past the end to the last page", () => {
    const many = Array.from({ length: 23 }, (_, index) =>
      item(String(index + 1), "draft", "Role"),
    );

    const result = selectGoalTemplates(many, { ...DEFAULTS, page: 99 });

    expect(result).toMatchObject({ page: 3, total: 23 });
    expect(result.rows).toHaveLength(3);
  });

  it("reports an empty result", () => {
    expect(selectGoalTemplates(ITEMS, { ...DEFAULTS, q: "nothing" })).toMatchObject({
      rows: [],
      total: 0,
      page: 1,
    });
  });
});

describe("buildGoalTemplateHref", () => {
  const PATH = "/reviews/templates/kpi-goal-template";

  it("leaves the defaults out of the URL", () => {
    expect(buildGoalTemplateHref(PATH, DEFAULTS)).toBe(PATH);
  });

  it("never writes the rows per page: the address does not hold it", () => {
    expect(buildGoalTemplateHref(PATH, { ...DEFAULTS, pageSize: 50 })).toBe(PATH);
  });

  it("writes only the params that differ from the defaults", () => {
    expect(
      buildGoalTemplateHref(PATH, { ...DEFAULTS, status: "draft", q: "eng ineer", page: 2 }),
    ).toBe(`${PATH}?status=draft&q=eng+ineer&page=2`);
  });
});
