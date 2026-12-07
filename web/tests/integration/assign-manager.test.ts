import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieGet = vi.fn();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: cookieGet }) }));

const fetchEmployees = vi.fn();
const postManagerAssignment = vi.fn();
vi.mock("@/features/employees/api/employee-requests", () => ({
  fetchEmployees: (...args: unknown[]) => fetchEmployees(...args),
  postManagerAssignment: (...args: unknown[]) => postManagerAssignment(...args),
}));

import { createApiError } from "@pms/shared-types";

import { assignManager, searchEmployeeChoices } from "@/features/employees/services/assign-manager";
import { RECORD } from "../utils/employee-fixtures";

const ANGELA = "11111111-1111-4111-8111-111111111111";
const ASSIGNMENT = { employeeIds: [RECORD.guid], managerId: ANGELA, effectiveDate: "2099-12-01" };

function page(items: unknown[]) {
  return { status: 200, data: { items, page: 1, pageSize: 20, pageCount: 1, total: items.length } };
}

describe("searchEmployeeChoices", () => {
  beforeEach(() => {
    cookieGet.mockReset().mockReturnValue({ value: "token" });
    fetchEmployees.mockReset();
  });

  it("searches the first 20 employees and keeps what the lookup shows", async () => {
    fetchEmployees.mockResolvedValue(page([{ ...RECORD, performanceManager: { guid: ANGELA, name: "Angela Reyes" } }]));

    await expect(searchEmployeeChoices("iging")).resolves.toEqual([
      {
        guid: RECORD.guid,
        name: "Iging DotTech",
        employeeCode: "ITI-001",
        department: "Engineering",
        position: "Software Engineer",
        currentManager: "Angela Reyes",
      },
    ]);
    expect(fetchEmployees).toHaveBeenCalledWith("token", "page=1&pageSize=20&search=iging");
  });

  it("lists only active employees as managers, and an employee with no manager has none", async () => {
    fetchEmployees.mockResolvedValue(page([{ ...RECORD, performanceManager: null }]));

    const [choice] = await searchEmployeeChoices("", { activeOnly: true });

    expect(choice?.currentManager).toBeNull();
    expect(fetchEmployees).toHaveBeenCalledWith("token", "page=1&pageSize=20&status=active");
  });

  it("finds nothing when signed out or when the API fails", async () => {
    cookieGet.mockReturnValue(undefined);
    await expect(searchEmployeeChoices("iging")).resolves.toEqual([]);

    cookieGet.mockReturnValue({ value: "token" });
    fetchEmployees.mockResolvedValue({ status: 403, data: {} });
    await expect(searchEmployeeChoices("iging")).resolves.toEqual([]);
  });
});

describe("assignManager", () => {
  beforeEach(() => {
    cookieGet.mockReset().mockReturnValue({ value: "token" });
    postManagerAssignment.mockReset();
  });

  it("posts the checked assignment", async () => {
    postManagerAssignment.mockResolvedValue({ status: 200, data: [] });

    await expect(assignManager(ASSIGNMENT)).resolves.toEqual({ ok: true });
    expect(postManagerAssignment).toHaveBeenCalledWith("token", ASSIGNMENT);
  });

  it("does not post an assignment the schema refuses", async () => {
    const result = await assignManager({ ...ASSIGNMENT, managerId: RECORD.guid });

    expect(result).toEqual({
      ok: false,
      message: "An employee cannot be their own manager",
      fieldErrors: { managerId: "An employee cannot be their own manager" },
    });
    expect(postManagerAssignment).not.toHaveBeenCalled();
  });

  it("shows the API's reason, such as a reporting loop", async () => {
    postManagerAssignment.mockResolvedValue({
      status: 400,
      data: createApiError({ status: 400, message: "This assignment creates a reporting loop", details: [], correlationId: "c-1" }),
    });

    await expect(assignManager(ASSIGNMENT)).resolves.toEqual({
      ok: false,
      message: "This assignment creates a reporting loop",
      fieldErrors: {},
    });
  });

  it("names the field the API rejected, so the dialog shows it under that input", async () => {
    postManagerAssignment.mockResolvedValue({
      status: 400,
      data: createApiError({
        status: 400,
        message: "Effective date cannot be before today",
        details: [
          { field: "effectiveDate", code: "INVALID", message: "Effective date cannot be before today" },
          { field: "employeeIds", code: "INVALID", message: "Not a field of the dialog" },
        ],
        correlationId: "c-2",
      }),
    });

    await expect(assignManager(ASSIGNMENT)).resolves.toEqual({
      ok: false,
      message: "Effective date cannot be before today",
      fieldErrors: { effectiveDate: "Effective date cannot be before today" },
    });
  });

  it("names no field when the session ended", async () => {
    cookieGet.mockReturnValue(undefined);

    await expect(assignManager(ASSIGNMENT)).resolves.toEqual({
      ok: false,
      message: "Your session ended. Log in again to assign a manager.",
      fieldErrors: {},
    });
  });

  it("says who may assign when the account is not an administrator", async () => {
    postManagerAssignment.mockResolvedValue({ status: 403, data: {} });

    await expect(assignManager(ASSIGNMENT)).resolves.toEqual({
      ok: false,
      message: "Only administrators can assign managers.",
      fieldErrors: {},
    });
  });
});
