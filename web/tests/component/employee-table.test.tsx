import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EmployeeTable } from "@/features/employees/components/employee-table";
import { RECORD } from "../utils/employee-fixtures";


/** The text of a cell without the column name that the table shows on a phone. */
function valueOf(cell: HTMLElement) {
  const label = cell.querySelector('[data-slot="cell-label"]')?.textContent ?? "";
  return cell.textContent?.slice(label.length);
}

describe("EmployeeTable", () => {
  it("links each employee to its view modal, with its department, branch, and statuses as words", () => {
    render(<EmployeeTable employees={[RECORD]} viewHref={(row) => `/employees?employee=${row.guid}`} />);

    const row = within(screen.getAllByRole("row")[1]!);
    expect(row.getByRole("link", { name: /Iging DotTech/ }).getAttribute("href")).toBe(
      `/employees?employee=${RECORD.guid}`,
    );
    expect(row.getByText("Engineering")).toBeTruthy();
    expect(row.getByText("Regular")).toBeTruthy();
    expect(row.getByText("Active")).toBeTruthy();
  });

  it("opens the details from anywhere on the row: the name link stretches over the whole row", () => {
    const { container } = render(<EmployeeTable employees={[RECORD]} viewHref={() => "/employees"} />);

    expect(screen.getAllByRole("row")[1]!.className).toContain("relative");
    expect(screen.getByRole("link", { name: /Iging DotTech/ }).className).toContain("after:inset-0");
    expect(container.firstElementChild?.className).not.toContain("[&_tbody_tr]");
  });

  it("never underlines the name, not even on hover (2026-12-02)", () => {
    render(<EmployeeTable employees={[RECORD]} viewHref={() => "/employees"} />);

    expect(screen.getByText("Iging DotTech").className).not.toContain("underline");
  });

  it("keeps each heading on one line: the columns grow to fit it instead of a fixed even split (2026-12-07)", () => {
    const { container } = render(<EmployeeTable employees={[RECORD]} viewHref={() => "/employees"} />);

    const classes = (container.firstElementChild?.className ?? "").split(" ");
    expect(classes).toContain("sm:[&_th]:whitespace-nowrap");
    expect(classes).not.toContain("[&_th]:whitespace-normal");
    expect(classes).not.toContain("sm:[&_table]:table-fixed");
  });

  it("shows \"--\" in an empty column (display only), never other placeholder text", () => {
    render(<EmployeeTable employees={[{ ...RECORD, position: null }]} viewHref={() => "/employees"} />);

    const cells = within(screen.getAllByRole("row")[1]!).getAllByRole("cell");
    expect(valueOf(cells[3]!)).toBe("--");
    expect(screen.queryByText(/not set/i)).toBeNull();
  });

  it("orders the columns as listed them (2026-12-02)", () => {
    render(<EmployeeTable employees={[RECORD]} viewHref={() => "/employees"} />);

    expect(screen.getAllByRole("columnheader").map((heading) => heading.textContent)).toEqual([
      "Employee name",
      "Branch",
      "Department",
      "Position",
      "Assigned manager",
      "Employment status",
      "Status",
    ]);
  });

  it("shows the assigned manager, and \"--\" without one", () => {
    const manager = { guid: "11111111-1111-4111-8111-111111111111", name: "Angela Reyes" };
    render(<EmployeeTable employees={[{ ...RECORD, performanceManager: manager }, { ...RECORD, id: "2", performanceManager: null }]} viewHref={() => "/employees"} />);

    const headings = screen.getAllByRole("columnheader").map((heading) => heading.textContent);
    const column = headings.indexOf("Assigned manager");
    const [, withManager, withoutManager] = screen.getAllByRole("row");
    expect(valueOf(within(withManager!).getAllByRole("cell")[column]!)).toBe("Angela Reyes");
    expect(valueOf(within(withoutManager!).getAllByRole("cell")[column]!)).toBe("--");
  });

  it("says when no employee matches the filters", () => {
    render(<EmployeeTable employees={[]} viewHref={() => ""} isFiltered />);
    expect(screen.getByText("No employees match these filters")).toBeTruthy();
  });

  it("writes the name dark and semibold, like the other lists, with no code under it (2026-12-09)", () => {
    render(<EmployeeTable employees={[RECORD]} viewHref={() => "/employees"} />);

    const link = screen.getByRole("link", { name: /Iging DotTech/ });
    expect(link.className).toContain("font-semibold");
    expect(link.className).toContain("text-foreground");
    expect(link.innerHTML).not.toContain("text-primary");
    expect(link.textContent).toBe("Iging DotTech");
    expect(screen.queryByText("ITI-001")).toBeNull();
  });

  it("shows no code under the name of an employee without a guid either (2026-12-09)", () => {
    render(<EmployeeTable employees={[{ ...RECORD, guid: null }]} viewHref={() => "/employees"} />);

    expect(screen.getByText("Iging DotTech")).toBeTruthy();
    expect(screen.queryByText("ITI-001")).toBeNull();
  });

  it("keeps the header color and padding of the shared table", () => {
    const { container } = render(<EmployeeTable employees={[RECORD]} viewHref={() => "/employees"} />);

    const layout = container.firstElementChild?.className ?? "";
    expect(layout).not.toContain("[&_thead]:bg-muted");
    expect(layout).not.toContain("[&_th]:px-4");
  });

  it("stacks on a phone instead of scrolling: the minimum width starts at the small breakpoint", () => {
    const { container } = render(<EmployeeTable employees={[RECORD]} viewHref={() => "/employees"} />);

    const classes = (container.firstElementChild?.className ?? "").split(" ");
    expect(classes).toContain("sm:[&_table]:min-w-3xl");
    expect(classes).not.toContain("[&_table]:min-w-3xl");
  });

  it("offers Clear Filters when filters leave no row", () => {
    const onClearFilters = vi.fn();
    render(<EmployeeTable employees={[]} viewHref={() => ""} isFiltered onClearFilters={onClearFilters} />);

    expect(screen.getByText("No employees match these filters")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Clear Filters" }));
    expect(onClearFilters).toHaveBeenCalledOnce();
  });

  it("shows the given action on an empty list, and no button without one", () => {
    const { rerender } = render(
      <EmployeeTable employees={[]} viewHref={() => ""} emptyAction={<button type="button">Create Employee</button>} />,
    );
    expect(screen.getByText("No employees yet")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create Employee" })).toBeTruthy();

    rerender(<EmployeeTable employees={[]} viewHref={() => ""} />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
