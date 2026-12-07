import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsEmail, IsIn, IsOptional } from "class-validator";
import { EmployeeStatus } from "../types/employee-status.enum.js";
import {
  ROLE_CODES,
  type RoleCode,
  BLOOD_TYPES,
  EMPLOYMENT_STATUSES,
  GENDERS,
  MARITAL_STATUSES,
  type BloodType,
  type EmploymentStatus,
  type Gender,
  type MaritalStatus,
} from "@pms/shared-types";
import {
  EmptyToNull,
  IsDateOnlyAfter,
  IsOptionalChoice,
  IsOptionalNotNull,
  IsOptionalDigits,
  IsOptionalText,
  IsPhotoDataUrl,
  IsRequiredText,
} from "./create-employee.dto.js";

/**
 * The editable columns of pms.employees. id, guid, code, hrdotnet_id, company,
 * created_at and updated_at are read-only, so sending one is rejected with a 400.
 * A field left out is not changed; null (or "") clears an optional column.
 */
export class UpdateEmployeeDto {
  @ApiPropertyOptional({ example: "user@company.com" })
  @IsOptionalNotNull()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: "Maria" })
  @IsOptionalNotNull()
  @IsRequiredText()
  firstName?: string;

  @ApiPropertyOptional({ example: "Reyes", nullable: true })
  @IsOptionalText()
  middleName?: string | null;

  @ApiPropertyOptional({ example: "Santos" })
  @IsOptionalNotNull()
  @IsRequiredText()
  lastName?: string;

  @ApiPropertyOptional({ example: "Jr.", nullable: true })
  @IsOptionalText()
  suffix?: string | null;

  @ApiPropertyOptional({ example: "Analyst" })
  @IsOptionalNotNull()
  @IsRequiredText()
  position?: string;

  @ApiPropertyOptional({ example: "Operations", nullable: true })
  @IsOptionalText()
  division?: string | null;

  @ApiPropertyOptional({ example: "Finance" })
  @IsOptionalNotNull()
  @IsRequiredText()
  department?: string;

  @ApiPropertyOptional({ example: "Main" })
  @IsOptionalNotNull()
  @IsRequiredText()
  branch?: string;

  @ApiPropertyOptional({ enum: EMPLOYMENT_STATUSES, example: "regular" })
  @IsOptionalNotNull()
  @IsIn(EMPLOYMENT_STATUSES)
  employmentStatus?: EmploymentStatus;

  @ApiPropertyOptional({ enum: EmployeeStatus, example: EmployeeStatus.ACTIVE })
  @IsOptionalNotNull()
  @IsIn([EmployeeStatus.ACTIVE, EmployeeStatus.INACTIVE])
  status?: EmployeeStatus;

  @ApiPropertyOptional({ example: "09171234567", nullable: true })
  @IsOptionalDigits()
  mobileNumber?: string | null;

  @ApiPropertyOptional({ enum: GENDERS, nullable: true })
  @IsOptionalChoice(GENDERS)
  gender?: Gender | null;

  @ApiPropertyOptional({ example: "1995-04-12", format: "date", nullable: true })
  @EmptyToNull()
  @IsOptional()
  @IsDateOnlyAfter("1900-01-01")
  birthDate?: string | null;

  @ApiPropertyOptional({ example: "Manila", nullable: true })
  @IsOptionalText()
  placeOfBirth?: string | null;

  @ApiPropertyOptional({ enum: MARITAL_STATUSES, nullable: true })
  @IsOptionalChoice(MARITAL_STATUSES)
  maritalStatus?: MaritalStatus | null;

  @ApiPropertyOptional({ example: "Filipino", nullable: true })
  @IsOptionalText()
  nationality?: string | null;

  @ApiPropertyOptional({ example: "Catholic", nullable: true })
  @IsOptionalText()
  religion?: string | null;

  @ApiPropertyOptional({ enum: BLOOD_TYPES, nullable: true })
  @IsOptionalChoice(BLOOD_TYPES)
  bloodType?: BloodType | null;

  @ApiPropertyOptional({ enum: ROLE_CODES, example: "MANAGER", description: "User type: a code of pms.user_role" })
  @IsOptional()
  @IsIn(ROLE_CODES)
  userType?: RoleCode;

  @ApiPropertyOptional({ description: "Base64 data URL of a JPEG, PNG, or WebP image, 2 MB or smaller", example: "data:image/png;base64,iVBORw0KGgo=" })
  @IsPhotoDataUrl()
  photo?: string;
}
