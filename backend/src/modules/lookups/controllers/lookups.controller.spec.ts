import { BadRequestException, ForbiddenException, ParseEnumPipe } from "@nestjs/common";
import { GUARDS_METADATA } from "@nestjs/common/constants.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { JwtAuthGuard } from "../../../common/guards/jwt-auth.guard.js";
import type { EmployeeService } from "../../employees/services/employee.service.js";
import type { LookupService } from "../services/lookup.service.js";
import { LOOKUP_TYPES } from "../types/lookup-type.enum.js";
import { LookupController } from "./lookups.controller.js";

describe("LookupController", () => {
  const list = vi.fn<LookupService["list"]>();
  const accessScope = vi.fn<EmployeeService["accessScope"]>();
  let controller: LookupController;

  beforeEach(() => {
    vi.clearAllMocks();
    controller = new LookupController({ list } as unknown as LookupService, { accessScope } as unknown as EmployeeService);
  });

  const ADMIN = { company: "Example Company" };
  const MANAGER = { company: "Example Company", managerGuid: "11111111-1111-4111-8111-111111111111" };

  it("needs a signed-in account; the role check is per lookup type", () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, LookupController)).toEqual([JwtAuthGuard]);
  });

  it("lists the values of the admin's own company", async () => {
    accessScope.mockResolvedValue(ADMIN);
    const options = [{ value: "Finance", label: "Finance" }];
    list.mockResolvedValue(options);

    await expect(controller.list({ user: { userId: "9" } }, "departments")).resolves.toEqual(options);
    expect(accessScope).toHaveBeenCalledWith("9");
    expect(list).toHaveBeenCalledWith("departments", ADMIN);
  });

  it.each(LOOKUP_TYPES)("lets an admin read %s", async (type) => {
    accessScope.mockResolvedValue(ADMIN);
    list.mockResolvedValue([]);

    await expect(controller.list({ user: { userId: "9" } }, type)).resolves.toEqual([]);
  });

  it.each(["departments", "positions"] as const)("lets a manager read %s of their own team", async (type) => {
    accessScope.mockResolvedValue(MANAGER);
    list.mockResolvedValue([]);

    await expect(controller.list({ user: { userId: "7" } }, type)).resolves.toEqual([]);
    expect(list).toHaveBeenCalledWith(type, MANAGER);
  });

  it.each(["companies", "branches", "divisions", "user-types"] as const)("refuses %s to a manager", async (type) => {
    accessScope.mockResolvedValue(MANAGER);

    await expect(controller.list({ user: { userId: "7" } }, type)).rejects.toThrow("Admin role required");
    expect(list).not.toHaveBeenCalled();
  });

  it("refuses departments to an employee (no directory access)", async () => {
    accessScope.mockRejectedValue(new ForbiddenException());

    await expect(controller.list({ user: { userId: "9" } }, "departments")).rejects.toBeInstanceOf(ForbiddenException);
    expect(list).not.toHaveBeenCalled();
  });

  it("rejects an unknown lookup type", async () => {
    const pipe = new ParseEnumPipe(LOOKUP_TYPES);

    await expect(pipe.transform("salaries", { type: "param" })).rejects.toBeInstanceOf(BadRequestException);
    await expect(pipe.transform("departments", { type: "param" })).resolves.toBe("departments");
    await expect(pipe.transform("user-types", { type: "param" })).resolves.toBe("user-types");
  });
});
