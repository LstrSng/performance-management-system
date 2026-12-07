import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EmployeeTable } from "@/features/employees/components/employee-table";
import { RECORD } from "../utils/employee-fixtures";


/** The text of a cell without the column name that the table shows on a phone. */
function valueOf(cell: HTMLElement) {
  const label = cell.querySelector('[data-slot="cell-label"]')?.textContent ?? "";
  return cell.textContent?.slice(label.length);
}

describe("EmployeeTable", () => {
  it("links each employee to its view modal, with its code, department, branch, and statuses as words", () => {
    render(<EmployeeTable employees={[RECORD]} viewHref={(row) => `/employees?employee=${row.guid}`} />);

    const row = within(screen.getAllByRole("row")[1]!);
    expect(row.getByRole("link", { name: /Iging DotTech/ }).getAttribute("href")).toBe(
      `/employees?employee=${RECORD.guid}`,
    );
    expect(row.getByText("ITI-001")).toBeTruthy();
    expect(row.getByText("Engineering")).toBeTruthy();
    expect(row.getByText("Regular")).toBeTruthy();
    expect(row.getByText("Active")).toBeTruthy();
  });

  it("opens the details from anywhere on the row: the name link stretches over the whole row", () => {
    const { container } = render(<EmployeeTable employees={[RECORD]} viewHref={() => "/employees"} />);

    expect(container.firstElementChild?.className).toContain("[&_tbody_tr]:relative");
    expect(screen.getByRole("link", { name: /Iging DotTech/ }).className).toContain("after:inset-0");
  });

  it("never underlines the name, not even on hover (2026-12-02)", () => {
    render(<EmployeeTable employees={[RECORD]} viewHref={() => "/employees"} />);

    expect(screen.getByText("Iging DotTech").className).not.toContain("underline");
  });

  it("spaces the columns evenly: a fixed layout, with a wider Employee column", () => {
    const { container } = render(<EmployeeTable employees={[RECORD]} viewHref={() => "/employees"} />);

    expect(container.firstElementChild?.className).toContain("[&_table]:table-fixed");
    expect(container.firstElementChild?.className).toContain("[&_th:first-child]:w-1/5");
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
      "Employee",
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
});
