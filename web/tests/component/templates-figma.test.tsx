import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReviewListRowDto } from "@pms/shared-types";

import { DataTable } from "@/components/organisms/data-table";
import { AccomplishmentsTable } from "@/features/position-goals/components/accomplishments-table";
import { CycleProgressTab } from "@/features/review-cycles/components/cycle-progress-tab";
import { ReviewList } from "@/features/review-cycles/components/review-list";
import { ReviewCyclesTable } from "@/features/review-cycles/components/review-cycles-table";
import { scopeReviewParams } from "@/features/review-cycles/services/review-list-params";
import { BehavioralTemplateCreateAction } from "@/features/review-templates/components/behavioral-template-create-action";
import { BehavioralTemplateList } from "@/features/review-templates/components/behavioral-template-list";
import { GoalTemplateCreateAction } from "@/features/review-templates/components/goal-template-create-action";
import { GoalTemplateListing } from "@/features/review-templates/components/goal-template-listing";
import {
  buildGoalTemplateHref,
  DEFAULT_GOAL_TEMPLATE_PARAMS,
  parseGoalTemplateParams,
  selectGoalTemplates,
  type GoalTemplateListParams,
} from "@/features/review-templates/services/goal-template-selection";
import { cellText } from "../helpers/cell-text";

const { replace, getCurrentUser } = vi.hoisted(() => ({ replace: vi.fn(), getCurrentUser: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/features/auth/services/current-user", () => ({ getCurrentUser }));
beforeEach(() => {
  replace.mockReset();
  getCurrentUser.mockResolvedValue({ role: "ADMIN" });
});

const headings = () => screen.getAllByRole("columnheader").map((cell) => cell.textContent);
const firstRow = () => within(screen.getAllByRole("row")[1]!).getAllByRole("cell").map((cell) => cellText(cell));
const filterWords = () =>
  screen
    .queryAllByRole("combobox")
    .map((box) => box.querySelector('[data-slot="select-value"]')?.textContent)
    .filter((text) => !text?.includes("per page"));
/** Dark and bold, as in Figma. The link spreads over its whole row, so the row opens, and it shows no underline. */
const expectNameLink = (link: HTMLElement) => {
  expect(link).toHaveClass("font-semibold", "text-foreground", "after:absolute", "after:inset-0");
  expect(link).not.toHaveClass("hover:underline", "focus-visible:underline", "after:h-pms-touch", "relative");
  // The row is the area, so the link does not make its row taller.
  expect(link).not.toHaveClass("min-h-pms-touch");
  expect(link.innerHTML).not.toContain("text-primary");
};

describe("a row of the table", () => {
  it("is the area that a link in it spreads over", () => {
    render(<DataTable caption="People" rows={["Ana"]} columns={[{ id: "name", heading: "Name", renderCell: (row: string) => row }]} getRowId={(row) => row} emptyMessage="None" />);

    expect(screen.getAllByRole("row")[1]).toHaveClass("relative");
  });
});

describe("the sort icon", () => {
  const column = { id: "due", heading: "Due Date", sortable: true, renderCell: (row: string) => row };

  it.each([[null, "asc" as const], ["due", "asc" as const], ["due", "desc" as const]])("is the icon of the designer when the sorted column is %s, %s", (columnId, direction) => {
    render(<DataTable caption="People" rows={["Ana"]} columns={[column]} getRowId={(row) => row} emptyMessage="None" sort={{ columnId, direction, onChange: vi.fn() }} />);

    const button = screen.getByRole("button", { name: "Due Date" });
    expect(button.querySelector('[data-icon="sort"]')).not.toBeNull();
    expect(button.querySelector("svg")).toBeNull();
  });

  it("is the file that the designer sent", () => {
    const svg = readFileSync(join(__dirname, "../../public/icons/sort.svg"), "utf8");

    expect(svg).toContain(
      'd="M7.33333 5.99967L4.66667 3.33301L2 5.99967M4.66667 3.33301V12.6663M8.66667 9.99967L11.3333 12.6663L14 9.99967M11.3333 12.6663V3.33301"',
    );
  });
});

const REVIEW: ReviewListRowDto = {
  assignmentId: "17d1d193-0fc3-41e1-a13f-a45217488d5d",
  cycleId: "00000000-0000-0000-0000-000000000141",
  cycleName: "CY2026-Q4",
  cycleState: "active",
  subjectName: "Sofia Garcia",
  subjectPosition: null,
  subjectDepartment: "IT",
  isAssignedToCaller: false,
  evaluatorName: "Maria Cruz",
  perspective: "manager",
  evaluationType: "both",
  state: "in_progress",
  deadline: null,
  isOverdue: false,
};

describe("the Reviews filters, as in Figma", () => {
  const renderReviews = (view?: "mine") =>
    render(
      <ReviewList
        page={{ items: [REVIEW], page: 1, pageSize: 10, totalItems: 1, cycles: [{ cycleId: REVIEW.cycleId, name: "CY2026-Q4" }], departments: ["IT"] }}
        params={{ page: 1, pageSize: 10, view }}
        isAdmin
        isManager={false}
      />,
    );

  it("are the search, the review cycle, and the status", () => {
    renderReviews();

    expect(screen.getByRole("searchbox")).toHaveAttribute("placeholder", "Search");
    expect(filterWords()).toEqual(["All Review Cycles", "All Statuses"]);
    expect(screen.getByRole("combobox", { name: "Status" })).toBeTruthy();
  });

  it("are the search and the status on My Reviews", () => {
    renderReviews("mine");

    expect(filterWords()).toEqual(["All Statuses"]);
  });

  it("reads no department from the URL, since no control would clear it", () => {
    expect(scopeReviewParams({ page: 1, pageSize: 10, department: "IT" }, "ADMIN").department).toBeUndefined();
  });

  it("writes the name dark and bold, and it still opens the review", () => {
    renderReviews();

    const link = screen.getByRole("link", { name: /Sofia Garcia/ });
    expect(link).toHaveAttribute("href", `/reviews/${REVIEW.assignmentId}`);
    expectNameLink(link);
  });
});

const GOAL = {
  templateId: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  position: "Software Engineer",
  company: "Mayon Consolidated Inc.",
  name: "Software Engineer Performance Goals",
  description: null,
  status: "published" as const,
  currentVersion: 2,
  publishedBy: null,
  publishedAt: null,
  archivedAt: null,
  createdAt: "2026-10-01T00:00:00.000Z",
  updatedAt: "2026-10-30T00:00:00.000Z",
  indicatorCount: 5,
};

describe("the KPI Goal Templates, as in Figma", () => {
  const renderGoals = (params: Partial<GoalTemplateListParams> = {}) =>
    render(<GoalTemplateListing rows={[GOAL]} total={1} page={1} params={{ ...DEFAULT_GOAL_TEMPLATE_PARAMS, ...params }} />);

  it("has no tabs, and one status filter beside the search", () => {
    renderGoals();

    expect(screen.queryByRole("tab")).toBeNull();
    expect(screen.getByRole("searchbox")).toHaveAttribute("placeholder", "Search templates...");
    expect(filterWords()).toEqual(["All Statuses"]);
  });

  it("holds these columns, with the date before the status and no version", () => {
    renderGoals();

    expect(headings()).toEqual(["Template Name", "Applicable Position", "Indicators", "Last Updated", "Status"]);
    expect(firstRow()).toEqual(["Software Engineer Performance Goals", "Software Engineer", "5", "Oct 30, 2026", "Published"]);
    expect(screen.queryByText(/Version/)).toBeNull();
  });

  it("keeps the numbers and dates at the start, in even digits", () => {
    renderGoals();

    for (const text of ["5", "Oct 30, 2026"]) {
      const value = screen.getByText(text);
      expect(value).toHaveClass("tabular-nums");
      expect(value.closest("td")).not.toHaveClass("text-end");
    }
  });

  it("writes the name dark and bold, and it opens the template", () => {
    renderGoals();

    expectNameLink(screen.getByRole("link", { name: GOAL.name }));
  });

  it("reaches the archived templates by the status, and ignores an old tab link", () => {
    const items = [GOAL, { ...GOAL, status: "archived" as const, name: "Old" }];

    expect(selectGoalTemplates(items, { ...DEFAULT_GOAL_TEMPLATE_PARAMS, status: "archived" }).rows.map((row) => row.name)).toEqual(["Old"]);
    expect(buildGoalTemplateHref("/t", parseGoalTemplateParams({ tab: "draft" }))).toBe("/t");
    expect(parseGoalTemplateParams({ tab: "draft" })).not.toHaveProperty("tab");
  });

  it("creates with the words of the design", async () => {
    render(await GoalTemplateCreateAction());

    expect(screen.getByRole("link", { name: "Create Template" })).toBeTruthy();
  });
});

const BEHAVIORAL = {
  templateId: "3f2504e0-4f89-41d3-9a0c-0305e82c3302",
  company: "Mayon Consolidated Inc.",
  name: "Self Performance Review",
  description: "Evaluate your execution.",
  category: "general_performance" as const,
  reviewType: "self" as const,
  status: "published" as const,
  currentVersion: 2,
  publishedBy: null,
  publishedAt: null,
  archivedAt: null,
  createdAt: "2026-10-01T00:00:00.000Z",
  updatedAt: "2026-10-30T00:00:00.000Z",
  questionCount: 5,
};

describe("the Behavioral Assessment Templates, as in Figma", () => {
  const renderBehavioral = () => render(<BehavioralTemplateList templates={[BEHAVIORAL]} />);

  it("has no tabs, and the status as its one filter", () => {
    renderBehavioral();

    expect(screen.queryByRole("tab")).toBeNull();
    expect(filterWords()).toEqual(["All Statuses"]);
  });

  it("holds these columns, with no review type, version, or category", () => {
    renderBehavioral();

    expect(headings()).toEqual(["Template Name", "Description", "Questions", "Last Updated", "Status"]);
    expect(firstRow()).toEqual(["Self Performance Review", "Evaluate your execution.", "5", "Oct 30, 2026", "Published"]);
  });

  it("writes the name dark and bold, and it opens the template", () => {
    renderBehavioral();

    expectNameLink(screen.getByRole("link", { name: BEHAVIORAL.name }));
  });

  it("creates with the words of the design", async () => {
    render(await BehavioralTemplateCreateAction());

    expect(screen.getByRole("link", { name: "Create Template" })).toBeTruthy();
  });
});

describe("a status filter elsewhere", () => {
  const cycle = {
    cycleId: REVIEW.cycleId,
    name: "CY2026-Q4",
    state: "active" as const,
    reviewType: "standard" as const,
    evaluationStart: "2026-01-01",
    evaluationEnd: "2026-12-31",
    deadline: null,
    participantCount: 1,
    assignmentCount: 1,
    completedCount: 0,
    submittedCount: 0,
    releasedAt: null,
  };

  it("says All Statuses on the review cycles", () => {
    render(<ReviewCyclesTable rows={[cycle]} />);

    expect(filterWords()).toContain("All Statuses");
  });

  it("says All Statuses on the progress of a cycle", () => {
    render(<CycleProgressTab participants={[]} />);

    expect(filterWords()).toContain("All Statuses");
  });

  it("says All Statuses on the goal reports", async () => {
    render(
      <AccomplishmentsTable
        caption="Goals"
        namesEmployees
        emptyMessage="None"
        rows={[
          {
            accomplishmentId: "00000000-0000-0000-0000-000000000171",
            cycleId: REVIEW.cycleId,
            cycleName: "CY2026-Q4",
            cycleState: "active",
            employeeName: "Sofia Garcia",
            position: null,
            templateName: null,
            templateVersion: 1,
            status: "draft",
            isOwn: false,
            canDecide: false,
          } as never,
        ]}
      />,
    );

    expect(filterWords()).toContain("All Statuses");
    await userEvent.setup().click(screen.getByRole("combobox", { name: "Status" }));
    expect(await screen.findByRole("option", { name: "All Statuses" })).toBeTruthy();
  });
});

describe("the room of a template name", () => {
  // The name column is the widest one in Figma. A width hint widens it without pushing a column off the screen.
  it.each([
    ["KPI goal", <GoalTemplateListing key="g" rows={[GOAL]} total={1} page={1} params={DEFAULT_GOAL_TEMPLATE_PARAMS} />],
    ["behavioral", <BehavioralTemplateList key="b" templates={[BEHAVIORAL]} />],
  ])("gives the name column of the %s templates a quarter of the table, above a phone", (_what, element) => {
    render(element);

    const layout = screen.getByRole("table").closest("[class*='min-w-2xl']")?.className;
    expect(layout).toContain("sm:[&_th:first-child]:w-1/4");
    expect(screen.getByRole("link").innerHTML).not.toContain("min-w-");
  });
});
