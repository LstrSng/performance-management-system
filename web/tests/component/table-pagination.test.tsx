import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { StatusBadge } from "@/components/atoms/status-badge";
import { ListingPagination } from "@/components/molecules/listing-pagination";
import { ListingTabs } from "@/components/molecules/listing-tabs";
import { DataTable } from "@/components/organisms/data-table";
import { DataTableSkeleton } from "@/components/organisms/data-table-skeleton";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function renderPager(page: number, totalRows = 100, onPageChange = vi.fn()) {
  render(
    <ListingPagination
      page={page}
      pageSize={10}
      pageSizes={[10, 20]}
      totalRows={totalRows}
      onPageChange={onPageChange}
      onPageSizeChange={vi.fn()}
    />,
  );
  return onPageChange;
}

/** The page list as read: numbers, and "..." for each gap. */
const pageList = () =>
  within(screen.getByRole("navigation", { name: "Listing pagination" }))
    .getAllByRole("listitem")
    .map((item) => item.textContent)
    .filter((text) => /^(\d+|More pages)$/.test(text ?? ""))
    .map((text) => (text === "More pages" ? "..." : text));

describe("ListingPagination", () => {
  it.each([
    [1, 100, ["1", "2", "...", "10"]],
    [5, 100, ["1", "...", "4", "5", "6", "...", "10"]],
    // A gap of one page shows that page: an ellipsis would hide only one number.
    [4, 100, ["1", "2", "3", "4", "5", "...", "10"]],
    [7, 100, ["1", "...", "6", "7", "8", "9", "10"]],
    [10, 100, ["1", "...", "9", "10"]],
    [3, 50, ["1", "2", "3", "4", "5"]],
    [1, 5, ["1"]],
    [1, 0, ["1"]],
  ])("on page %i of %i rows lists the pages", (page, totalRows, expected) => {
    renderPager(page, totalRows);

    expect(pageList()).toEqual(expected);
  });

  it("marks only the current page, and goes to the page that is chosen", async () => {
    const onPageChange = renderPager(5);

    expect(screen.getByRole("button", { name: "Page 5" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Page 4" })).not.toHaveAttribute("aria-current");

    await userEvent.setup().click(screen.getByRole("button", { name: "Page 6" }));
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(6);
  });

  it("keeps Previous and Next, and stops at both ends", async () => {
    const onPageChange = renderPager(1);

    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();

    await userEvent.setup().click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(2);
  });

  it("shows the page of pages in place of the numbers on a phone", () => {
    renderPager(5);

    expect(screen.getByText("Page 5 of 10")).toHaveClass("sm:hidden");
    expect(screen.getByRole("button", { name: "Page 5" }).closest("li")).toHaveClass("hidden", "sm:block");
  });

  it.each([
    [1, 8, "Showing 1–8 of 8 records"],
    [2, 15, "Showing 11–15 of 15 records"],
    [1, 0, "No records"],
  ])("counts the records on page %i of %i at the start of the row", (page, totalRows, words) => {
    renderPager(page, totalRows);

    expect(screen.getByRole("status")).toHaveTextContent(words);
    expect(screen.getByRole("status")).toHaveClass("me-auto");
  });

  it("says the rows per page in the control, under its accessible name", () => {
    renderPager(1);

    expect(screen.getByRole("combobox", { name: "Rows per page" })).toHaveTextContent("10 per page");
    expect(screen.getByText("Rows per page")).toHaveClass("sr-only");
  });
});

const columns = [{ id: "name", heading: "Name", renderCell: (row: string) => row }] as const;

describe("table layout", () => {
  it.each([
    ["the table", <DataTable key="t" caption="People" rows={["Ana"]} columns={columns} getRowId={(row) => row} emptyMessage="None" />],
    ["its skeleton", <DataTableSkeleton key="s" headings={["Name"]} rows={1} />],
  ])("spaces %s and styles the headings", (_name, element) => {
    const { container } = render(element);

    expect(container.querySelector("thead")).toHaveClass("uppercase", "text-pms-label");
    expect(container.querySelector("th")).toHaveClass("px-5", "font-semibold", "text-(color:--pms-table-header-text)");
    expect(container.querySelector("thead")).toHaveClass("bg-(--pms-table-header)");
    expect(container.querySelector("td")).toHaveClass("px-5", "py-3");
  });
});

describe("StatusBadge", () => {
  // The class merger reads text-pms-label as a color, so the size sits apart from the color.
  it("keeps its size and its ink", () => {
    render(<StatusBadge label="In Progress" tone="active" />);

    const label = screen.getByText("In Progress");
    expect(label).toHaveClass("text-pms-label");
    expect(label.closest('[data-slot="badge"]')).toHaveClass("text-(color:--pms-review-active-ink)");
    expect(label).not.toBe(label.closest('[data-slot="badge"]'));
  });
});

describe("Skeleton", () => {
  it("stops pulsing for a reader who asks for less motion", () => {
    const { container } = render(<Skeleton />);

    expect(container.firstElementChild).toHaveClass("motion-reduce:animate-none");
  });
});

describe("Button", () => {
  it("fills the default variant from the button tokens", () => {
    render(<Button>Create Cycle</Button>);

    expect(screen.getByRole("button")).toHaveClass("bg-(--pms-button)", "hover:bg-(--pms-button-hover)", "active:bg-(--pms-button-pressed)");
  });
});

describe("ListingTabs", () => {
  it("marks the active tab with the tab colors, at the label size", () => {
    render(<ListingTabs label="Lists" tabs={[{ value: "all", label: "All Reviews" }]} value="all" onChange={vi.fn()} />);

    expect(screen.getByRole("tab", { name: "All Reviews" })).toHaveClass(
      "data-active:text-(color:--pms-tab-active-text)",
      "after:bg-(--pms-tab-active-line)",
    );
    expect(screen.getByText("All Reviews")).toHaveClass("text-pms-label");
  });
});

describe("the rows per page menu", () => {
  it("opens beside its box, with rows of touch height", async () => {
    renderPager(1);

    await userEvent.setup().click(screen.getByRole("combobox", { name: "Rows per page" }));

    const option = await screen.findByRole("option", { name: "20" });
    expect(option).toHaveClass("min-h-pms-touch");
    expect(option.closest('[data-slot="select-content"]')).toHaveAttribute("data-align-trigger", "false");
  });
});
