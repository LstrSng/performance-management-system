import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieGet = vi.fn();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: cookieGet }) }));

const postCreateEmployee = vi.fn();
const postUpdateEmployee = vi.fn();
vi.mock("@/features/employees/api/employee-requests", () => ({
  postCreateEmployee: (...args: unknown[]) => postCreateEmployee(...args),
  postUpdateEmployee: (...args: unknown[]) => postUpdateEmployee(...args),
}));

import { createApiError } from "@pms/shared-types";

import { draftFromEmployee, EMPTY_EMPLOYEE_DRAFT } from "@/features/employees/services/employee-requests";
import { createEmployee, updateEmployee } from "@/features/employees/services/save-employee";
import { RECORD } from "../utils/employee-fixtures";

const DRAFT = {
  ...EMPTY_EMPLOYEE_DRAFT,
  employeeCode: "EMP-101",
  email: "maria@example.com",
  firstName: "Maria",
  lastName: "Santos",
  company: "Example Company",
  department: "Finance",
  position: "Analyst",
  branch: "Main",
  employmentStatus: "regular",
  status: "active",
  managerId: "11111111-1111-4111-8111-111111111111",
  managerEffectiveDate: "2099-12-15",
  userType: "USER",
};

function apiError(status: number, message: string, details: { field: string; code: string; message: string }[] = []) {
  return createApiError({ status, message, details, correlationId: "c-1" });
}

describe("createEmployee", () => {
  beforeEach(() => {
    cookieGet.mockReset().mockReturnValue({ value: "token" });
    postCreateEmployee.mockReset();
  });

  it("posts the checked body and returns the saved employee", async () => {
    postCreateEmployee.mockResolvedValue({ status: 200, data: { ...RECORD, hrdotnetId: null } });

    const result = await createEmployee(DRAFT);

    expect(postCreateEmployee).toHaveBeenCalledWith(
      "token",
      expect.objectContaining({ employeeCode: "EMP-101", middleName: null, userType: "USER" }),
    );
    expect(postCreateEmployee.mock.calls[0]![1]).not.toHaveProperty("id");
    expect(result).toEqual({ ok: true, employee: RECORD });
  });

  it("returns field errors and sends nothing when the draft is invalid", async () => {
    const result = await createEmployee({ ...DRAFT, email: "bad", firstName: "" });

    expect(postCreateEmployee).not.toHaveBeenCalled();
    expect(result).toMatchObject({ ok: false, fieldErrors: { email: expect.any(String), firstName: expect.any(String) } });
  });

  it("puts a taken employee code on the employeeCode field", async () => {
    const message = "Employee code already exists";
    postCreateEmployee.mockResolvedValue({
      status: 409,
      data: apiError(409, message, [{ field: "employeeCode", code: "DUPLICATE", message }]),
    });

    expect(await createEmployee(DRAFT)).toMatchObject({ ok: false, message, fieldErrors: { employeeCode: message } });
  });

  it("shows the API's conflict message on a duplicate", async () => {
    postCreateEmployee.mockResolvedValue({ status: 409, data: apiError(409, "Employee id already exists") });

    expect(await createEmployee(DRAFT)).toEqual({ ok: false, message: "Employee id already exists", fieldErrors: {} });
  });

  it("puts each rejected field's message on that field", async () => {
    postCreateEmployee.mockResolvedValue({
      status: 400,
      data: apiError(400, "The request contains invalid fields.", [
        { field: "email", code: "IS_EMAIL", message: "email must be an email" },
      ]),
    });

    expect(await createEmployee(DRAFT)).toEqual({
      ok: false,
      message: "The request contains invalid fields.",
      fieldErrors: { email: "email must be an email" },
    });
  });

  it("keeps every field of a 400 with several details, first message per field", async () => {
    postCreateEmployee.mockResolvedValue({
      status: 400,
      data: apiError(400, "The request contains invalid fields.", [
        { field: "photo", code: "INVALID", message: "photo must be a base64 JPEG, PNG, or WebP image" },
        { field: "photo", code: "INVALID", message: "photo must be 2 MB or smaller" },
        { field: "employeeCode", code: "DUPLICATE", message: "Employee code already exists" },
      ]),
    });

    expect(await createEmployee(DRAFT)).toEqual({
      ok: false,
      message: "The request contains invalid fields.",
      fieldErrors: {
        photo: "photo must be a base64 JPEG, PNG, or WebP image",
        employeeCode: "Employee code already exists",
      },
    });
  });

  it("puts a 403 that names a field on that field, such as another company", async () => {
    const message = "You can only create employees in your own company";
    postCreateEmployee.mockResolvedValue({
      status: 403,
      data: apiError(403, message, [{ field: "company", code: "FORBIDDEN", message }]),
    });

    expect(await createEmployee(DRAFT)).toEqual({ ok: false, message, fieldErrors: { company: message } });
  });

  it.each([
    [401, /log in again/i],
    [403, /only administrators/i],
  ])("explains a %i", async (status, text) => {
    postCreateEmployee.mockResolvedValue({ status, data: {} });
    const result = await createEmployee(DRAFT);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.message).toMatch(text);
  });
});

describe("updateEmployee", () => {
  beforeEach(() => {
    cookieGet.mockReset().mockReturnValue({ value: "token" });
    postUpdateEmployee.mockReset();
  });

  it("sends only the editable fields of the employee's guid", async () => {
    postUpdateEmployee.mockResolvedValue({ status: 200, data: RECORD });

    await updateEmployee(RECORD.guid, { ...draftFromEmployee(RECORD), employeeCode: "CHANGED" });

    const [, guid, body] = postUpdateEmployee.mock.calls[0]!;
    expect(guid).toBe(RECORD.guid);
    expect(body).not.toHaveProperty("employeeCode");
    expect(body).not.toHaveProperty("company");
    expect(body).not.toHaveProperty("id");
  });

  it("refuses an id that is not a guid", async () => {
    const result = await updateEmployee("21", draftFromEmployee(RECORD));
    expect(result.ok).toBe(false);
    expect(postUpdateEmployee).not.toHaveBeenCalled();
  });
});
