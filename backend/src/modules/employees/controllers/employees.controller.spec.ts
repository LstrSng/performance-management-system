import { BadRequestException, ForbiddenException } from "@nestjs/common";
import { GUARDS_METADATA } from "@nestjs/common/constants.js";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { User } from "../../auth/entities/user.entity.js";
import { EmployeeService } from "../services/employee.service.js";
import { EmployeeController, parseGuid } from "./employees.controller.js";
import { CreateEmployeeDto } from "../dtos/create-employee.dto.js";
import { UpdateEmployeeDto } from "../dtos/update-employee.dto.js";
import { CreateManagerAssignmentDto } from "../dtos/create-manager-assignment.dto.js";
import { AdminRoleGuard } from "../guards/admin-role.guard.js";

const REQUEST = { user: { userId: "9" } };
const SCOPE = { company: "Example Company" };

describe("EmployeeController.findAll", () => {
  const findAll = vi.fn();
  const accessScope = vi.fn();
  let controller: EmployeeController;

  beforeEach(async () => {
    findAll.mockReset();
    accessScope.mockReset().mockResolvedValue(SCOPE);
    const moduleRef = await Test.createTestingModule({
      controllers: [EmployeeController],
      providers: [
        { provide: EmployeeService, useValue: { findAll, accessScope } },
        { provide: getRepositoryToken(User), useValue: {} },
      ],
    }).compile();
    controller = moduleRef.get(EmployeeController);
  });

  it.each([
    { query: {}, page: 1, pageSize: 10 },
    { query: { page: "2", pageSize: "50" }, page: 2, pageSize: 50 },
  ])("forwards validated pagination values ($page, $pageSize)", async ({ query, page, pageSize }) => {
    const result = { items: [], page, pageSize, pageCount: 0, total: 0 };
    findAll.mockResolvedValue(result);

    await expect(controller.findAll(REQUEST, query)).resolves.toEqual(result);
    expect(findAll).toHaveBeenCalledWith({ page, pageSize }, SCOPE);
  });

  it("forwards the trimmed filters", async () => {
    findAll.mockResolvedValue({ items: [], page: 1, pageSize: 10, pageCount: 0, total: 0 });

    await controller.findAll(REQUEST, {
      search: "  maria ",
      department: " Finance ",
      position: " Analyst ",
      employmentStatus: "regular",
      status: "active",
      assignmentStatus: "pending",
    });

    expect(findAll).toHaveBeenCalledWith({
      page: 1,
      pageSize: 10,
      search: "maria",
      department: "Finance",
      position: "Analyst",
      employmentStatus: "regular",
      status: "active",
      assignmentStatus: "pending",
    }, SCOPE);
  });

  it("drops a blank filter instead of filtering on an empty value", async () => {
    findAll.mockResolvedValue({ items: [], page: 1, pageSize: 10, pageCount: 0, total: 0 });

    await controller.findAll(REQUEST, { search: "   ", department: "" });

    expect(findAll).toHaveBeenCalledWith({ page: 1, pageSize: 10 }, SCOPE);
  });

  it.each([
    { page: "0" },
    { page: "1.5" },
    { page: "9007199254740992" },
    { page: ["1", "2"] },
    { pageSize: "0" },
    { pageSize: "101" },
    { pageSize: "" },
    { employmentStatus: "intern" },
    { status: "archived" },
    { assignmentStatus: "blocked" },
    { assignmentStatus: "cancelled" },
    { search: "x".repeat(101) },
    { search: ["a", "b"] },
  ])("rejects invalid pagination or filters before reading employees (%j)", async (query) => {
    await expect(controller.findAll(REQUEST, query)).rejects.toThrow(BadRequestException);
    expect(findAll).not.toHaveBeenCalled();
  });

  it("reads the scope of the signed-in account and lists nothing when it is refused", async () => {
    accessScope.mockRejectedValue(new ForbiddenException());

    await expect(controller.findAll(REQUEST, {})).rejects.toBeInstanceOf(ForbiddenException);
    expect(accessScope).toHaveBeenCalledWith("9");
    expect(findAll).not.toHaveBeenCalled();
  });
});

