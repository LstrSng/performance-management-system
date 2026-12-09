import {
  bloodTypeSchema,
  dateOnlySchema,
  employeeStatusSchema,
  employmentStatusSchema,
  genderSchema,
  idSchema,
  type ManagerAssignmentStatus,
  maritalStatusSchema,
  roleCodeSchema,
} from "@pms/shared-types";
import { z } from "zod";

/** The assignment states GET /employees reports and filters on: pending while a change is ahead, else applied. */
export const LIST_ASSIGNMENT_STATUSES = ["applied", "pending"] as const satisfies readonly ManagerAssignmentStatus[];
export type ListAssignmentStatus = (typeof LIST_ASSIGNMENT_STATUSES)[number];

/** The PMS performance manager: the manager of the employee's latest applied assignment. */
export const performanceManagerSchema = z.object({ guid: idSchema, name: z.string() });

/**
 * One employee as GET /employees/{guid} returns it: every column of pms.employees
 * except hrdotnet_id, with `code` named `employeeCode` and the bigint id as a string.
 * An empty column is null.
 */
export const employeeRecordSchema = z.object({
  id: z.string(),
  guid: idSchema.nullable(),
  employeeCode: z.string(),
  email: z.string(),
  firstName: z.string(),
  middleName: z.string().nullable(),
  lastName: z.string(),
  suffix: z.string().nullable(),
  company: z.string(),
  position: z.string().nullable(),
  division: z.string().nullable(),
  department: z.string(),
  branch: z.string(),
  employmentStatus: employmentStatusSchema,
  status: employeeStatusSchema,
  mobileNumber: z.string().nullable(),
  gender: genderSchema.nullable(),
  birthDate: dateOnlySchema.nullable(),
  placeOfBirth: z.string().nullable(),
  maritalStatus: maritalStatusSchema.nullable(),
  nationality: z.string().nullable(),
  religion: z.string().nullable(),
  bloodType: bloodTypeSchema.nullable(),
  photoUrl: z.string().nullable(),
  /** The role of the employee's account. Only GET /employees/{guid} sends it; null means no account. */
  userType: roleCodeSchema.nullable().optional(),
  /** Only the reads send it (list and detail); null means no applied assignment yet. */
  performanceManager: performanceManagerSchema.nullable().optional(),
  /** Only the list sends it; null means no applied or pending assignment. */
  assignmentStatus: z.enum(LIST_ASSIGNMENT_STATUSES).nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type EmployeeRecord = z.infer<typeof employeeRecordSchema>;

/** One page of GET /employees. */
export const employeePageSchema = z.object({
  items: z.array(employeeRecordSchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  pageCount: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
});
export type EmployeePage = z.infer<typeof employeePageSchema>;

/** "First Middle Last Suffix", leaving out the parts that are empty. */
export function employeeFullName(
  employee: Pick<EmployeeRecord, "firstName" | "middleName" | "lastName" | "suffix">,
): string {
  return [employee.firstName, employee.middleName, employee.lastName, employee.suffix]
    .filter(Boolean)
    .join(" ");
}

export const EMPTY_VALUE = "--";

/** The text to show for a column, or EMPTY_VALUE when it is empty. */
export function shownValue(text: string | null | undefined): string {
  return text || EMPTY_VALUE;
}
