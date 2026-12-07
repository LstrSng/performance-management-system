import { BadRequestException, ForbiddenException, ParseEnumPipe } from "@nestjs/common";
import { GUARDS_METADATA } from "@nestjs/common/constants.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { JwtAuthGuard } from "../../../common/guards/jwt-auth.guard.js";
import { AdminRoleGuard } from "../../employees/guards/admin-role.guard.js";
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

  it("lets only a signed-in admin query a lookup", () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, LookupController)).toEqual([JwtAuthGuard, AdminRoleGuard]);
  });

  it("lists the values of the admin's own company", async () => {
    accessScope.mockResolvedValue({ company: "Example Company" });
    const options = [{ value: "Finance", label: "Finance" }];
    list.mockResolvedValue(options);

    await expect(controller.list({ user: { userId: "9" } }, "departments")).resolves.toEqual(options);
    expect(accessScope).toHaveBeenCalledWith("9");
    expect(list).toHaveBeenCalledWith("departments", "Example Company");
  });

  it("does not query when the account has no directory access", async () => {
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
