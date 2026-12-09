import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const searchEmployeeChoices = vi.fn();
const assignManager = vi.fn();
vi.mock("@/features/employees/services/assign-manager", () => ({
  searchEmployeeChoices: (...args: unknown[]) => searchEmployeeChoices(...args),
  assignManager: (...args: unknown[]) => assignManager(...args),
}));

const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock("@/components/ui/toast", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccess(...args),
    error: (...args: unknown[]) => toastError(...args),
  },
}));

import type { EmployeeChoice } from "@/features/employees/services/assign-manager";
import { EmployeeAssignManagerDialog } from "@/features/employees/components/employee-assign-manager-dialog";
import { renderWithUser } from "../utils/render";

const MARIA = {
  guid: "22222222-2222-4222-8222-222222222222",
  name: "Maria Cruz",
  employeeCode: "EMP-001",
  department: "Design",
  position: "Product Designer",
  currentManager: "Angela Reyes",
};
const JAMES = { ...MARIA, guid: "33333333-3333-4333-8333-333333333333", name: "James Santos", employeeCode: "EMP-002", currentManager: null };
const ANGELA = {
  ...MARIA,
  guid: "11111111-1111-4111-8111-111111111111",
  name: "Angela Reyes",
  employeeCode: "MGR-001",
  position: "Department Manager",
  currentManager: null,
};

/** Today in the browser's time zone, as the date input holds it. */
const TODAY = new Date().toLocaleDateString("en-CA");

function lookup(name: string) {
  return within(screen.getByRole("group", { name }));
}

