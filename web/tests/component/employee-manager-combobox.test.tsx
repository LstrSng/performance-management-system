import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const searchEmployeeChoices = vi.fn();
vi.mock("@/features/employees/services/assign-manager", () => ({
  searchEmployeeChoices: (...args: unknown[]) => searchEmployeeChoices(...args),
}));

import { EmployeeManagerCombobox } from "@/features/employees/components/employee-manager-combobox";
import { renderWithUser } from "../utils/render";

const ANGELA = {
  guid: "11111111-1111-4111-8111-111111111111",
  name: "Angela Reyes",
  employeeCode: "MGR-001",
  department: "Operations",
  position: "Department Manager",
  currentManager: null,
};

describe("EmployeeManagerCombobox", () => {
  it("searches active employees and sends the guid of the chosen manager", async () => {
    searchEmployeeChoices.mockResolvedValue([ANGELA]);
    const onChange = vi.fn();
    const { user } = renderWithUser(<EmployeeManagerCombobox onChange={onChange} onBlur={() => {}} />);

    await user.type(screen.getByRole("combobox", { name: "Manager" }), "Ang");
    await user.click(await screen.findByRole("option", { name: /Angela Reyes/ }));

    expect(searchEmployeeChoices).toHaveBeenLastCalledWith("Ang", { activeOnly: true });
    expect(onChange).toHaveBeenLastCalledWith(ANGELA.guid);
    expect((screen.getByRole("combobox", { name: "Manager" }) as HTMLInputElement).value).toBe("Angela Reyes");
  });

  it("says when no active employee matches", async () => {
    searchEmployeeChoices.mockResolvedValue([]);
    const { user } = renderWithUser(<EmployeeManagerCombobox onChange={() => {}} onBlur={() => {}} />);

    await user.type(screen.getByRole("combobox", { name: "Manager" }), "zzz");

    expect(await screen.findByText("No active employee matches.")).toBeTruthy();
  });
});
