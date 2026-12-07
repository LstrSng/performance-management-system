import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));

const createEmployee = vi.fn();
vi.mock("@/features/employees/services/save-employee", () => ({
  createEmployee: (...args: unknown[]) => createEmployee(...args),
}));
const ANGELA = {
  guid: "11111111-1111-4111-8111-111111111111",
  name: "Angela Reyes",
  employeeCode: "MGR-001",
  department: "Operations",
  position: "Department Manager",
  currentManager: null,
};
vi.mock("@/features/employees/services/assign-manager", () => ({ searchEmployeeChoices: async () => [ANGELA] }));
const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock("@/components/ui/toast", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccess(...args),
    error: (...args: unknown[]) => toastError(...args),
  },
}));


import { EmployeeCreateDialog } from "@/features/employees/components/employee-create-dialog";
import { EMPTY_LOOKUPS } from "@/features/lookups/services/lookup-types";
import { renderWithUser } from "../utils/render";

const LOOKUPS = {
  ...EMPTY_LOOKUPS,
  companies: [{ value: "Example Company", label: "Example Company" }],
  "user-types": [
    { value: "ADMIN", label: "HR Admin" },
    { value: "MANAGER", label: "Manager" },
    { value: "USER", label: "Employee" },
  ],
};

describe("EmployeeCreateDialog", () => {
  beforeEach(() => {
    createEmployee.mockReset();
    push.mockReset();
    toastSuccess.mockReset();
    toastError.mockReset();
  });

  async function fillRequired(user: ReturnType<typeof renderWithUser>["user"]) {
    await user.type(screen.getByRole("textbox", { name: "Employee code" }), "EMP-101");
    await user.type(screen.getByRole("textbox", { name: "Email" }), "maria@example.com");
    await user.type(screen.getByRole("textbox", { name: "First name" }), "Maria");
    await user.type(screen.getByRole("textbox", { name: "Last name" }), "Santos");
    await user.type(screen.getByRole("textbox", { name: "Department" }), "Finance");
    await user.type(screen.getByRole("textbox", { name: "Branch" }), "Main");
    await user.type(screen.getByRole("textbox", { name: "Position" }), "Analyst");
    await user.click(screen.getByRole("combobox", { name: "Employment status" }));
    await user.click(within(await screen.findByRole("listbox")).getByRole("option", { name: "Regular" }));
    await user.click(screen.getByRole("combobox", { name: "Status" }));
    await user.click(within(await screen.findByRole("listbox")).getByRole("option", { name: "Active" }));
    await user.type(screen.getByRole("combobox", { name: "Manager" }), "Ang");
    await user.click(await screen.findByRole("option", { name: /Angela Reyes/ }));
  }

  it("shows a toast once the employee is created", async () => {
    createEmployee.mockResolvedValue({ ok: true, employee: { guid: "22222222-2222-4222-8222-222222222222" } });
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));
    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Create employee" }));

    await vi.waitFor(() => expect(toastSuccess).toHaveBeenCalledTimes(1));
    expect(toastSuccess).toHaveBeenCalledWith("Employee created");
  });

  it("shows no toast when the create fails", async () => {
    createEmployee.mockResolvedValue({ ok: false, message: "Could not save", fieldErrors: {} });
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));
    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Create employee" }));

    await vi.waitFor(() => expect(toastError).toHaveBeenCalledWith("Could not save"));
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it("goes to the listing without opening the details", async () => {
    createEmployee.mockResolvedValue({ ok: true, employee: { guid: "22222222-2222-4222-8222-222222222222" } });
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));
    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Create employee" }));

    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/employees", { scroll: false }));
    expect(push.mock.calls[0][0]).not.toContain("employee=");
  });

  it("generates the id, keeps hrdotnetId disabled, and has no account fields", async () => {
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));

    expect(screen.getByText("Add an employee to the performance management system. Fields with * are required.")).toBeTruthy();
    const id = screen.getByLabelText("Employee id");
    expect(id).toBeDisabled();
    expect(id.getAttribute("placeholder")).toBe("Auto-generated");
    expect(screen.getByLabelText("HRDotNet id")).toBeDisabled();
    expect((screen.getByRole("textbox", { name: /Company/ }) as HTMLInputElement).value).toBe("Example Company");
    expect(screen.getByRole("combobox", { name: "Manager" })).toBeTruthy();
    const effectiveDate = screen.getByLabelText(/Assignment effective date/) as HTMLInputElement;
    expect(effectiveDate.value).toBe(new Date().toLocaleDateString("en-CA"));
    // A date picker with past dates disabled.
    expect(effectiveDate).not.toHaveAttribute("readonly");
    expect(effectiveDate).toHaveAttribute("min", new Date().toLocaleDateString("en-CA"));
    const dateCell = effectiveDate.closest("[data-testid=manager-effective-date]")?.className;
    expect(dateCell).not.toContain("mx-auto");
    expect(dateCell).toContain("sm:col-start-2");
    expect(screen.queryByText("Optional. Assigned from today.")).toBeNull();
    expect(screen.queryByLabelText(/Username/)).toBeNull();
    expect(screen.queryByLabelText(/password/i)).toBeNull();
  });

  it("groups the form like Employee Details", async () => {
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));

    // FormSection is a fieldset: its title is the legend.
    const titles = [...document.querySelectorAll("fieldset > legend")].map((legend) => legend.textContent);
    expect(titles).toEqual(["Personal Information", "Employment", "Additional Information"]);
    const employment = within(screen.getByRole("group", { name: "Employment" }));
    const labels = employment.getAllByText(/./, { selector: "label" }).map((label) => label.textContent);
    expect(labels).toEqual([
      "Company*",
      "Department*",
      "Branch*",
      "Division",
      "Position*",
      "Employment status*",
      "Manager*",
      "User Type*",
      "Status*",
      "Assignment effective date*",
    ]);
  });

  it("marks every required field with a red asterisk and no space", async () => {
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));

    const required = ["Employee code", "Email", "First name", "Last name", "Company", "Department", "Branch", "Position", "Employment status", "Status", "Manager", "Assignment effective date"];
    const labels = [...document.querySelectorAll("label")];
    for (const name of required) {
      const label = labels.find((element) => element.firstChild?.textContent === name);
      expect(label?.textContent).toBe(`${name}*`);
      expect(label?.querySelector('[data-slot="required-mark"]')?.className).toContain("text-(color:--pms-feedback-error)");
      expect(label?.className).toContain("gap-0");
    }
  });

  it("takes department, division, and position as typed text", async () => {
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));

    expect(screen.getByRole("textbox", { name: "Department" })).toHaveAttribute("aria-required", "true");
    expect(screen.getByRole("textbox", { name: "Division" })).not.toHaveAttribute("aria-required");
    expect(screen.getByRole("textbox", { name: "Position" })).toHaveAttribute("aria-required", "true");
  });

  it("is the primary (blue) header button, now that Assign Manager left the header (2026-12-02)", () => {
    renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    expect(screen.getByRole("button", { name: "Create Employee" }).className).toContain("bg-primary");
  });

  /** The red box at the top of the form; field messages use FieldError instead. */
  const topAlert = () => document.querySelector('[data-slot="alert"]');

  it("shows a taken employee code under Employee code, with no box at the top", async () => {
    const message = "Employee code already exists";
    createEmployee.mockResolvedValue({ ok: false, message, fieldErrors: { employeeCode: message } });
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));
    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Create employee" }));

    const code = screen.getByRole("textbox", { name: "Employee code" });
    await vi.waitFor(() => expect(code).toHaveAttribute("aria-invalid", "true"));
    expect(screen.getByText(message)).toBeTruthy();
    expect(topAlert()).toBeNull();
  });

  it("shows only the field messages when required fields are empty", async () => {
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));
    await user.click(screen.getByRole("button", { name: "Create employee" }));

    expect(await screen.findByText("First name is required")).toBeTruthy();
    expect(screen.queryByText("Check the highlighted fields.")).toBeNull();
    expect(topAlert()).toBeNull();
  });

  it("shows every required-field message at once after one click on Create employee", async () => {
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));
    await user.click(screen.getByRole("button", { name: "Create employee" }));

    for (const message of [
      "Employee code is required",
      "Enter a valid email address",
      "First name is required",
      "Last name is required",
      "Department is required",
      "Branch is required",
      "Position is required",
      "Choose an employment status",
      "Choose a status",
      "Choose a manager",
    ]) {
      expect(await screen.findByText(message)).toBeTruthy();
    }
    expect(createEmployee).not.toHaveBeenCalled();
  });

  it("shows every field the server rejects at once", async () => {
    createEmployee.mockResolvedValue({
      ok: false,
      message: "The request contains invalid fields.",
      fieldErrors: {
        employeeCode: "Employee code already exists",
        managerEffectiveDate: "Effective date cannot be before today",
        managerId: "Choose an active employee in your company",
      },
    });
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));
    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Create employee" }));

    expect(await screen.findByText("Employee code already exists")).toBeTruthy();
    expect(screen.getByText("Effective date cannot be before today")).toBeTruthy();
    expect(screen.getByText("Choose an active employee in your company")).toBeTruthy();
    expect(toastError).not.toHaveBeenCalled();
  });

  it("shows an error that names no field as a toast, never above Personal Information", async () => {
    createEmployee.mockResolvedValue({ ok: false, message: "Could not save", fieldErrors: {} });
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));
    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Create employee" }));

    await vi.waitFor(() => expect(toastError).toHaveBeenCalledWith("Could not save"));
    expect(topAlert()).toBeNull();
    expect(screen.getByRole("button", { name: "Create employee" })).toBeTruthy();
  });

  it("takes only numbers in Mobile number", async () => {
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));
    const mobile = screen.getByRole("textbox", { name: "Mobile number" });
    await user.type(mobile, "+63 917-abc4567");

    expect(mobile).toHaveValue("639174567");
  });

  it("offers only Male, Female, and Prefer not to say for Gender", async () => {
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));
    await user.click(screen.getByRole("combobox", { name: "Gender" }));

    const options = within(await screen.findByRole("listbox")).getAllByRole("option").map((option) => option.textContent);
    expect(options).toEqual(["Male", "Female", "Prefer not to say"]);
  });

  it.each(["Gender", "Marital status", "Blood type"])("leaves %s blank until one is picked, with no None to pick", async (label) => {
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));
    const select = screen.getByRole("combobox", { name: label });
    expect(select.textContent).not.toMatch(/None|Select an option/);
    await user.click(select);

    const options = within(await screen.findByRole("listbox")).getAllByRole("option").map((option) => option.textContent);
    expect(options).not.toContain("None");
  });

  it("offers User Type as the Details dropdown, starting at Employee, after Manager in Employment", async () => {
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));

    const userType = screen.getByRole("combobox", { name: /User Type/ });
    expect(userType.textContent).toContain("Employee");
    expect(screen.queryByText(/Not saved yet/)).toBeNull();
    expect(screen.getByRole("group", { name: "Employment" }).contains(userType)).toBe(true);
    const manager = screen.getByRole("combobox", { name: "Manager" });
    const status = screen.getByRole("combobox", { name: /^Status/ });
    expect(manager.compareDocumentPosition(userType) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(userType.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await user.click(userType);
    const options = within(await screen.findByRole("listbox")).getAllByRole("option").map((option) => option.textContent);
    expect(options).toEqual(["HR Admin", "Manager", "Employee"]);
  });

  it("does not send without the required fields", async () => {
    const { user } = renderWithUser(<EmployeeCreateDialog lookups={LOOKUPS} />);

    await user.click(screen.getByRole("button", { name: "Create Employee" }));
    await user.click(screen.getByRole("button", { name: "Create employee" }));

    expect(createEmployee).not.toHaveBeenCalled();
    expect(await screen.findByText("First name is required")).toBeTruthy();
    expect(screen.getByText("Employee code is required")).toBeTruthy();
    expect(screen.getByText("Position is required")).toBeTruthy();
    expect(screen.getByRole("combobox", { name: /Manager/ })).toHaveAttribute("aria-required", "true");
    expect(screen.getByText("Choose a manager")).toBeTruthy();
  });
});