describe("EmployeeController.getById", () => {
  const findById = vi.fn();
  const userTypeOf = vi.fn();
  const performanceManagerOf = vi.fn();
  const accessScope = vi.fn();
  let controller: EmployeeController;

  beforeEach(async () => {
    findById.mockReset();
    accessScope.mockReset().mockResolvedValue(SCOPE);
    const moduleRef = await Test.createTestingModule({
      controllers: [EmployeeController],
      providers: [
        { provide: EmployeeService, useValue: { findById, accessScope, userTypeOf, performanceManagerOf } },
        { provide: getRepositoryToken(User), useValue: {} },
      ],
    }).compile();
    controller = moduleRef.get(EmployeeController);
  });

  it("returns every column except hrdotnetId, with empty columns kept as null, the user type and the performance manager", async () => {
    const guid = "284ddc9e-ebe4-468d-945f-fb18af72e622";
    const employee = { id: "21", guid, firstName: "Maria", hrdotnetId: "1", middleName: null };
    const manager = { guid: "11111111-1111-4111-8111-111111111111", name: "Angela Reyes" };
    findById.mockResolvedValue(employee);
    userTypeOf.mockResolvedValue("MANAGER");
    performanceManagerOf.mockResolvedValue(manager);

    const result = await controller.getById(REQUEST, guid);

    expect(findById).toHaveBeenCalledWith(guid, SCOPE);
    expect(userTypeOf).toHaveBeenCalledWith("21");
    expect(performanceManagerOf).toHaveBeenCalledWith(employee);
    expect(result).toEqual({
      id: "21",
      guid,
      firstName: "Maria",
      middleName: null,
      userType: "MANAGER",
      performanceManager: manager,
    });
    expect(result).not.toHaveProperty("hrdotnetId");
  });
});

describe("EmployeeController guards", () => {
  const guardsOf = (method: keyof EmployeeController) =>
    (Reflect.getMetadata(GUARDS_METADATA, EmployeeController.prototype[method]) ?? []) as unknown[];

  it("lets a manager open a team member: the detail route checks scope, not the admin role", () => {
    expect(guardsOf("getById")).not.toContain(AdminRoleGuard);
  });

  it.each(["create", "update", "assignManager"] as const)("keeps %s for HR administrators only", (method) => {
    expect(guardsOf(method)).toContain(AdminRoleGuard);
  });
});

/** The options of the global ValidationPipe in main.ts. */
/** A 1x1 PNG as the form sends it. */
const PNG_PHOTO =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

async function checkCreate(body: Record<string, unknown>) {
  const dto = plainToInstance(CreateEmployeeDto, body);
  const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
  return { dto, fields: errors.map((error) => error.property) };
}

const createRequired = {
  email: "maria@example.com",
  employeeCode: "EMP-001",
  firstName: "Maria",
  lastName: "Santos",
  company: "Example Company",
  department: "Finance",
  position: "Analyst",
  branch: "Main",
  employmentStatus: "regular",
  managerId: "11111111-1111-4111-8111-111111111111",
  userType: "USER",
};

/** Maria Santos and Ramon Reyes in packages/database/seeds/employees.sql: guid shape, but version digit 0. */
const SEEDED_GUID = "00000000-0000-0000-0000-000000000022";
const OTHER_SEEDED_GUID = "00000000-0000-0000-0000-000000000023";

describe("parseGuid", () => {
  it("passes a seeded guid that is not a standard uuid", () => {
    expect(parseGuid.transform(SEEDED_GUID, { type: "param" })).toBe(SEEDED_GUID);
  });

  it.each(["12", "not-a-guid", "00000000-0000-0000-0000-00000000002"])("refuses %j", (value) => {
    expect(() => parseGuid.transform(value, { type: "param" })).toThrow(BadRequestException);
  });
});

