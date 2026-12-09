import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { EmployeeDomain } from "../../employees/entities/employee-domain.entity.js";
import { UserRole } from "../../auth/entities/user-role.entity.js";
import { currentTeam, type EmployeeScope } from "../../employees/services/employee.service.js";
import type { LookupOption, LookupType } from "../types/lookup-type.enum.js";

/** No lookup tables exist for these yet, so each list is the distinct values already on pms.employees. */
const LOOKUP_COLUMNS = {
  companies: "company",
  departments: "department",
  positions: "position",
  branches: "branch",
  divisions: "division",
} as const satisfies Record<Exclude<LookupType, "user-types">, keyof EmployeeDomain>;

@Injectable()
export class LookupService {
  constructor(
    @InjectRepository(EmployeeDomain)
    private readonly employees: Repository<EmployeeDomain>,
    @InjectRepository(UserRole)
    private readonly userRoles: Repository<UserRole>,
  ) {}

  /**
   * user-types: every role of pms.user_role (code and name), in id order.
   * Any other type: the distinct, non-blank values of one column in the company, A to Z.
   * A manager scope narrows them to the manager's current team.
   */
  async list(type: LookupType, { company, managerGuid }: EmployeeScope): Promise<LookupOption[]> {
    if (type === "user-types") {
      const roles = await this.userRoles.find({ order: { id: "ASC" } });
      return roles.map((role) => ({ value: role.code, label: role.name }));
    }

    const column = `employee.${LOOKUP_COLUMNS[type]}`;
    const query = this.employees
      .createQueryBuilder("employee")
      .select(column, "value")
      .distinct(true)
      .where("employee.company = :company", { company })
      .andWhere(`NULLIF(TRIM(${column}), '') IS NOT NULL`);
    if (managerGuid) query.andWhere(currentTeam("employee.guid"), { managerGuid });
    const rows = await query.orderBy("value", "ASC").getRawMany<{ value: string }>();
    return rows.map((row) => ({ value: row.value, label: row.value }));
  }
}
