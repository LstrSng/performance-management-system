import {
  ROLE_CODES,
  bloodTypeSchema,
  EMPLOYEE_STATUSES,
  EMPLOYMENT_STATUSES,
  genderSchema,
  idSchema,
  maritalStatusSchema,
} from "@pms/shared-types";
import { z } from "zod";

import type { EmployeeRecord } from "@/features/employees/services/employee-records";

/** The fields of the employee form, in form order. */
export const EMPLOYEE_FIELDS = [
  "id",
  "hrdotnetId",
  "employeeCode",
  "email",
  "firstName",
  "middleName",
  "lastName",
  "suffix",
  "company",
  "position",
  "division",
  "department",
  "branch",
  "employmentStatus",
  "status",
  "mobileNumber",
  "gender",
  "birthDate",
  "placeOfBirth",
  "maritalStatus",
  "nationality",
  "religion",
  "bloodType",
  // The saved photo's path, for the preview only. It is never sent: the server sets it.
  "photoUrl",
  // A new photo as a base64 data URL, or "" to keep the saved one.
  "photo",
  // The role of the employee's account (pms.user_role code). Create keeps it on a row that cannot sign in.
  "userType",
  // The guid of the performance manager and the day it starts. Create only (required): Assign Manager changes it later.
  "managerId",
  "managerEffectiveDate",
] as const;

export type EmployeeField = (typeof EMPLOYEE_FIELDS)[number];

/** The fields of the employee form, as text. An empty string is an empty field. */
export type EmployeeDraft = Record<EmployeeField, string>;

/** Set on create only. The backend rejects them on update. */
export const READ_ONLY_EMPLOYEE_FIELDS = ["id", "hrdotnetId", "employeeCode", "company"] as const satisfies readonly EmployeeField[];

export const EMPTY_EMPLOYEE_DRAFT = Object.fromEntries(EMPLOYEE_FIELDS.map((field) => [field, ""])) as EmployeeDraft;

/** The form of an existing employee. hrdotnetId is not in the record, so it stays empty and is never sent. */
export function draftFromEmployee(employee: EmployeeRecord): EmployeeDraft {
  const draft = { ...EMPTY_EMPLOYEE_DRAFT };
  for (const field of EMPLOYEE_FIELDS) {
    const value = field in employee ? employee[field as keyof EmployeeRecord] : null;
    if (typeof value === "string") draft[field] = value;
  }
  return draft;
}

const required = (label: string) => z.string().trim().min(1, `${label} is required`);
/** "" means empty: it is sent as null, never as a placeholder. */
const emptyToNull = (value: string) => value || null;
const optionalText = z.string().trim().transform(emptyToNull);
/** Numbers only, with no PH format or length rule. */
const optionalDigits = z.string().trim().regex(/^\d*$/, "Numbers only").transform(emptyToNull);
/** The photo types and size the backend accepts. */
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const PHOTO_DATA_URL = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
/** A new photo is sent as base64; "" keeps the saved one, so nothing is sent. */
const photo = z
  .string()
  .refine((value) => value === "" || PHOTO_DATA_URL.test(value), "Choose a JPEG, PNG, or WebP image")
  .refine((value) => value.length <= Math.ceil(MAX_PHOTO_BYTES / 3) * 4 + 32, "The photo must be 2 MB or smaller")
  .transform((value) => value || undefined);
const optionalChoice = <Schema extends z.ZodType>(schema: Schema) =>
  z.union([z.literal("").transform(() => null), schema]);
const birthDate = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || (/^\d{4}-\d{2}-\d{2}$/.test(value) && value > "1900-01-01"),
    "Birth date must be after 1900-01-01",
  )
  .transform(emptyToNull);

