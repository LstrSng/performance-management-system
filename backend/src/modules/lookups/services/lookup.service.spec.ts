import type { Repository } from "typeorm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EmployeeDomain } from "../../employees/entities/employee-domain.entity.js";
import type { UserRole } from "../../auth/entities/user-role.entity.js";
import { LookupService } from "./lookup.service.js";

describe("LookupService", () => {
  const query = {
    select: vi.fn().mockReturnThis(),
    distinct: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    getRawMany: vi.fn(),
  };
  const userRoles = { find: vi.fn() };
  let service: LookupService;

  beforeEach(() => {
    vi.clearAllMocks();
    const employees = { createQueryBuilder: vi.fn(() => query) };
    service = new LookupService(
      employees as unknown as Repository<EmployeeDomain>,
      userRoles as unknown as Repository<UserRole>,
    );
  });

  it("lists the user types from pms.user_role as code and name, in id order", async () => {
    userRoles.find.mockResolvedValue([
      { id: "1", code: "ADMIN", name: "HR Admin" },
      { id: "2", code: "MANAGER", name: "Manager" },
      { id: "3", code: "USER", name: "Employee" },
    ]);

    await expect(service.list("user-types", "Example Company")).resolves.toEqual([
      { value: "ADMIN", label: "HR Admin" },
      { value: "MANAGER", label: "Manager" },
      { value: "USER", label: "Employee" },
    ]);
    expect(userRoles.find).toHaveBeenCalledWith({ order: { id: "ASC" } });
    expect(query.select).not.toHaveBeenCalled();
  });

  it("lists the distinct non-blank values of the column in the company, A to Z", async () => {
    query.getRawMany.mockResolvedValue([{ value: "Engineering" }, { value: "Finance" }]);

    await expect(service.list("departments", "Example Company")).resolves.toEqual([
      { value: "Engineering", label: "Engineering" },
      { value: "Finance", label: "Finance" },
    ]);
    expect(query.select).toHaveBeenCalledWith("employee.department", "value");
    expect(query.distinct).toHaveBeenCalledWith(true);
    expect(query.where).toHaveBeenCalledWith("employee.company = :company", { company: "Example Company" });
    expect(query.andWhere).toHaveBeenCalledWith("NULLIF(TRIM(employee.department), '') IS NOT NULL");
    expect(query.orderBy).toHaveBeenCalledWith("value", "ASC");
  });

  it.each([
    ["companies", "employee.company"],
    ["positions", "employee.position"],
    ["branches", "employee.branch"],
    ["divisions", "employee.division"],
  ] as const)("reads %s from %s", async (type, column) => {
    query.getRawMany.mockResolvedValue([]);

    await expect(service.list(type, "Example Company")).resolves.toEqual([]);
    expect(query.select).toHaveBeenCalledWith(column, "value");
  });
});
