import { ApiProperty } from "@nestjs/swagger";
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray } from "class-validator";
import { IsDateOnlyAfter, IsGuid } from "./create-employee.dto.js";

/** At most one page of the employee list at a time. */
export const MAX_ASSIGNMENT_EMPLOYEES = 100;

/** One manager for one or more employees from an effective date (PRD Dir-004). */
export class CreateManagerAssignmentDto {
  @ApiProperty({ type: [String], format: "uuid", description: "The employee guids, not the numeric employee ids" })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_ASSIGNMENT_EMPLOYEES)
  @ArrayUnique()
  @IsGuid({ each: true })
  employeeIds: string[];

  @ApiProperty({ format: "uuid", description: "The guid of the manager" })
  @IsGuid()
  managerId: string;

  @ApiProperty({ example: "2026-12-01", format: "date", description: "Today or later; today applies at once" })
  @IsDateOnlyAfter("1900-01-01")
  effectiveDate: string;
}