describe("CreateEmployeeDto", () => {
  it("accepts a seeded guid that is not a standard uuid as the manager", async () => {
    expect((await checkCreate({ ...createRequired, managerId: SEEDED_GUID })).fields).toEqual([]);
  });

  it("accepts the required columns alone", async () => {
    expect((await checkCreate(createRequired)).fields).toEqual([]);
  });

  it("accepts every optional column of pms.employees", async () => {
    const { fields } = await checkCreate({
      ...createRequired,
      hrdotnetId: "789",
      position: "Analyst",
      division: "Operations",
      status: "inactive",
      middleName: "Reyes",
      suffix: "Jr.",
      mobileNumber: "09171234567",
      gender: "female",
      birthDate: "1995-04-12",
      placeOfBirth: "Manila",
      maritalStatus: "single",
      nationality: "Filipino",
      religion: "Catholic",
      bloodType: "O+",
      photo: PNG_PHOTO,
    });
    expect(fields).toEqual([]);
  });

  it.each(["email", "employeeCode", "firstName", "lastName", "company", "department", "position", "branch", "employmentStatus", "managerId", "userType"])(
    "rejects a missing %s (required)",
    async (field) => {
      const body: Record<string, unknown> = { ...createRequired };
      delete body[field];
      expect((await checkCreate(body)).fields).toContain(field);
    },
  );

  it.each([
    ["email", "not-an-email"],
    ["hrdotnetId", "abc"],
    ["gender", "unknown"],
    ["gender", "other"],
    ["maritalStatus", "engaged"],
    ["bloodType", "C+"],
    ["employmentStatus", "intern"],
    ["birthDate", "1900-01-01"],
    ["birthDate", "12/04/1995"],
    ["birthDate", "1995-02-30"],
  ])("rejects %s = %j (outside the table's rules)", async (field, value) => {
    expect((await checkCreate({ ...createRequired, [field]: value })).fields).toContain(field);
  });

  it.each(["09171234567", "81234567"])("accepts mobile number %j as numbers only, with no PH format or length rule", async (mobileNumber) => {
    expect((await checkCreate({ ...createRequired, mobileNumber })).fields).toEqual([]);
  });

  it.each(["+639171234567", "8123-4567", "0917 123 4567", "0917abc"])("rejects mobile number %j: numbers only", async (mobileNumber) => {
    expect((await checkCreate({ ...createRequired, mobileNumber })).fields).toContain("mobileNumber");
  });

  it("accepts a manager guid and rejects one that is not a uuid", async () => {
    expect((await checkCreate({ ...createRequired, managerId: "11111111-1111-4111-8111-111111111111" })).fields).toEqual([]);
    expect((await checkCreate({ ...createRequired, managerId: "12" })).fields).toContain("managerId");
  });

  it("accepts a manager effective date and rejects one that is not a date", async () => {
    const managerId = "11111111-1111-4111-8111-111111111111";
    expect((await checkCreate({ ...createRequired, managerId, managerEffectiveDate: "2026-12-15" })).fields).toEqual([]);
    expect((await checkCreate({ ...createRequired, managerId, managerEffectiveDate: "12/15/2026" })).fields).toContain("managerEffectiveDate");
  });

  it("rejects a column that is not in the table", async () => {
    expect((await checkCreate({ ...createRequired, role: "admin" })).fields).toContain("role");
  });

  it("accepts a user type of pms.user_role and rejects any other", async () => {
    expect((await checkCreate({ ...createRequired, userType: "MANAGER" })).fields).toEqual([]);
    expect((await checkCreate({ ...createRequired, userType: "OWNER" })).fields).toContain("userType");
  });

  it.each(["username", "password"])("rejects %s: create makes no sign-in", async (field) => {
    expect((await checkCreate({ ...createRequired, [field]: "secret" })).fields).toContain(field);
  });

  it("rejects an id: the server generates it", async () => {
    expect((await checkCreate({ ...createRequired, id: "101" })).fields).toContain("id");
  });

  it.each([
    ["a URL", "https://example.com/photo.jpg"],
    ["a non-image file", "data:application/pdf;base64,JVBERi0x"],
    ["plain text", "not base64"],
  ])("rejects %s as the photo", async (_case, photo) => {
    expect((await checkCreate({ ...createRequired, photo })).fields).toContain("photo");
  });

  it("rejects a photo over 2 MB", async () => {
    const photo = `data:image/png;base64,${"A".repeat(3 * 1024 * 1024)}`;
    expect((await checkCreate({ ...createRequired, photo })).fields).toContain("photo");
  });

  it("rejects photoUrl: the server sets it from the photo", async () => {
    expect((await checkCreate({ ...createRequired, photoUrl: "https://example.com/x.jpg" })).fields).toContain("photoUrl");
  });

  it("turns an empty optional value into null, never a placeholder", async () => {
    const { dto, fields } = await checkCreate({ ...createRequired, middleName: "", gender: "", birthDate: "", hrdotnetId: "" });
    expect(fields).toEqual([]);
    expect(dto).toMatchObject({ middleName: null, gender: null, birthDate: null, hrdotnetId: null });
  });
});

async function checkUpdate(body: Record<string, unknown>) {
  const dto = plainToInstance(UpdateEmployeeDto, body);
  const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
  return { dto, fields: errors.map((error) => error.property) };
}

