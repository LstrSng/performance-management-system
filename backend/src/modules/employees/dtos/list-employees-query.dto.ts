import { EMPLOYMENT_STATUSES } from "@pms/shared-types";
import { z } from "zod";
import { EmployeeStatus } from "../types/employee-status.enum.js";

export const DEFAULT_EMPLOYEE_PAGE_SIZE = 10;
export const MAX_EMPLOYEE_PAGE_SIZE = 100;

export const MAX_EMPLOYEE_FILTER_LENGTH = 100;

/** The manager-assignment states a list can filter on (blocked and cancelled have no writer yet). */
export const LIST_ASSIGNMENT_STATUSES = ["applied", "pending"] as const;
export type ListAssignmentStatus = (typeof LIST_ASSIGNMENT_STATUSES)[number];

const decimalNumber = z.string().regex(/^[0-9]+$/, "Expected a positive integer").transform(Number);

const textFilter = z
  .string()
  .trim()
  .max(MAX_EMPLOYEE_FILTER_LENGTH)
  .transform((value) => value || undefined)
  .optional();

export const listEmployeesQuerySchema = z.object({
  page: decimalNumber
    .pipe(z.number().int().positive().max(Math.floor(Number.MAX_SAFE_INTEGER / MAX_EMPLOYEE_PAGE_SIZE)))
    .default(1),
  pageSize: decimalNumber
    .pipe(z.number().int().min(1).max(MAX_EMPLOYEE_PAGE_SIZE))
    .default(DEFAULT_EMPLOYEE_PAGE_SIZE),
  // A blank text filter is dropped, so it never filters on an empty value.
  search: textFilter,
  department: textFilter,
  position: textFilter,
  employmentStatus: z.enum(EMPLOYMENT_STATUSES).optional(),
  status: z.enum(EmployeeStatus).optional(),
  assignmentStatus: z.enum(LIST_ASSIGNMENT_STATUSES).optional(),
});

export type ListEmployeesQueryDto = z.output<typeof listEmployeesQuerySchema>;
