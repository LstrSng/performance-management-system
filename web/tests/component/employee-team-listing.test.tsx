import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh: vi.fn() }),
}));
vi.mock("@/services/save-page-size", () => ({ savePageSize: vi.fn() }));

import { EmployeeTeamListing } from "@/features/employees/components/employee-team-listing";
import { DEFAULT_TEAM_PARAMS } from "@/features/employees/services/employee-team-params";
import { RECORD } from "../utils/employee-fixtures";
import { renderWithUser } from "../utils/render";

const options = (...values: string[]) =>
  values.map((value) => ({ value, label: value }));
const LOOKUPS = {
  departments: options("Engineering"),
  positions: options("Software Engineer"),
};
const RESULT = {
  items: [{ ...RECORD, assignmentStatus: "applied" as const }],
  page: 1,
  pageSize: 10,
  pageCount: 1,
  total: 1,
};

describe("EmployeeTeamListing", () => {
  beforeEach(() => replace.mockReset());

  it("filters by search, department, position and assignment status, with no employment status or status filter", () => {
    renderWithUser(
      <EmployeeTeamListing
        result={RESULT}
        params={DEFAULT_TEAM_PARAMS}
        lookups={LOOKUPS}
      />,
    );

    expect(
      screen.getByLabelText("Search employees").getAttribute("placeholder"),
    ).toBe("Search team members...");
    expect(
      screen.getByRole("combobox", { name: "Department" }).textContent,
    ).toContain("All Departments");
    expect(
      screen.getByRole("combobox", { name: "Position" }).textContent,
    ).toContain("All Positions");
    expect(
      screen.getByRole("combobox", { name: "Assignment Status" }).textContent,
    ).toContain("All Assignment Statuses");
    expect(
      screen.queryByRole("combobox", { name: "Employment Status" }),
    ).toBeNull();
    expect(screen.queryByRole("combobox", { name: "Status" })).toBeNull();
  });

  it("filters by Pending through the URL, from page 1", async () => {
    const { user } = renderWithUser(
      <EmployeeTeamListing
        result={RESULT}
        params={{ ...DEFAULT_TEAM_PARAMS, page: 2 }}
        lookups={LOOKUPS}
      />,
    );

    await user.click(
      screen.getByRole("combobox", { name: "Assignment Status" }),
    );
    await user.click(await screen.findByRole("option", { name: "Pending" }));

    expect(replace).toHaveBeenCalledWith("/my-team?assignmentStatus=pending", {
      scroll: false,
    });
  });

  it("clears all four filters at once", async () => {
    const { user } = renderWithUser(
      <EmployeeTeamListing
        result={RESULT}
        params={{
          ...DEFAULT_TEAM_PARAMS,
          q: "x",
          department: "Engineering",
          position: "Software Engineer",
          assignmentStatus: "applied",
        }}
        lookups={LOOKUPS}
      />,
    );

    await user.click(
      screen.getAllByRole("button", { name: "Clear Filters" })[0]!,
    );

    expect(replace).toHaveBeenLastCalledWith("/my-team", { scroll: false });
  });

  it("opens nothing from a row: the table already shows the details", () => {
    renderWithUser(
      <EmployeeTeamListing
        result={RESULT}
        params={DEFAULT_TEAM_PARAMS}
        lookups={LOOKUPS}
      />,
    );

    expect(screen.queryByRole("link", { name: "Iging DotTech" })).toBeNull();
  });

  it("shows the total in the shared pager", () => {
    renderWithUser(
      <EmployeeTeamListing
        result={RESULT}
        params={DEFAULT_TEAM_PARAMS}
        lookups={LOOKUPS}
      />,
    );

    expect(screen.getByText("Showing 1–1 of 1 records")).toBeTruthy();
  });
});