describe("UpdateEmployeeDto", () => {
  it("accepts an empty body (nothing changes)", async () => {
    expect((await checkUpdate({})).fields).toEqual([]);
  });

  it("accepts a user type and rejects one that is not a role", async () => {
    expect((await checkUpdate({ userType: "MANAGER" })).fields).toEqual([]);
    expect((await checkUpdate({ userType: "OWNER" })).fields).toContain("userType");
  });

  it.each(["username", "password"])("rejects %s: it is set on create only", async (field) => {
    expect((await checkUpdate({ [field]: "x".repeat(12) })).fields).toContain(field);
  });

  it("accepts every editable column", async () => {
    const { fields } = await checkUpdate({
      email: "new@example.com",
      firstName: "Maria",
      middleName: "Reyes",
      lastName: "Santos",
      suffix: "Jr.",
      position: "Analyst",
      division: "Operations",
      department: "Finance",
      branch: "Main",
      employmentStatus: "regular",
      status: "active",
      mobileNumber: "09171234567",
      gender: "female",
      birthDate: "1995-04-12",
      placeOfBirth: "Manila",
      maritalStatus: "married",
      nationality: "Filipino",
      religion: "Catholic",
      bloodType: "AB-",
      photo: PNG_PHOTO,
    });
    expect(fields).toEqual([]);
  });

  it.each([
    ["id", "102"],
    ["guid", "284ddc9e-ebe4-468d-945f-fb18af72e622"],
    ["employeeCode", "EMP-999"],
    ["hrdotnetId", "5"],
    ["company", "Other Company"],
    ["createdAt", "2026-01-01T00:00:00Z"],
    ["updatedAt", "2026-01-01T00:00:00Z"],
  ])("rejects the read-only field %s", async (field, value) => {
    expect((await checkUpdate({ [field]: value })).fields).toContain(field);
  });

  it.each(["email", "firstName", "lastName", "department", "position", "branch", "employmentStatus", "status"])(
    "rejects null on %s (required)",
    async (field) => {
      expect((await checkUpdate({ [field]: null })).fields).toContain(field);
    },
  );

  it("clears an optional column with null or an empty value", async () => {
    const { dto, fields } = await checkUpdate({ middleName: null, division: "", bloodType: "" });
    expect(fields).toEqual([]);
    expect(dto).toMatchObject({ middleName: null, division: null, bloodType: null });
  });

  it.each([
    ["email", "not-an-email"],
    ["gender", "unknown"],
    ["birthDate", "1899-12-31"],
  ])("rejects %s = %j (outside the table's rules)", async (field, value) => {
    expect((await checkUpdate({ [field]: value })).fields).toContain(field);
  });

  it("rejects gender other on update too", async () => {
    expect((await checkUpdate({ gender: "other" })).fields).toContain("gender");
  });

  it("accepts a mobile number of numbers only, and rejects any other character", async () => {
    expect((await checkUpdate({ mobileNumber: "09171234567" })).fields).toEqual([]);
    expect((await checkUpdate({ mobileNumber: "+639171234567" })).fields).toContain("mobileNumber");
  });
});

describe("EmployeeController.assignManager", () => {
  it("assigns inside the scope of the signed-in account", async () => {
    const assignManager = vi.fn().mockResolvedValue([]);
    const accessScope = vi.fn().mockResolvedValue(SCOPE);
    const moduleRef = await Test.createTestingModule({
      controllers: [EmployeeController],
      providers: [
        { provide: EmployeeService, useValue: { assignManager, accessScope } },
        { provide: getRepositoryToken(User), useValue: {} },
      ],
    }).compile();
    const dto = plainToInstance(CreateManagerAssignmentDto, assignment);

    await expect(moduleRef.get(EmployeeController).assignManager(REQUEST, dto)).resolves.toEqual([]);
    expect(accessScope).toHaveBeenCalledWith("9");
    expect(assignManager).toHaveBeenCalledWith(dto, SCOPE);
  });
});

const assignment = {
  employeeIds: ["22222222-2222-4222-8222-222222222222"],
  managerId: "11111111-1111-4111-8111-111111111111",
  effectiveDate: "2026-12-01",
};

async function checkAssignment(body: Record<string, unknown>) {
  const errors = await validate(plainToInstance(CreateManagerAssignmentDto, body), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  return errors.map((error) => error.property);
}

describe("CreateManagerAssignmentDto", () => {
  it("accepts employees, a manager and an effective date", async () => {
    await expect(checkAssignment(assignment)).resolves.toEqual([]);
  });

  it("accepts seeded guids that are not standard uuids", async () => {
    await expect(checkAssignment({ ...assignment, employeeIds: [SEEDED_GUID], managerId: OTHER_SEEDED_GUID })).resolves.toEqual([]);
  });

  it.each([
    ["no employee", { employeeIds: [] }, "employeeIds"],
    ["a repeated employee", { employeeIds: [assignment.managerId, assignment.managerId] }, "employeeIds"],
    ["an employee id that is not a guid", { employeeIds: ["21"] }, "employeeIds"],
    ["more than 100 employees", { employeeIds: Array.from({ length: 101 }, () => assignment.employeeIds[0]) }, "employeeIds"],
    ["a manager id that is not a guid", { managerId: "21" }, "managerId"],
    ["a date that is not YYYY-MM-DD", { effectiveDate: "12/01/2026" }, "effectiveDate"],
    ["a date that does not exist", { effectiveDate: "2026-02-30" }, "effectiveDate"],
    ["an unknown field", { reason: "Team change" }, "reason"],
  ])("rejects %s", async (_case, change, field) => {
    await expect(checkAssignment({ ...assignment, ...change })).resolves.toContain(field);
  });
});
