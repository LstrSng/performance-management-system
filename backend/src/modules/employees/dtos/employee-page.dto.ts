import { ApiProperty } from "@nestjs/swagger";
import { EmployeeDomain } from "../entities/employee-domain.entity.js";
import type { PerformanceManager } from "../services/employee.service.js";

export class EmployeePageDto {
  @ApiProperty({ type: [EmployeeDomain] })
  items: (Omit<EmployeeDomain, "hrdotnetId"> & { performanceManager: PerformanceManager | null })[];

  @ApiProperty({ example: 1, minimum: 1 })
  page: number;

  @ApiProperty({ example: 20, minimum: 1 })
  pageSize: number;

  @ApiProperty({ example: 3, minimum: 0 })
  pageCount: number;

  @ApiProperty({ example: 41, minimum: 0 })
  total: number;
}
