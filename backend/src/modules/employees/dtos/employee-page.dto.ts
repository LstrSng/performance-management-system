import { ApiProperty } from "@nestjs/swagger";
import { EmployeeDomain } from "../entities/employee-domain.entity.js";
import type { PerformanceManager } from "../services/employee.service.js";
import { LIST_ASSIGNMENT_STATUSES, type ListAssignmentStatus } from "./list-employees-query.dto.js";

export class EmployeePageDto {
  @ApiProperty({
    type: [EmployeeDomain],
    description: `Each item also has performanceManager and assignmentStatus (${LIST_ASSIGNMENT_STATUSES.join(" or ")}, null without an applied or pending assignment).`,
  })
  items: (Omit<EmployeeDomain, "hrdotnetId"> & {
    performanceManager: PerformanceManager | null;
    assignmentStatus: ListAssignmentStatus | null;
  })[];

  @ApiProperty({ example: 1, minimum: 1 })
  page: number;

  @ApiProperty({ example: 20, minimum: 1 })
  pageSize: number;

  @ApiProperty({ example: 3, minimum: 0 })
  pageCount: number;

  @ApiProperty({ example: 41, minimum: 0 })
  total: number;
}
