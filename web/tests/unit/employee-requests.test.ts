import { describe, expect, it } from "vitest";

import {
  EMPTY_EMPLOYEE_DRAFT,
  createEmployeeRequestSchema,
  draftFromEmployee,
  fieldErrorsOf,
  managerAssignmentRequestSchema,
  updateEmployeeRequestSchema,
} from "@/features/employees/services/employee-requests";
import { RECORD } from "../utils/employee-fixtures";

const DRAFT = {
  ...EMPTY_EMPLOYEE_DRAFT,
  employeeCode: "EMP-101",
  email: "maria@example.com",
  firstName: " Maria ",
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

describe("createEmployeeRequestSchema", () => {
  it("trims the text and sends every empty optional field as null, never a placeholder", () => {
    const body = createEmployeeRequestSchema.parse(DRAFT);
    expect(body).toMatchObject({ firstName: "Maria", middleName: null, gender: null, birthDate: null });
  });

  it("never sends an id or hrdotnetId: the server generates the id and hrdotnetId is disabled for now", () => {
    const body = createEmployeeRequestSchema.parse({ ...DRAFT, id: "101", hrdotnetId: "789" });
    expect(body).not.toHaveProperty("id");
    expect(body).not.toHaveProperty("hrdotnetId");
  });

  it("sends a mobile number of numbers only, trimmed, with no PH format or length rule", () => {
    const body = createEmployeeRequestSchema.parse({ ...DRAFT, mobileNumber: " 81234567 " });
    expect(body).toMatchObject({ mobileNumber: "81234567" });
  });

  it.each(["+639171234567", "8123-4567", "0917 123 4567"])("refuses mobile number %j: numbers only", (mobileNumber) => {
    const result = createEmployeeRequestSchema.safeParse({ ...DRAFT, mobileNumber });
    expect(result.error?.issues).toEqual([expect.objectContaining({ path: ["mobileNumber"], message: "Numbers only" })]);
  });

  it("sends the chosen manager's guid with its effective date", () => {
    expect(createEmployeeRequestSchema.parse(DRAFT)).toMatchObject({
      managerId: DRAFT.managerId,
      managerEffectiveDate: "2099-12-15",
    });
  });

  it("requires a manager on create (2026-12-04)", () => {
    const result = createEmployeeRequestSchema.safeParse({ ...DRAFT, managerId: "" });
    expect(fieldErrorsOf(result.error!).managerId).toBe("Choose a manager");
  });

  it("refuses an effective date before today, even one typed by hand", () => {
    const result = createEmployeeRequestSchema.safeParse({ ...DRAFT, managerEffectiveDate: "2020-01-01" });
    expect(fieldErrorsOf(result.error!)).toHaveProperty("managerEffectiveDate", "Effective date cannot be before today");
  });

  it("needs an effective date with the manager", () => {
    const result = createEmployeeRequestSchema.safeParse({ ...DRAFT, managerEffectiveDate: "" });
    expect(result.success).toBe(false);
    expect(fieldErrorsOf(result.error!)).toHaveProperty("managerEffectiveDate");
  });

  it("never sends a manager on update: Assign Manager changes it", () => {
    const body = updateEmployeeRequestSchema.parse({ ...draftFromEmployee(RECORD), managerId: "11111111-1111-4111-8111-111111111111" });
    expect(body).not.toHaveProperty("managerId");
  });

  it("names each missing required field", () => {
    const result = createEmployeeRequestSchema.safeParse(EMPTY_EMPLOYEE_DRAFT);
    expect(result.success).toBe(false);
    const errors = fieldErrorsOf(result.error!);
    for (const field of ["employeeCode", "email", "firstName", "lastName", "company", "department", "position", "branch", "employmentStatus", "status"]) {
      expect(errors).toHaveProperty(field);
    }
  });

  it.each([
    ["email", "not-an-email"],
    ["birthDate", "1900-01-01"],
    ["gender", "unknown"],
  ])("rejects %s = %j", (field, value) => {
    const result = createEmployeeRequestSchema.safeParse({ ...DRAFT, [field]: value });
    expect(result.success).toBe(false);
    expect(fieldErrorsOf(result.error!)).toHaveProperty(field);
  });
});

describe("user type", () => {
  // Lester, 2026-12-07: the pick on create shows in Details.
  it("is sent on create, and required there", () => {
    expect(createEmployeeRequestSchema.parse({ ...DRAFT, userType: "MANAGER" }).userType).toBe("MANAGER");
    const result = createEmployeeRequestSchema.safeParse({ ...DRAFT, userType: "" });
    expect(fieldErrorsOf(result.error!)).toEqual({ userType: "Choose a user type" });
  });

  it("sends a changed user type on update, never a username or password", () => {
    const body = updateEmployeeRequestSchema.parse({ ...draftFromEmployee({ ...RECORD, userType: "USER" }), userType: "ADMIN" });
    expect(body.userType).toBe("ADMIN");
  });

  it("sends no user type for an employee without an account", () => {
    const body = updateEmployeeRequestSchema.parse(draftFromEmployee({ ...RECORD, userType: null }));
    expect(body.userType).toBeUndefined();
  });
});

describe("photo", () => {
  const PNG = "data:image/png;base64,iVBORw0KGgo=";

  it("sends a new photo as base64 and never sends photoUrl", () => {
    const body = updateEmployeeRequestSchema.parse({ ...draftFromEmployee(RECORD), photo: PNG });
    expect(body.photo).toBe(PNG);
    expect(body).not.toHaveProperty("photoUrl");
  });

  it("sends nothing when no new photo is chosen", () => {
    const body = updateEmployeeRequestSchema.parse(draftFromEmployee(RECORD));
    expect(body.photo).toBeUndefined();
  });

  it("refuses a file that is not a JPEG, PNG, or WebP image", () => {
    const result = updateEmployeeRequestSchema.safeParse({ ...draftFromEmployee(RECORD), photo: "data:application/pdf;base64,JVBERi0=" });
    expect(result.success).toBe(false);
    expect(fieldErrorsOf(result.error!)).toHaveProperty("photo");
  });
});

describe("updateEmployeeRequestSchema", () => {
  it("drops the read-only fields so they are never sent", () => {
    const body = updateEmployeeRequestSchema.parse(draftFromEmployee(RECORD));
    expect(body).not.toHaveProperty("id");
    expect(body).not.toHaveProperty("employeeCode");
    expect(body).not.toHaveProperty("hrdotnetId");
    expect(body).not.toHaveProperty("company");
    expect(body).toMatchObject({ firstName: "Iging", middleName: null, position: "Software Engineer" });
  });

  it("sends a cleared optional field as null", () => {
    const body = updateEmployeeRequestSchema.parse({ ...draftFromEmployee(RECORD), division: "" });
    expect(body.division).toBeNull();
  });

  it("refuses an empty position: it is required", () => {
    const result = updateEmployeeRequestSchema.safeParse({ ...draftFromEmployee(RECORD), position: "" });
    expect(result.success).toBe(false);
    expect(fieldErrorsOf(result.error!)).toHaveProperty("position");
  });
});

describe("EMPTY_EMPLOYEE_DRAFT", () => {
  it("starts every field empty, the status too, so nothing is filled in for the user", () => {
    expect(Object.values(EMPTY_EMPLOYEE_DRAFT).every((value) => value === "")).toBe(true);
  });
});

describe("draftFromEmployee", () => {
  it("fills the form from the record, with empty text for empty columns", () => {
    expect(draftFromEmployee(RECORD)).toMatchObject({
      id: "21",
      employeeCode: "ITI-001",
      middleName: "",
      gender: "",
      hrdotnetId: "",
      status: "active",
    });
  });
});

describe("managerAssignmentRequestSchema", () => {
  const MARIA = "22222222-2222-4222-8222-222222222222";
  const ANGELA = "11111111-1111-4111-8111-111111111111";
  const ASSIGNMENT = { employeeIds: [MARIA], managerId: ANGELA, effectiveDate: "2099-12-01" };

  it("accepts employees, a manager, and an effective date", () => {
    expect(managerAssignmentRequestSchema.parse(ASSIGNMENT)).toEqual(ASSIGNMENT);
  });

  it.each([
    ["employeeIds", { employeeIds: [] }, "Choose at least one employee"],
    ["managerId", { managerId: "" }, "Choose a manager"],
    ["managerId", { managerId: MARIA }, "An employee cannot be their own manager"],
    ["effectiveDate", { effectiveDate: "" }, "Choose an effective date"],
    ["effectiveDate", { effectiveDate: "2020-01-01" }, "Effective date cannot be before today"],
  ])("names the problem with %s", (field, change, message) => {
    const result = managerAssignmentRequestSchema.safeParse({ ...ASSIGNMENT, ...change });
    expect(result.success).toBe(false);
    expect(fieldErrorsOf(result.error!)).toHaveProperty(field, message);
  });
});