describe("EmployeeAssignManagerDialog", () => {
  const onOpenChange = vi.fn();

  beforeEach(() => {
    refresh.mockReset();
    onOpenChange.mockReset();
    assignManager.mockReset();
    toastSuccess.mockReset();
    toastError.mockReset();
    searchEmployeeChoices.mockReset().mockResolvedValue([MARIA, JAMES, ANGELA]);
  });

  function open(employee: EmployeeChoice = MARIA, currentManager: EmployeeChoice | null = null) {
    return renderWithUser(
      <EmployeeAssignManagerDialog open onOpenChange={onOpenChange} employee={employee} currentManager={currentManager} />,
    );
  }

  /** The current manager as the details know it: a guid and a name only. */
  const ANGELA_AS_CURRENT = { guid: ANGELA.guid, name: "Angela Reyes", employeeCode: "", department: "", position: null, currentManager: null };

  it("shows only the manager lookup and the date: no employee lookup (Lester, 2026-12-04)", async () => {
    open();

    expect(screen.queryByRole("group", { name: "Employee lookup" })).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByText(/employees? selected/)).toBeNull();
    expect(await lookup("Manager lookup").findByText("MGR-001 · Design · Department Manager")).toBeTruthy();
    expect(screen.getByLabelText(/Assignment effective date/)).toHaveValue(TODAY);
    // A date picker with past dates disabled.
    expect(screen.getByLabelText(/Assignment effective date/)).not.toHaveAttribute("readonly");
    expect(screen.getByLabelText(/Assignment effective date/)).toHaveAttribute("min", TODAY);
  });

  it("assigns the chosen manager to the employee it was opened for, then refreshes and closes", async () => {
    assignManager.mockResolvedValue({ ok: true });
    const { user } = open();

    await user.click(await lookup("Manager lookup").findByRole("radio", { name: /^Angela Reyes/ }));
    await user.click(screen.getByRole("button", { name: "Save Assignment" }));

    expect(assignManager).toHaveBeenCalledWith({ employeeIds: [MARIA.guid], managerId: ANGELA.guid, effectiveDate: TODAY });
    expect(refresh).toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(toastSuccess).toHaveBeenCalledTimes(1);
    expect(toastSuccess).toHaveBeenCalledWith("Manager assigned");
  });

  it("searches active employees only for the manager", async () => {
    const { user } = open();

    await user.type(screen.getByLabelText("Search eligible managers"), "ang");

    await vi.waitFor(() => expect(searchEmployeeChoices).toHaveBeenCalledWith("ang", { activeOnly: true }));
  });

  it("does not save without a manager", async () => {
    const { user } = open();

    await user.click(screen.getByRole("button", { name: "Save Assignment" }));

    expect(await screen.findByText("Choose a manager")).toBeTruthy();
    expect(assignManager).not.toHaveBeenCalled();
  });

  /** The red box above the fields, which this dialog never shows (Lester, 2026-12-04). */
  const topAlert = () => document.querySelector('[data-slot="alert"]');

  it("shows a server error on its field, under the input, with no box above (like Create and Edit)", async () => {
    assignManager.mockResolvedValue({
      ok: false,
      message: "This assignment creates a reporting loop",
      fieldErrors: { managerId: "This assignment creates a reporting loop" },
    });
    const { user } = open();

    await user.click(await lookup("Manager lookup").findByRole("radio", { name: /^Angela Reyes/ }));
    await user.click(screen.getByRole("button", { name: "Save Assignment" }));

    expect(await lookup("Manager lookup").findByText("This assignment creates a reporting loop")).toBeTruthy();
    expect(topAlert()).toBeNull();
    expect(toastError).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it("shows a past effective date under the date input", async () => {
    assignManager.mockResolvedValue({
      ok: false,
      message: "Effective date cannot be before today",
      fieldErrors: { effectiveDate: "Effective date cannot be before today" },
    });
    const { user } = open();

    await user.click(await lookup("Manager lookup").findByRole("radio", { name: /^Angela Reyes/ }));
    await user.click(screen.getByRole("button", { name: "Save Assignment" }));

    expect(await screen.findByText("Effective date cannot be before today")).toBeTruthy();
    expect(screen.getByLabelText(/Assignment effective date/)).toHaveAttribute("aria-invalid", "true");
    expect(topAlert()).toBeNull();
  });

  it("shows an error with no field (session ended) as a red toast and keeps the dialog open", async () => {
    assignManager.mockResolvedValue({ ok: false, message: "Your session ended. Log in again to assign a manager.", fieldErrors: {} });
    const { user } = open();

    await user.click(await lookup("Manager lookup").findByRole("radio", { name: /^Angela Reyes/ }));
    await user.click(screen.getByRole("button", { name: "Save Assignment" }));

    await vi.waitFor(() => expect(toastError).toHaveBeenCalledWith("Your session ended. Log in again to assign a manager."));
    expect(topAlert()).toBeNull();
    expect(screen.getByRole("button", { name: "Save Assignment" })).toBeTruthy();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("shows no box above the fields when the form's own check fails", async () => {
    const { user } = open();

    await user.click(screen.getByRole("button", { name: "Save Assignment" }));

    expect(await screen.findByText("Choose a manager")).toBeTruthy();
    expect(topAlert()).toBeNull();
    expect(screen.queryByText("Check the highlighted fields.")).toBeNull();
  });

  it("marks the manager lookup as required with a red asterisk", () => {
    open();

    const legend = screen.getByText("Manager lookup", { selector: "legend", exact: false });
    expect(legend.textContent).toBe("Manager lookup*");
    expect(legend.querySelector('span[aria-hidden="true"]')?.className).toContain("text-destructive");
  });

  it("assigns: is titled Assign Manager and shows the manager lookup only", async () => {
    open();

    expect(screen.getByRole("heading", { name: "Assign Manager" })).toBeTruthy();
    expect(screen.getByText("Choose the manager who will review Maria Cruz's performance.")).toBeTruthy();
    expect(screen.queryByRole("group", { name: "Employee lookup" })).toBeNull();
    expect(screen.getByRole("group", { name: "Manager lookup" })).toBeTruthy();
  });

  it("reassigns: shows only the manager lookup, with the current manager chosen", async () => {
    open(MARIA, ANGELA_AS_CURRENT);

    expect(screen.getByRole("heading", { name: "Reassign Manager" })).toBeTruthy();
    expect(screen.getByText("Choose the new manager who will review Maria Cruz's performance.")).toBeTruthy();
    expect(screen.queryByRole("group", { name: "Employee lookup" })).toBeNull();
    expect(await lookup("Manager lookup").findByRole("radio", { name: /^Angela Reyes/ })).toBeChecked();
    expect(await lookup("Manager lookup").findByText("MGR-001 · Design · Department Manager")).toBeTruthy();
  });

  it("reassigns: refuses to save the same manager", async () => {
    const { user } = open(MARIA, ANGELA_AS_CURRENT);

    await user.click(screen.getByRole("button", { name: "Save Reassignment" }));

    expect(await screen.findByText("Choose a different manager")).toBeTruthy();
    expect(assignManager).not.toHaveBeenCalled();
  });

  it("reassigns: saves a different manager for the one employee", async () => {
    assignManager.mockResolvedValue({ ok: true });
    const { user } = open(MARIA, ANGELA_AS_CURRENT);

    await user.click(await lookup("Manager lookup").findByRole("radio", { name: /^James Santos/ }));
    await user.click(screen.getByRole("button", { name: "Save Reassignment" }));

    expect(assignManager).toHaveBeenCalledWith({ employeeIds: [MARIA.guid], managerId: JAMES.guid, effectiveDate: TODAY });
    expect(toastSuccess).toHaveBeenCalledWith("Manager reassigned");
  });

  /** The manager rows in screen order, by name. */
  const managerNames = () =>
    lookup("Manager lookup")
      .getAllByRole("radio")
      .map((radio) => radio.closest("label")?.querySelector(".font-semibold")?.textContent);

  it("reassigns: checks the current manager in its own place, not on top", async () => {
    open(MARIA, ANGELA_AS_CURRENT);

    expect(await lookup("Manager lookup").findByRole("radio", { name: /^Angela Reyes/ })).toBeChecked();
    await vi.waitFor(() => expect(managerNames()).toEqual(["James Santos", "Angela Reyes"]));
  });

  // Lester, 2026-12-07: an employee cannot be their own manager, so they are not offered.
  it.each([
    ["assign", null],
    ["reassign", ANGELA_AS_CURRENT],
  ])("%s: leaves the employee out of the manager list", async (_mode, currentManager) => {
    open(MARIA, currentManager);

    await vi.waitFor(() => expect(managerNames()).toEqual(["James Santos", "Angela Reyes"]));
    expect(lookup("Manager lookup").queryByRole("radio", { name: /^Maria Cruz/ })).toBeNull();
  });

  it("does not move a manager to the top when clicked", async () => {
    const { user } = open();

    await user.click(await lookup("Manager lookup").findByRole("radio", { name: /^James Santos/ }));

    expect(managerNames()).toEqual(["James Santos", "Angela Reyes"]);
  });

  // Lester, 2026-12-07: what shows while searching is what was searched for.
  it("while searching, shows only the matches: a checked manager the search lacks is not kept on top", async () => {
    const { user } = open();
    await user.click(await lookup("Manager lookup").findByRole("radio", { name: /^Angela Reyes/ }));

    searchEmployeeChoices.mockResolvedValue([JAMES]);
    await user.type(screen.getByLabelText("Search eligible managers"), "jam");

    await vi.waitFor(() => expect(managerNames()).toEqual(["James Santos"]));
  });

  it("reassigns: shows an empty state, not the current manager, when the search finds no manager", async () => {
    const { user } = open(MARIA, ANGELA_AS_CURRENT);
    await lookup("Manager lookup").findByRole("radio", { name: /^Angela Reyes/ });

    searchEmployeeChoices.mockResolvedValue([MARIA]);
    await user.type(screen.getByLabelText("Search eligible managers"), "Maria");

    expect(await lookup("Manager lookup").findByText("No active employee matches.")).toBeInTheDocument();
    expect(lookup("Manager lookup").queryAllByRole("radio")).toEqual([]);
  });
  describe("leaving with unsaved changes", () => {
    async function pickJames(currentManager: EmployeeChoice | null = null) {
      const view = open(MARIA, currentManager);
      await view.user.click(await lookup("Manager lookup").findByRole("radio", { name: /^James Santos/ }));
      return view;
    }

    it("asks before Cancel throws away a picked manager, and Keep Editing keeps the pick", async () => {
      const { user } = await pickJames();

      await user.click(screen.getByRole("button", { name: "Cancel" }));
      const confirm = await screen.findByRole("alertdialog", { name: "Leave without saving?" });
      expect(onOpenChange).not.toHaveBeenCalled();
      await user.click(within(confirm).getByRole("button", { name: "Keep Editing" }));

      await vi.waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      expect(lookup("Manager lookup").getByRole("radio", { name: /^James Santos/ })).toBeChecked();
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it("asks on the X after a changed date, and Discard Changes closes the dialog", async () => {
      const { user } = open();
      fireEvent.change(screen.getByLabelText(/Assignment effective date/), { target: { value: "2099-01-01" } });

      await user.click(screen.getByRole("button", { name: "Close" }));
      expect(onOpenChange).not.toHaveBeenCalled();
      await user.click(await screen.findByRole("button", { name: "Discard Changes" }));

      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("asks on Escape, and Escape on the question keeps the dialog open", async () => {
      const { user } = await pickJames(ANGELA_AS_CURRENT);

      await user.keyboard("{Escape}");
      await screen.findByRole("alertdialog", { name: "Leave without saving?" });
      await user.keyboard("{Escape}");

      await vi.waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it("does not ask when Reassign opens and closes untouched", async () => {
      const { user } = open(MARIA, ANGELA_AS_CURRENT);
      await lookup("Manager lookup").findByRole("radio", { name: /^Angela Reyes/ });

      await user.click(screen.getByRole("button", { name: "Cancel" }));

      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("does not ask when the assignment saves", async () => {
      assignManager.mockResolvedValue({ ok: true });
      const { user } = await pickJames(ANGELA_AS_CURRENT);

      await user.click(screen.getByRole("button", { name: "Save Reassignment" }));

      await vi.waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });
  });
});
