import type { Repository } from "typeorm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EmployeeDomain } from "../../employees/entities/employee-domain.entity.js";
import type { UserRole } from "../../auth/entities/user-role.entity.js";
import { LookupService } from "./lookup.service.js";

/** An HR administrator of Example Company. */
const ADMIN = { company: "Example Company" };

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

    await expect(service.list("user-types", ADMIN)).resolves.toEqual([
      { value: "ADMIN", label: "HR Admin" },
      { value: "MANAGER", label: "Manager" },
      { value: "USER", label: "Employee" },
    ]);
    expect(userRoles.find).toHaveBeenCalledWith({ order: { id: "ASC" } });
    expect(query.select).not.toHaveBeenCalled();
  });

  it("lists the distinct non-blank values of the column in the company, A to Z", async () => {
    query.getRawMany.mockResolvedValue([{ value: "Engineering" }, { value: "Finance" }]);

    await expect(service.list("departments", ADMIN)).resolves.toEqual([
      { value: "Engineering", label: "Engineering" },
      { value: "Finance", label: "Finance" },
    ]);
    expect(query.select).toHaveBeenCalledWith("employee.department", "value");
    expect(query.distinct).toHaveBeenCalledWith(true);
    expect(query.where).toHaveBeenCalledWith("employee.company = :company", { company: "Example Company" });
    expect(query.andWhere).toHaveBeenCalledWith("NULLIF(TRIM(employee.department), '') IS NOT NULL");
    expect(query.orderBy).toHaveBeenCalledWith("value", "ASC");
    expect(query.andWhere).toHaveBeenCalledTimes(1);
  });

  it("limits a manager to the values of their current team", async () => {
    query.getRawMany.mockResolvedValue([{ value: "Finance" }]);
    const team = { company: "Example Company", managerGuid: "11111111-1111-4111-8111-111111111111" };

    await expect(service.list("positions", team)).resolves.toEqual([{ value: "Finance", label: "Finance" }]);
    expect(query.where).toHaveBeenCalledWith("employee.company = :company", { company: "Example Company" });
    const [sql, parameters] = query.andWhere.mock.calls.find(([text]) => String(text).includes("pms.manager_assignments"))!;
    expect(sql).toContain("employee.guid IN");
    expect(sql).toContain("status = 'applied'");
    expect(sql).toContain(":managerGuid");
    expect(parameters).toEqual({ managerGuid: team.managerGuid });
  });

  it.each([
    ["companies", "employee.company"],
    ["positions", "employee.position"],
    ["branches", "employee.branch"],
    ["divisions", "employee.division"],
  ] as const)("reads %s from %s", async (type, column) => {
    query.getRawMany.mockResolvedValue([]);

    await expect(service.list(type, ADMIN)).resolves.toEqual([]);
    expect(query.select).toHaveBeenCalledWith(column, "value");
  });
});