const editableShape = {
  email: z.string().trim().pipe(z.email("Enter a valid email address")),
  firstName: required("First name"),
  middleName: optionalText,
  lastName: required("Last name"),
  suffix: optionalText,
  position: required("Position"),
  division: optionalText,
  department: required("Department"),
  branch: required("Branch"),
  employmentStatus: z.enum(EMPLOYMENT_STATUSES, { error: "Choose an employment status" }),
  status: z.enum(EMPLOYEE_STATUSES, { error: "Choose a status" }),
  mobileNumber: optionalDigits,
  gender: optionalChoice(genderSchema),
  birthDate,
  placeOfBirth: optionalText,
  maritalStatus: optionalChoice(maritalStatusSchema),
  nationality: optionalText,
  religion: optionalText,
  bloodType: optionalChoice(bloodTypeSchema),
  photo,
};

/**
 * Body of POST /employees/create. It mirrors the backend rules, which still check it.
 * The server generates the id. hrdotnetId is left out for now: the form keeps it
 * disabled until the HRDotNet sync is decided (the backend still accepts it).
 */
/** An effective date of today or later, in the browser's time zone. The backend checks its own today too. */
const effectiveDateSchema = z
  .string()
  .trim()
  .min(1, "Choose an effective date")
  .pipe(z.iso.date("Enter a valid date"))
  .refine((date) => date >= new Date().toLocaleDateString("en-CA"), "Effective date cannot be before today");

export const createEmployeeRequestSchema = z.object({
  ...editableShape,
  employeeCode: required("Employee code"),
  company: required("Company"),
  managerId: z.string().min(1, "Choose a manager").pipe(idSchema),
  managerEffectiveDate: effectiveDateSchema,
  userType: z.enum(ROLE_CODES, { error: "Choose a user type" }),
});

/**
 * Body of POST /employees/{guid}/update: the editable fields only. The user type is
 * sent only for an employee with an account ("" means none, so nothing is sent).
 */
export const updateEmployeeRequestSchema = z.object({
  ...editableShape,
  userType: z.union([z.literal("").transform(() => undefined), z.enum(ROLE_CODES)]),
});

export type CreateEmployeeRequest = z.output<typeof createEmployeeRequestSchema>;
export type UpdateEmployeeRequest = z.output<typeof updateEmployeeRequestSchema>;

/** Field name to message, for the inputs. */
export type EmployeeFieldErrors = Partial<Record<EmployeeField, string>>;

/** The message shown above the form when fields are wrong. */
export const CHECK_FIELDS = "Check the highlighted fields.";

/** The first message of each field, from the form's check or from the backend's 400 details. */
export function firstErrorPerField(errors: Iterable<{ field?: unknown; message: string }>): EmployeeFieldErrors {
  const fieldErrors: EmployeeFieldErrors = {};
  for (const { field, message } of errors) {
    const name = field as EmployeeField | undefined;
    if (name && !fieldErrors[name]) fieldErrors[name] = message;
  }
  return fieldErrors;
}

export function fieldErrorsOf(error: z.ZodError): EmployeeFieldErrors {
  return firstErrorPerField(error.issues.map((issue) => ({ field: issue.path[0], message: issue.message })));
}

/** The most employees one assignment takes, as the backend allows. */
export const MAX_ASSIGNMENT_EMPLOYEES = 100;

/** The body of POST /employees/manager-assignments (PRD Dir-004 and Dir-005). */
export const managerAssignmentRequestSchema = z
  .object({
    employeeIds: z
      .array(idSchema)
      .min(1, "Choose at least one employee")
      .max(MAX_ASSIGNMENT_EMPLOYEES, `Choose at most ${MAX_ASSIGNMENT_EMPLOYEES} employees`),
    managerId: z.string().min(1, "Choose a manager").pipe(idSchema),
    effectiveDate: effectiveDateSchema,
  })
  .refine((assignment) => !assignment.employeeIds.includes(assignment.managerId), {
    path: ["managerId"],
    message: "An employee cannot be their own manager",
  });
export type ManagerAssignmentDraft = z.input<typeof managerAssignmentRequestSchema>;
