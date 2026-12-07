import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh }) }));

const updateEmployee = vi.fn();
vi.mock("@/features/employees/services/save-employee", () => ({
  updateEmployee: (...args: unknown[]) => updateEmployee(...args),
}));
const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock("@/components/ui/toast", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccess(...args),
    error: (...args: unknown[]) => toastError(...args),
  },
}));
vi.mock("@/features/employees/services/assign-manager", () => ({
  searchEmployeeChoices: async () => [],
  assignManager: vi.fn(),
}));

import { EmployeeViewDialog } from "@/features/employees/components/employee-view-dialog";
import { EMPTY_LOOKUPS } from "@/features/lookups/services/lookup-types";
import { RECORD } from "../utils/employee-fixtures";
import { renderWithUser } from "../utils/render";

function definition(label: string) {
  const term = screen.getByText(label, { selector: "dt" });
  return term.nextElementSibling!.textContent;
}

describe("EmployeeViewDialog", () => {
  beforeEach(() => {
    replace.mockReset();
    refresh.mockReset();
    updateEmployee.mockReset();
    toastSuccess.mockReset();
    toastError.mockReset();
  });

  it("shows every detail, with \"--\" for an empty value (display only, nothing is saved)", () => {
    renderWithUser(<EmployeeViewDialog employee={RECORD} canEdit={false} lookups={EMPTY_LOOKUPS} closeHref="/employees" />);

    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByRole("heading", { name: "Employee Details" })).toBeTruthy();
    expect(dialog.getByText("Iging DotTech")).toBeTruthy();
    expect(definition("Employee code")).toBe("ITI-001");
    expect(definition("Position")).toBe("Software Engineer");
    expect(definition("Middle name")).toBe("--");
    expect(definition("Gender")).toBe("--");
    expect(screen.queryByText(/not set/i)).toBeNull();
    expect(screen.queryByText(/hrdotnet id/i)).toBeNull();
  });

  it("shows the company", () => {
    renderWithUser(<EmployeeViewDialog employee={RECORD} canEdit={false} lookups={EMPTY_LOOKUPS} closeHref="/employees" />);

    expect(definition("Company")).toBe("Example Company");
  });

  it("closes from the X at the top only: there is no Close button at the bottom", async () => {
    const { user } = renderWithUser(<EmployeeViewDialog employee={RECORD} canEdit lookups={EMPTY_LOOKUPS} closeHref="/employees" />);

    const [close, ...others] = screen.getAllByRole("button", { name: "Close" });
    expect(others).toHaveLength(0);
    await user.click(close!);

    expect(replace).toHaveBeenCalledWith("/employees", { scroll: false });
  });

  it("describes the details, and the edit form, in plain words", async () => {
    const { user } = renderWithUser(<EmployeeViewDialog employee={RECORD} canEdit lookups={EMPTY_LOOKUPS} closeHref="/employees" />);
    expect(screen.getByText("The personal, work, and other information used in this employee's performance reviews.")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Edit Employee" }));

    expect(screen.getByText("Update this employee's information. Fields with * are required.")).toBeTruthy();
  });

  it("has no Edit or Assign Manager button for someone who is not an administrator", () => {
    renderWithUser(<EmployeeViewDialog employee={RECORD} canEdit={false} lookups={EMPTY_LOOKUPS} closeHref="/employees" />);
    expect(screen.queryByRole("button", { name: "Edit Employee" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Assign Manager/i })).toBeNull();
  });

  it("says Assign Manager for an employee without a manager, and Reassign Manager for one with a manager", () => {
    const { unmount } = renderWithUser(<EmployeeViewDialog employee={RECORD} canEdit lookups={EMPTY_LOOKUPS} closeHref="/employees" />);
    expect(screen.getByRole("button", { name: "Assign Manager" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Reassign Manager" })).toBeNull();
    unmount();

    const employee = { ...RECORD, performanceManager: { guid: "11111111-1111-4111-8111-111111111111", name: "Angela Reyes" } };
    renderWithUser(<EmployeeViewDialog employee={employee} canEdit lookups={EMPTY_LOOKUPS} closeHref="/employees" />);
    expect(screen.getByRole("button", { name: "Reassign Manager" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Assign Manager" })).toBeNull();
  });

  it("groups the details as Personal Information, Employment, and Additional Information, with no Reporting card", () => {
    renderWithUser(<EmployeeViewDialog employee={RECORD} canEdit={false} lookups={EMPTY_LOOKUPS} closeHref="/employees" />);

    expect(screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
      "Personal Information",
      "Employment",
      "Additional Information",
    ]);
    const personal = within(screen.getByRole("region", { name: "Personal Information" }));
    for (const label of ["Employee id", "Employee code", "Email", "First name", "Middle name", "Last name", "Suffix"]) {
      expect(personal.getByText(label, { selector: "dt" })).toBeTruthy();
    }
    expect(screen.queryByText(/reporting manager/i)).toBeNull();
  });

  it("shows the status badge beside the profile, and the manager where the status was", () => {
    const employee = { ...RECORD, performanceManager: { guid: "11111111-1111-4111-8111-111111111111", name: "Angela Reyes" } };
    renderWithUser(<EmployeeViewDialog employee={employee} canEdit={false} lookups={EMPTY_LOOKUPS} closeHref="/employees" />);

    const employment = within(screen.getByRole("region", { name: "Employment" }));
    expect(employment.queryByText("Status", { selector: "dt" })).toBeNull();
    const labels = employment.getAllByRole("term").map((term) => term.textContent);
    expect(labels.indexOf("Manager")).toBe(labels.indexOf("Employment status") + 1);
    expect(definition("Manager")).toBe("Angela Reyes");
    expect(within(screen.getByTestId("employee-profile")).getByText("Active")).toBeTruthy();
  });

  it("shows \"--\" for the manager without an assignment", () => {
    renderWithUser(<EmployeeViewDialog employee={RECORD} canEdit={false} lookups={EMPTY_LOOKUPS} closeHref="/employees" />);
    expect(definition("Manager")).toBe("--");
  });

  it("opens Assign Manager for this employee from its button", async () => {
    const { user } = renderWithUser(<EmployeeViewDialog employee={RECORD} canEdit lookups={EMPTY_LOOKUPS} closeHref="/employees" />);

    await user.click(screen.getByRole("button", { name: "Assign Manager" }));

    const assign = await screen.findByRole("dialog", { name: "Assign Manager" });
    expect(within(assign).queryByRole("checkbox")).toBeNull();
    expect(within(assign).getByText("Choose the manager who will review Iging DotTech's performance.")).toBeTruthy();
    // One dialog at a time: the details hide while Assign Manager is open, then come back.
    await vi.waitFor(() => expect(screen.queryByRole("dialog", { name: "Employee Details", hidden: true })).toBeNull());
    await user.click(within(assign).getByRole("button", { name: "Cancel" }));
    expect(await screen.findByRole("dialog", { name: "Employee Details" })).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it("opens Reassign Manager, with the current manager chosen, for an employee with a manager", async () => {
    const employee = { ...RECORD, performanceManager: { guid: "11111111-1111-4111-8111-111111111111", name: "Angela Reyes" } };
    const { user } = renderWithUser(<EmployeeViewDialog employee={employee} canEdit lookups={EMPTY_LOOKUPS} closeHref="/employees" />);

    await user.click(screen.getByRole("button", { name: "Reassign Manager" }));

    const reassign = await screen.findByRole("dialog", { name: "Reassign Manager" });
    expect(within(reassign).queryByRole("checkbox")).toBeNull();
    expect(within(reassign).getByRole("radio", { name: /Angela Reyes/ })).toBeChecked();
  });

  it("lets an administrator edit, with id, code, and company locked, and saves the editable fields", async () => {
    updateEmployee.mockResolvedValue({ ok: true, employee: { ...RECORD, religion: "Catholic" } });
    const { user } = renderWithUser(<EmployeeViewDialog employee={RECORD} canEdit lookups={EMPTY_LOOKUPS} closeHref="/employees" />);

    await user.click(screen.getByRole("button", { name: "Edit Employee" }));

    expect(screen.getByLabelText("Employee id")).toBeDisabled();
    expect(screen.getByLabelText("Employee code")).toBeDisabled();
    expect(screen.getByLabelText("Company")).toBeDisabled();
    expect(screen.queryByLabelText("HRDotNet id")).toBeNull();
    // The manager is set on create; later changes go through Assign Manager.
    expect(screen.queryByRole("combobox", { name: "Manager" })).toBeNull();

    const religion = screen.getByLabelText("Religion");
    await user.clear(religion);
    await user.type(religion, "Catholic");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(updateEmployee).toHaveBeenCalledWith(RECORD.guid, expect.objectContaining({ religion: "Catholic" }));
    expect(refresh).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Edit Employee" })).toBeTruthy();
  });

  it("keeps the form open and shows the API's message on the field only when a save fails", async () => {
    updateEmployee.mockResolvedValue({
      ok: false,
      message: "An employee with this company, code and email already exists",
      fieldErrors: { email: "email is taken" },
    });
    const { user } = renderWithUser(<EmployeeViewDialog employee={RECORD} canEdit lookups={EMPTY_LOOKUPS} closeHref="/employees" />);

    await user.click(screen.getByRole("button", { name: "Edit Employee" }));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("email is taken")).toBeTruthy();
    expect(screen.getByLabelText(/^Email/)).toHaveAttribute("aria-invalid", "true");
    // The message sits on the field, so the box at the top stays away.
    expect(screen.queryByText("An employee with this company, code and email already exists")).toBeNull();
    expect(document.querySelector('[data-slot="alert"]')).toBeNull();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("does not send a draft with a missing required field", async () => {
    const { user } = renderWithUser(<EmployeeViewDialog employee={RECORD} canEdit lookups={EMPTY_LOOKUPS} closeHref="/employees" />);

    await user.click(screen.getByRole("button", { name: "Edit Employee" }));
    await user.clear(screen.getByLabelText(/First name/));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(updateEmployee).not.toHaveBeenCalled();
    expect(screen.getByText("First name is required")).toBeTruthy();
  });

  it("shows a saved Other gender without listing it, and keeps it when Gender is not touched", async () => {
    updateEmployee.mockResolvedValue({ ok: true, employee: RECORD });
    const employee = { ...RECORD, gender: "other" as const };
    const { user } = renderWithUser(<EmployeeViewDialog employee={employee} canEdit lookups={EMPTY_LOOKUPS} closeHref="/employees" />);

    await user.click(screen.getByRole("button", { name: "Edit Employee" }));
    const gender = screen.getByRole("combobox", { name: "Gender" });
    expect(gender.textContent).toContain("Other");
    await user.click(gender);
    const options = within(await screen.findByRole("listbox")).getAllByRole("option").map((option) => option.textContent);
    expect(options).toEqual(["Male", "Female", "Prefer not to say"]);
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(updateEmployee).toHaveBeenCalledWith(RECORD.guid, expect.objectContaining({ gender: "other" }));
  });

  it("edits the saved department and position as text, and saves them unchanged when not touched", async () => {
    updateEmployee.mockResolvedValue({ ok: true, employee: RECORD });
    const { user } = renderWithUser(<EmployeeViewDialog employee={RECORD} canEdit lookups={EMPTY_LOOKUPS} closeHref="/employees" />);

    await user.click(screen.getByRole("button", { name: "Edit Employee" }));
    expect(screen.getByRole("textbox", { name: "Department" })).toHaveValue("Engineering");
    expect(screen.getByRole("textbox", { name: "Position" })).toHaveValue("Software Engineer");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(updateEmployee).toHaveBeenCalledWith(
      RECORD.guid,
      expect.objectContaining({ department: "Engineering", position: "Software Engineer" }),
    );
    expect(toastSuccess).toHaveBeenCalledTimes(1);
    expect(toastSuccess).toHaveBeenCalledWith("Employee updated");
  });

  it("sends a chosen photo as base64 and refuses one over 2 MB", async () => {
    updateEmployee.mockResolvedValue({ ok: true, employee: RECORD });
    const { user } = renderWithUser(<EmployeeViewDialog employee={RECORD} canEdit lookups={EMPTY_LOOKUPS} closeHref="/employees" />);
    await user.click(screen.getByRole("button", { name: "Edit Employee" }));
    const photo = screen.getByLabelText("Photo");

    await user.upload(photo, new File([new Uint8Array(2 * 1024 * 1024 + 1)], "big.png", { type: "image/png" }));
    expect(await screen.findByText("The photo must be 2 MB or smaller")).toBeTruthy();

    await user.upload(photo, new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "me.png", { type: "image/png" }));
    await screen.findByRole("button", { name: "Remove new photo" });
    expect(screen.getByText("me.png")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(updateEmployee).toHaveBeenCalledWith(
      RECORD.guid,
      expect.objectContaining({ photo: expect.stringMatching(/^data:image\/png;base64,/) }),
    );
  });

  it("takes a photo dropped on the photo area and refuses a dropped non-image", async () => {
    const { user } = renderWithUser(<EmployeeViewDialog employee={RECORD} canEdit lookups={EMPTY_LOOKUPS} closeHref="/employees" />);
    await user.click(screen.getByRole("button", { name: "Edit Employee" }));
    const zone = screen.getByText("Choose photo").closest("[data-slot=attachment]") as HTMLElement;

    fireEvent.drop(zone, { dataTransfer: { files: [new File(["%PDF"], "cv.pdf", { type: "application/pdf" })] } });
    expect(await screen.findByText("Choose a JPEG, PNG, or WebP image")).toBeTruthy();

    fireEvent.drop(zone, {
      dataTransfer: { files: [new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "drop.png", { type: "image/png" })] },
    });
    expect(await screen.findByText("drop.png")).toBeTruthy();
  });

  it("shows the user type by its role name and lets an administrator change it", async () => {
    updateEmployee.mockResolvedValue({ ok: true, employee: RECORD });
    const lookups = {
      ...EMPTY_LOOKUPS,
      "user-types": [
        { value: "ADMIN", label: "HR Admin" },
        { value: "MANAGER", label: "Manager" },
        { value: "USER", label: "Employee" },
      ],
    };
    const { user } = renderWithUser(
      <EmployeeViewDialog employee={{ ...RECORD, userType: "USER" }} canEdit lookups={lookups} closeHref="/employees" />,
    );

    expect(definition("User Type")).toBe("Employee");
    await user.click(screen.getByRole("button", { name: "Edit Employee" }));
    expect(screen.getByRole("combobox", { name: /User Type/ }).textContent).toContain("Employee");
    expect(screen.queryByLabelText(/Temporary password/)).toBeNull();
  });

  it("locks User Type for an employee without an account, with no note under it (2026-12-04)", async () => {
    const { user } = renderWithUser(
      <EmployeeViewDialog employee={{ ...RECORD, userType: null }} canEdit lookups={EMPTY_LOOKUPS} closeHref="/employees" />,
    );

    await user.click(screen.getByRole("button", { name: "Edit Employee" }));

    expect(screen.getByLabelText("User Type")).toBeDisabled();
    expect(screen.queryByText("This employee has no account yet.")).toBeNull();
  });

  it("says when the employee cannot be found", () => {
    renderWithUser(<EmployeeViewDialog employee="not_found" canEdit lookups={EMPTY_LOOKUPS} closeHref="/employees" />);
    expect(screen.getByText("This employee could not be found.")).toBeTruthy();
  });
});
