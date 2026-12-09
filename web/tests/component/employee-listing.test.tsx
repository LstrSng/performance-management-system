import { screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh }) }));
const { savePageSize } = vi.hoisted(() => ({ savePageSize: vi.fn() }));
vi.mock("@/services/save-page-size", () => ({ savePageSize }));

import { EmployeeListing } from "@/features/employees/components/employee-listing";
import { DEFAULT_EMPLOYEE_PARAMS } from "@/features/employees/services/employee-list-params";
import { RECORD } from "../utils/employee-fixtures";
import { renderWithUser } from "../utils/render";

const options = (...values: string[]) => values.map((value) => ({ value, label: value }));

const RESULT = { items: [RECORD], page: 2, pageSize: 20, pageCount: 3, total: 45 };

describe("EmployeeListing", () => {
  beforeEach(() => replace.mockReset());
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the page of employees and the total", () => {
    renderWithUser(<EmployeeListing result={RESULT} params={{ ...DEFAULT_EMPLOYEE_PARAMS, page: 2 }} />);

    expect(screen.getByRole("link", { name: /Iging DotTech/ })).toBeTruthy();
    expect(screen.getByText("Showing 11–20 of 45 records")).toBeTruthy();
  });

  it("puts the table and the pager in one card, like the other lists", () => {
    renderWithUser(<EmployeeListing result={RESULT} params={{ ...DEFAULT_EMPLOYEE_PARAMS, page: 2 }} />);

    const card = screen.getByRole("table").closest('[data-slot="card"]');
    expect(card).not.toBeNull();
    expect(card!.contains(screen.getByRole("combobox", { name: "Rows per page" }))).toBe(true);
  });

  it("names the table at the top of its card", () => {
    renderWithUser(<EmployeeListing result={RESULT} params={{ ...DEFAULT_EMPLOYEE_PARAMS, page: 2 }} />);

    const card = screen.getByRole("table").closest('[data-slot="card"]');
    expect(card!.firstElementChild).toBe(screen.getByRole("heading", { level: 2, name: "Employee List" }));
  });

  it("keeps the table name when the list is empty", () => {
    renderWithUser(
      <EmployeeListing result={{ ...RESULT, items: [], total: 0, page: 1, pageCount: 0 }} params={DEFAULT_EMPLOYEE_PARAMS} />,
    );

    expect(screen.getByRole("heading", { level: 2, name: "Employee List" })).toBeTruthy();
  });

  it("goes to the next page through the URL", async () => {
    const { user } = renderWithUser(<EmployeeListing result={RESULT} params={{ ...DEFAULT_EMPLOYEE_PARAMS, page: 2 }} />);

    await user.click(screen.getByRole("button", { name: "Next page" }));

    expect(replace).toHaveBeenCalledWith("/employees?page=3", { scroll: false });
  });

  it("searches after a pause, from page 1", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { user } = renderWithUser(<EmployeeListing result={RESULT} params={{ ...DEFAULT_EMPLOYEE_PARAMS, page: 2 }} />);

    await user.type(screen.getByLabelText("Search employees"), "iging");
    vi.advanceTimersByTime(400);

    expect(replace).toHaveBeenLastCalledWith("/employees?q=iging", { scroll: false });
    vi.useRealTimers();
  });

  it("pages like the sample: rows per page, Previous, the page numbers, and Next", async () => {
    const { user } = renderWithUser(<EmployeeListing result={RESULT} params={{ ...DEFAULT_EMPLOYEE_PARAMS, page: 2 }} />);

    expect(screen.getByRole("combobox", { name: "Rows per page" }).textContent).toContain("10 per page");
    expect(screen.getByRole("button", { name: "Previous page" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Page 2" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getAllByRole("button", { name: /^Page \d+$/ })).toHaveLength(5);
    await user.click(screen.getByRole("button", { name: "Page 4" }));

    expect(replace).toHaveBeenLastCalledWith("/employees?page=4", { scroll: false });
  });

  it("shortens a long run of pages with an ellipsis around the current one", () => {
    renderWithUser(<EmployeeListing result={{ ...RESULT, page: 6, total: 200 }} params={{ ...DEFAULT_EMPLOYEE_PARAMS, page: 6 }} />);

    expect(screen.getAllByRole("button", { name: /^Page \d+$/ }).map((button) => button.textContent)).toEqual(["1", "5", "6", "7", "20"]);
    expect(document.querySelectorAll('[data-slot="pagination-ellipsis"]')).toHaveLength(2);
  });

  it("keeps the rows-per-page choice in the shared page size cookie, not in the URL, and goes back to page 1", async () => {
    const { user } = renderWithUser(<EmployeeListing result={RESULT} params={{ ...DEFAULT_EMPLOYEE_PARAMS, page: 2 }} />);

    await user.click(screen.getByRole("combobox", { name: "Rows per page" }));
    await user.click(await screen.findByRole("option", { name: "20" }));

    await waitFor(() => expect(replace).toHaveBeenLastCalledWith("/employees", { scroll: false }));
    expect(savePageSize).toHaveBeenCalledWith(20);
    expect(document.cookie).not.toContain("pms-employees-page-size");
  });

  it("hides the department and position filters without the lookups (non-admin)", () => {
    renderWithUser(<EmployeeListing result={RESULT} params={DEFAULT_EMPLOYEE_PARAMS} />);

    expect(screen.queryByLabelText("Department")).toBeNull();
    expect(screen.queryByLabelText("Position")).toBeNull();
  });

  it("shows the department and position filters as dropdowns of the lookups", () => {
    renderWithUser(
      <EmployeeListing
        result={RESULT}
        params={{ ...DEFAULT_EMPLOYEE_PARAMS, department: "Finance", position: "Analyst" }}
        lookups={{ departments: options("Engineering", "Finance"), positions: options("Analyst") }}
      />,
    );

    expect(screen.getByRole("combobox", { name: "Department" }).textContent).toContain("Finance");
    expect(screen.getByRole("combobox", { name: "Position" }).textContent).toContain("Analyst");
  });

  it("hides Clear Filters when nothing is filtered", () => {
    renderWithUser(<EmployeeListing result={RESULT} params={DEFAULT_EMPLOYEE_PARAMS} />);

    expect(screen.queryByRole("button", { name: "Clear Filters" })).toBeNull();
  });

  it("shows Clear Filters once a dropdown filter is chosen", () => {
    renderWithUser(<EmployeeListing result={RESULT} params={{ ...DEFAULT_EMPLOYEE_PARAMS, status: "active" }} />);

    expect(screen.getByRole("button", { name: "Clear Filters" })).toBeEnabled();
  });

  it("shows Clear Filters while the search has text, before the URL changes", async () => {
    const { user } = renderWithUser(<EmployeeListing result={RESULT} params={DEFAULT_EMPLOYEE_PARAMS} />);

    await user.type(screen.getByLabelText("Search employees"), "i");

    expect(screen.getByRole("button", { name: "Clear Filters" })).toBeEnabled();
  });

  it("clears every filter at once", async () => {
    const { user } = renderWithUser(
      <EmployeeListing
        result={RESULT}
        params={{
          ...DEFAULT_EMPLOYEE_PARAMS,
          q: "x",
          department: "Finance",
          position: "Analyst",
          status: "active",
          employmentStatus: "regular",
        }}
        lookups={{ departments: options("Finance"), positions: options("Analyst") }}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Clear Filters" }));

    expect(replace).toHaveBeenLastCalledWith("/employees", { scroll: false });
  });

  it("opens an employee's view modal through the URL, keeping the filters", () => {
    renderWithUser(<EmployeeListing result={RESULT} params={{ ...DEFAULT_EMPLOYEE_PARAMS, status: "active" }} />);

    expect(screen.getByRole("link", { name: /Iging DotTech/ }).getAttribute("href")).toBe(
      `/employees?status=active&employee=${RECORD.guid}`,
    );
  });

  it("names each filter by its All option, like the other lists", () => {
    renderWithUser(
      <EmployeeListing
        result={RESULT}
        params={DEFAULT_EMPLOYEE_PARAMS}
        lookups={{ departments: options("Finance"), positions: options("Analyst") }}
      />,
    );

    expect(screen.getByRole("combobox", { name: "Department" }).textContent).toContain("All Departments");
    expect(screen.getByRole("combobox", { name: "Position" }).textContent).toContain("All Positions");
    expect(screen.getByRole("combobox", { name: "Employment Status" }).textContent).toContain("All Employment Statuses");
    expect(screen.getByRole("combobox", { name: "Status" }).textContent).toContain("All Statuses");
  });

  it("does not bring back a pending search after Clear Filters", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { user } = renderWithUser(<EmployeeListing result={RESULT} params={DEFAULT_EMPLOYEE_PARAMS} />);

    await user.type(screen.getByLabelText("Search employees"), "i");
    await user.click(screen.getByRole("button", { name: "Clear Filters" }));
    vi.advanceTimersByTime(400);

    expect(replace).toHaveBeenLastCalledWith("/employees", { scroll: false });
    expect(replace.mock.calls.some(([href]) => String(href).includes("q="))).toBe(false);
    vi.useRealTimers();
  });

  it("offers Clear Filters in the table when the filters leave no row", async () => {
    const { user } = renderWithUser(
      <EmployeeListing result={{ ...RESULT, items: [], total: 0 }} params={{ ...DEFAULT_EMPLOYEE_PARAMS, status: "inactive" }} />,
    );

    expect(screen.getByText("No employees match these filters")).toBeTruthy();
    const [, inTable] = screen.getAllByRole("button", { name: "Clear Filters" });
    await user.click(inTable!);

    expect(replace).toHaveBeenLastCalledWith("/employees", { scroll: false });
  });

  it("shows the given action on an empty list", () => {
    renderWithUser(
      <EmployeeListing
        result={{ ...RESULT, items: [], total: 0 }}
        params={DEFAULT_EMPLOYEE_PARAMS}
        emptyAction={<button type="button">Create Employee</button>}
      />,
    );

    expect(screen.getByText("No employees yet")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create Employee" })).toBeTruthy();
  });
});
