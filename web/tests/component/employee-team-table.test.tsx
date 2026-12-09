import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EmployeeTeamTable } from "@/features/employees/components/employee-team-table";
import { RECORD } from "../utils/employee-fixtures";

const MEMBER = { ...RECORD, assignmentStatus: "applied" as const };

describe("EmployeeTeamTable", () => {
  it("shows Employee name, Department, Position and Assignment status only (no Employee ID, no Assigned manager)", () => {
    render(<EmployeeTeamTable employees={[MEMBER]} />);

    const headings = screen
      .getAllByRole("columnheader")
      .map((cell) => cell.textContent);
    expect(headings).toEqual([
      "Employee name",
      "Department",
      "Position",
      "Assignment status",
    ]);
  });

  it("shows the name as plain text (no modal, Lester 2026-12-09), with the position under it and the initials avatar", () => {
    render(<EmployeeTeamTable employees={[MEMBER]} />);

    const row = within(screen.getAllByRole("row")[1]!);
    expect(row.queryByRole("link")).toBeNull();
    expect(row.getByText("Iging DotTech")).toBeTruthy();
    expect(row.getAllByText("Software Engineer")).toHaveLength(2);
    expect(row.getByText("ID")).toBeTruthy();
    expect(row.getByText("Engineering")).toBeTruthy();
  });

  it.each([
    ["applied", "Assigned"],
    ["pending", "Pending"],
  ] as const)(
    "shows assignment status %s as the word %s",
    (assignmentStatus, label) => {
      render(
        <EmployeeTeamTable employees={[{ ...MEMBER, assignmentStatus }]} />,
      );

      expect(screen.getByText(label)).toBeTruthy();
    },
  );

  it("shows -- for an empty position or status", () => {
    render(
      <EmployeeTeamTable
        employees={[{ ...MEMBER, position: null, assignmentStatus: null }]}
      />,
    );

    expect(screen.getAllByText("--")).toHaveLength(2);
  });

  it("says the team is empty, with no create action", () => {
    render(<EmployeeTeamTable employees={[]} />);

    expect(screen.getByText("No team members yet")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("offers Clear Filters when the filters leave no row", () => {
    render(
      <EmployeeTeamTable employees={[]} onClearFilters={() => undefined} />,
    );

    expect(
      screen.getByText("No team members match these filters"),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Clear Filters" })).toBeTruthy();
  });
});
