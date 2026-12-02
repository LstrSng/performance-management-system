import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReviewListQueryDto } from "@pms/shared-types";

import { ListingToolbar } from "@/components/molecules/listing-toolbar";
import { PersonCell } from "@/components/molecules/person-cell";
import { DataTable } from "@/components/organisms/data-table";
import { DataTableSkeleton } from "@/components/organisms/data-table-skeleton";
import { FilteredTable } from "@/components/organisms/filtered-table";
import { ReviewList } from "@/features/review-cycles/components/review-list";
import { BehavioralTemplateList } from "@/features/review-templates/components/behavioral-template-list";
import { GoalTemplateList } from "@/features/review-templates/components/goal-template-list";
import { GoalTemplateListing } from "@/features/review-templates/components/goal-template-listing";
import { DEFAULT_GOAL_TEMPLATE_PARAMS, type GoalTemplateListParams } from "@/features/review-templates/services/goal-template-selection";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
beforeEach(() => replace.mockReset());

/** The button in the empty state, not the one of the toolbar. */
const emptyClear = () => within(screen.getByRole("table")).queryByRole("button", { name: "Clear Filters" });

describe("a filtered table with no match", () => {
  const table = (listKey: string) => (
    <FilteredTable
      caption="People"
      listKey={listKey}
      rows={["Ana"]}
      columns={[{ id: "name", heading: "Name", renderCell: (row: string) => row }]}
      getRowId={(row) => row}
      searchPlaceholder="Search..."
      searchText={(row) => row}
      filters={[]}
      tabs={[{ value: "all", label: "All" }, { value: "none", label: "Archived", matches: () => false }]}
      emptyMessage="Nobody yet"
      noMatchMessage="No people match"
    />
  );

  it("offers to clear the search, and clearing brings the rows back", async () => {
    render(table("empty-search"));
    const user = userEvent.setup();
    expect(emptyClear()).toBeNull();

    await user.type(screen.getByRole("searchbox"), "zzz");
    await user.click(emptyClear()!);

    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(screen.getByRole("cell", { name: /Ana/ })).toBeTruthy();
  });

  it("offers nothing on an empty tab with no search, so no button does nothing", async () => {
    render(table("empty-tab"));

    await userEvent.setup().click(screen.getByRole("tab", { name: "Archived" }));

    expect(screen.getByText("No people match")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Clear Filters" })).toBeNull();
  });
});

function renderReviews(params: Partial<ReviewListQueryDto>) {
  render(
    <ReviewList
      page={{ items: [], page: 1, pageSize: 10, totalItems: 0, cycles: [], departments: [] }}
      params={{ page: 1, pageSize: 10, ...params }}
      isAdmin
      isManager={false}
    />,
  );
}

describe("the reviews with no match", () => {
  it("clears the filters from the empty state, and stays on its tab", async () => {
    renderReviews({ view: "mine", state: "submitted", q: "ana" });

    await userEvent.setup().click(emptyClear()!);

    expect(replace.mock.calls.at(-1)?.[0]).toBe("/reviews?view=mine");
  });

  it("offers nothing on a tab with no filter", () => {
    renderReviews({ view: "mine" });

    expect(emptyClear()).toBeNull();
  });
});

describe("the KPI goal templates with no match", () => {
  function renderTemplates(params: Partial<GoalTemplateListParams>) {
    render(<GoalTemplateListing rows={[]} total={0} page={1} params={{ ...DEFAULT_GOAL_TEMPLATE_PARAMS, ...params }} />);
  }

  it("clears the search and the status from the empty state", async () => {
    renderTemplates({ q: "zzz", status: "draft" });

    const buttons = screen.getAllByRole("button", { name: "Clear Filters" });
    expect(buttons).toHaveLength(2);
    await userEvent.setup().click(buttons[1]!);

    expect(replace.mock.calls.at(-1)?.[0]).toBe("/reviews/templates/kpi-goal-template");
  });

  it("offers nothing with no search and no status", () => {
    renderTemplates({});

    expect(screen.queryByRole("button", { name: "Clear Filters" })).toBeNull();
  });
});

describe("a table on a phone", () => {
  const columns = [
    { id: "name", heading: "Name", renderCell: (row: string) => row },
    { id: "due", heading: "Due Date", sortable: true, renderCell: () => "Dec 5" },
  ] as const;
  const element = (
    <DataTable
      caption="People"
      rows={["Ana"]}
      columns={columns}
      getRowId={(row) => row}
      emptyMessage="None"
      sort={{ columnId: null, direction: "asc", onChange: vi.fn() }}
      selection={{ selectedIds: new Set(), onChange: vi.fn(), getRowLabel: (row) => row }}
    />
  );

  it("keeps its table roles when the rows are laid out as blocks", () => {
    const { container } = render(element);

    expect(container.querySelector("table")).toHaveAttribute("role", "table");
    expect(container.querySelector("table")).toHaveClass("max-sm:block");
    for (const group of container.querySelectorAll("thead, tbody")) expect(group).toHaveAttribute("role", "rowgroup");
    for (const row of container.querySelectorAll("tr")) expect(row).toHaveAttribute("role", "row");
    for (const cell of container.querySelectorAll("th")) expect(cell).toHaveAttribute("role", "columnheader");
    for (const cell of container.querySelectorAll("td")) expect(cell).toHaveAttribute("role", "cell");
  });

  it("names each value on screen once, apart from the header that assistive technology reads", () => {
    render(element);

    const cell = screen.getByRole("cell", { name: "Dec 5" });
    const label = within(cell).getByText("Due Date");
    expect(label).toHaveAttribute("aria-hidden", "true");
    expect(label).toHaveClass("sm:hidden");
    expect(cell).toHaveClass("max-sm:block");
  });

  it("hides a plain heading from the eye, and keeps the sort and select-all headings", () => {
    render(element);

    expect(screen.getByRole("columnheader", { name: "Name" })).toHaveClass("max-sm:sr-only");
    expect(screen.getByRole("columnheader", { name: "Due Date" })).not.toHaveClass("max-sm:sr-only");
    expect(screen.getByRole("checkbox", { name: "Select all rows" }).closest("th")).not.toHaveClass("max-sm:sr-only");
  });

  it("stacks the loading rows the same way", () => {
    const { container } = render(<DataTableSkeleton headings={["Name"]} rows={1} />);

    expect(container.querySelector("td")).toHaveClass("max-sm:block");
  });
});

describe("what the browser check found", () => {
  it("writes the search label in the box when a list gives no placeholder", () => {
    render(<ListingToolbar searchLabel="Search templates..." searchValue="" onSearchChange={vi.fn()} />);

    expect(screen.getByRole("searchbox")).toHaveAttribute("placeholder", "Search templates...");
  });

  // A short heading stays on one line. Only the two template tables let a sort heading wrap.
  it("lets a sort heading shrink to its column without wrapping by itself", () => {
    render(
      <DataTable
        caption="People"
        rows={["Ana"]}
        columns={[{ id: "due", heading: "Last Updated", sortable: true, renderCell: (row: string) => row }]}
        getRowId={(row) => row}
        emptyMessage="None"
        sort={{ columnId: null, direction: "asc", onChange: vi.fn() }}
      />,
    );

    const button = screen.getByRole("button", { name: "Last Updated" });
    expect(button).toHaveClass("h-auto", "max-w-full", "whitespace-nowrap");
    expect(button).not.toHaveClass("whitespace-normal");
  });

  it.each([
    ["behavioral", <BehavioralTemplateList key="b" templates={[]} isLoading />],
    ["KPI goal", <GoalTemplateList key="g" templates={[]} isLoading />],
  ])("wraps a sort heading of the %s templates, above a phone", (_name, element) => {
    render(element);

    expect(screen.getByRole("table", { hidden: true }).closest("[class*='min-w-2xl']")?.className).toContain("sm:[&_th_button]:whitespace-normal");
  });
});

describe("the heading row on a phone", () => {
  const plain = [{ id: "name", heading: "Name", renderCell: (row: string) => row }] as const;

  it("leaves the screen when it holds no control, so no empty strip shows", () => {
    const { container } = render(<DataTable caption="People" rows={["Ana"]} columns={plain} getRowId={(row) => row} emptyMessage="None" />);

    expect(container.querySelector("thead")).toHaveClass("max-sm:sr-only");
  });

  it("stays while a column sorts", () => {
    const { container } = render(
      <DataTable
        caption="People"
        rows={["Ana"]}
        columns={[{ ...plain[0], sortable: true }]}
        getRowId={(row) => row}
        emptyMessage="None"
        sort={{ columnId: null, direction: "asc", onChange: vi.fn() }}
      />,
    );

    expect(container.querySelector("thead")).not.toHaveClass("max-sm:sr-only");
  });
});

describe("a person in a crowded table", () => {
  it("keeps room for the name above a phone, so the table scrolls instead", () => {
    render(<PersonCell name="Ana Reyes" />);

    expect(screen.getByText("Ana Reyes").parentElement).toHaveClass("min-w-0", "sm:min-w-40");
  });
});

describe("the loading heading row on a phone", () => {
  it.each([
    [false, true],
    [true, false],
  ])("with a select-all box %s, leaves the screen %s", (selectable, hidden) => {
    const { container } = render(<DataTableSkeleton headings={["Name"]} selectable={selectable} rows={1} />);

    expect(container.querySelector("thead")!.classList.contains("max-sm:sr-only")).toBe(hidden);
  });
});

describe("a status with no match on the KPI templates", () => {
  it("offers the way back with no search typed", () => {
    render(<GoalTemplateListing rows={[]} total={0} page={1} params={{ ...DEFAULT_GOAL_TEMPLATE_PARAMS, status: "archived" }} />);

    expect(screen.getAllByRole("button", { name: "Clear Filters" })).toHaveLength(2);
  });
});
