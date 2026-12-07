import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { applyDecorators } from "@nestjs/common";
import { Transform } from "class-transformer";
import {
  buildMessage,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateBy,
  ValidateIf,
  type ValidationOptions,
} from "class-validator";
import { EmployeeStatus } from "../types/employee-status.enum.js";
import {
  BLOOD_TYPES,
  EMPLOYMENT_STATUSES,
  GENDERS,
  MARITAL_STATUSES,
  ROLE_CODES,
  type BloodType,
  type EmploymentStatus,
  type Gender,
  type MaritalStatus,
  type RoleCode,
} from "@pms/shared-types";


/**
 * A guid by its shape only (8-4-4-4-12 hex digits), as the web's z.guid() checks it.
 * The seeded guids (for example 00000000-0000-0000-0000-000000000022) are not
 * version 1 to 8 uuids, so IsUUID and ParseUUIDPipe refuse them.
 */
export const GUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function IsGuid(options?: ValidationOptions) {
  return Matches(GUID_PATTERN, { message: "$property must be a guid", ...options });
}

/** An empty string on an optional column is saved as NULL, never as a placeholder. */
export function EmptyToNull() {
  return Transform(({ value }) => (value === "" ? null : value));
}

/**
 * Skips validation only when the field is left out. Unlike `IsOptional`, a
 * `null` still runs the other rules, so a NOT NULL column cannot be cleared.
 */
export function IsOptionalNotNull() {
  return ValidateIf((_object, value) => value !== undefined);
}

/** A real calendar date written as YYYY-MM-DD and later than `min` (the birth_date CHECK). */
export function IsDateOnlyAfter(min: string, validationOptions?: ValidationOptions) {
  return ValidateBy(
    {
      name: "isDateOnlyAfter",
      constraints: [min],
      validator: {
        validate(value: unknown) {
          if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
          const date = new Date(`${value}T00:00:00Z`);
          return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) && value > min;
        },
        defaultMessage: buildMessage(
          (eachPrefix) => `${eachPrefix}$property must be a date written as YYYY-MM-DD after ${min}`,
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}

/** An optional text column: "" (and null) is saved as NULL. */
export function IsOptionalText() {
  return applyDecorators(EmptyToNull(), IsOptional(), IsString());
}

/** An optional mobile number: numbers only, with no PH format or length rule. */
export function IsOptionalDigits() {
  return applyDecorators(IsOptionalText(), Matches(/^\d+$/, { message: "$property must contain numbers only" }));
}

/** A NOT NULL text column: it must have a value. */
export function IsRequiredText() {
  return applyDecorators(IsString(), IsNotEmpty());
}

/** An optional column with a fixed list of values: "" (and null) is saved as NULL. */
export function IsOptionalChoice(values: readonly unknown[]) {
  return applyDecorators(EmptyToNull(), IsOptional(), IsIn(values));
}

/** A photo as the form sends it: a base64 data URL of a JPEG, PNG, or WebP image. */
export const PHOTO_DATA_URL = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
/** 2 MB of image is at most this many base64 characters, plus the data URL prefix. */
export const MAX_PHOTO_DATA_URL_LENGTH = Math.ceil((2 * 1024 * 1024) / 3) * 4 + 32;

/** The optional photo of create and update. The service saves it under backend/uploads/employees. */
export function IsPhotoDataUrl() {
  return applyDecorators(
    IsOptional(),
    IsString(),
    MaxLength(MAX_PHOTO_DATA_URL_LENGTH, { message: "photo must be 2 MB or smaller" }),
    Matches(PHOTO_DATA_URL, { message: "photo must be a base64 JPEG, PNG, or WebP image" }),
  );
}

/** New employees can't pick "other". Update still accepts it for rows saved with it before. */
const NEW_GENDERS = GENDERS.filter((gender) => gender !== "other");

/** One field per column of pms.employees. id, guid, created_at and updated_at are set by the server. */
export class CreateEmployeeDto {
  // The web form keeps hrdotnetId disabled for now (HRDotNet sync not decided); the API still accepts it.
  @ApiPropertyOptional({ example: "789", nullable: true })
  @IsOptionalText()
  @Matches(/^[1-9][0-9]{0,17}$/, { message: "hrdotnetId must be a positive whole number" })
  hrdotnetId?: string | null;

  @ApiProperty({ example: "user@company.com" })
  @IsEmail()
  email: string;

  @ApiProperty({ example: "EMP-00123" })
  @IsRequiredText()
  employeeCode: string;

  @ApiProperty({ example: "Maria" })
  @IsRequiredText()
  firstName: string;

  @ApiPropertyOptional({ example: "Reyes", nullable: true })
  @IsOptionalText()
  middleName?: string | null;

  @ApiProperty({ example: "Santos" })
  @IsRequiredText()
  lastName: string;

  @ApiPropertyOptional({ example: "Jr.", nullable: true })
  @IsOptionalText()
  suffix?: string | null;

  @ApiProperty({ example: "Example Company" })
  @IsRequiredText()
  company: string;

  @ApiProperty({ example: "Analyst" })
  @IsRequiredText()
  position: string;

  @ApiPropertyOptional({ example: "Operations", nullable: true })
  @IsOptionalText()
  division?: string | null;

  @ApiProperty({ example: "Finance" })
  @IsRequiredText()
  department: string;

  @ApiProperty({ example: "Main" })
  @IsRequiredText()
  branch: string;

  @ApiProperty({ enum: EMPLOYMENT_STATUSES, example: "regular" })
  @IsIn(EMPLOYMENT_STATUSES)
  employmentStatus: EmploymentStatus;

  @ApiPropertyOptional({ enum: EmployeeStatus, example: EmployeeStatus.ACTIVE })
  @IsOptional()
  @IsIn([EmployeeStatus.ACTIVE, EmployeeStatus.INACTIVE])
  status?: EmployeeStatus;

  @ApiPropertyOptional({ example: "09171234567", nullable: true })
  @IsOptionalDigits()
  mobileNumber?: string | null;

  @ApiPropertyOptional({ enum: NEW_GENDERS, nullable: true })
  @IsOptionalChoice(NEW_GENDERS)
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

  // photo_url is set by the server from the uploaded photo, never sent by the client.
  @ApiPropertyOptional({ description: "Base64 data URL of a JPEG, PNG, or WebP image, 2 MB or smaller", example: "data:image/png;base64,iVBORw0KGgo=" })
  @IsPhotoDataUrl()
  photo?: string;

  @ApiProperty({ format: "uuid", description: "The guid of the performance manager" })
  @IsGuid()
  managerId: string;

  @ApiPropertyOptional({ example: "2026-12-02", format: "date", description: "When the manager starts: today when left out, pending when later" })
  @IsOptional()
  @IsDateOnlyAfter("1900-01-01")
  managerEffectiveDate?: string;

  // Kept on a pms.users row that cannot sign in, so Details shows it (Lester, 2026-12-07).
  @ApiProperty({ enum: ROLE_CODES, example: "USER", description: "User type: a code of pms.user_role" })
  @IsIn(ROLE_CODES)
  userType: RoleCode;
}
