import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh }) }));

import { EmployeeListing } from "@/features/employees/components/employee-listing";
import { DEFAULT_EMPLOYEE_PARAMS } from "@/features/employees/services/employee-list-params";
import { RECORD } from "../utils/employee-fixtures";
import { renderWithUser } from "../utils/render";

const options = (...values: string[]) => values.map((value) => ({ value, label: value }));

const RESULT = { items: [RECORD], page: 2, pageSize: 20, pageCount: 3, total: 45 };

describe("EmployeeListing", () => {
  beforeEach(() => replace.mockReset());

  it("shows the page of employees and the total", () => {
    renderWithUser(<EmployeeListing result={RESULT} params={{ ...DEFAULT_EMPLOYEE_PARAMS, page: 2 }} />);

    expect(screen.getByRole("link", { name: /Iging DotTech/ })).toBeTruthy();
    expect(screen.getByText("11–20 of 45 results")).toBeTruthy();
  });

  it("goes to the next page through the URL", async () => {
    const { user } = renderWithUser(<EmployeeListing result={RESULT} params={{ ...DEFAULT_EMPLOYEE_PARAMS, page: 2 }} />);

    await user.click(screen.getByRole("button", { name: "Next" }));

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
    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Page 2" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getAllByRole("button", { name: /^Page \d+$/ })).toHaveLength(5);
    await user.click(screen.getByRole("button", { name: "Page 4" }));

    expect(replace).toHaveBeenLastCalledWith("/employees?page=4", { scroll: false });
  });

  it("shortens a long run of pages with an ellipsis around the current one", () => {
    renderWithUser(<EmployeeListing result={{ ...RESULT, page: 6, total: 200 }} params={{ ...DEFAULT_EMPLOYEE_PARAMS, page: 6 }} />);

    expect(screen.getAllByRole("button", { name: /^Page \d+$/ }).map((button) => button.textContent)).toEqual(["1", "5", "6", "7", "20"]);
    expect(screen.getAllByText("…")).toHaveLength(2);
  });

  it("keeps the rows-per-page choice in a cookie, not in the URL, and goes back to page 1", async () => {
    const { user } = renderWithUser(<EmployeeListing result={RESULT} params={{ ...DEFAULT_EMPLOYEE_PARAMS, page: 2 }} />);

    await user.click(screen.getByRole("combobox", { name: "Rows per page" }));
    await user.click(await screen.findByRole("option", { name: "20 per page" }));

    expect(document.cookie).toContain("pms-employees-page-size=20");
    expect(replace).toHaveBeenLastCalledWith("/employees", { scroll: false });
    expect(refresh).toHaveBeenCalled();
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

  it("hides Clear when nothing is filtered", () => {
    renderWithUser(<EmployeeListing result={RESULT} params={DEFAULT_EMPLOYEE_PARAMS} />);

    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
  });

  it("shows Clear once a dropdown filter is chosen", () => {
    renderWithUser(<EmployeeListing result={RESULT} params={{ ...DEFAULT_EMPLOYEE_PARAMS, status: "active" }} />);

    expect(screen.getByRole("button", { name: "Clear" })).toBeEnabled();
  });

  it("shows Clear while the search has text, before the URL changes", async () => {
    const { user } = renderWithUser(<EmployeeListing result={RESULT} params={DEFAULT_EMPLOYEE_PARAMS} />);

    await user.type(screen.getByLabelText("Search employees"), "i");

    expect(screen.getByRole("button", { name: "Clear" })).toBeEnabled();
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

    await user.click(screen.getByRole("button", { name: "Clear" }));

    expect(replace).toHaveBeenLastCalledWith("/employees", { scroll: false });
  });

  it("opens an employee's view modal through the URL, keeping the filters", () => {
    renderWithUser(<EmployeeListing result={RESULT} params={{ ...DEFAULT_EMPLOYEE_PARAMS, status: "active" }} />);

    expect(screen.getByRole("link", { name: /Iging DotTech/ }).getAttribute("href")).toBe(
      `/employees?status=active&employee=${RECORD.guid}`,
    );
  });
});
