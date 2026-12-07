"use server";

import { readApiError } from "@pms/shared-types";
import { cookies } from "next/headers";

import { SESSION_COOKIE } from "@/features/auth/services/session-cookie";
import { fetchEmployees, postManagerAssignment } from "@/features/employees/api/employee-requests";
import { DEFAULT_EMPLOYEE_PARAMS, toEmployeeApiQuery } from "@/features/employees/services/employee-list-params";
import { employeeFullName, employeePageSchema } from "@/features/employees/services/employee-records";
import { managerAssignmentRequestSchema } from "@/features/employees/services/employee-requests";

/** One row of the employee and manager lookups of Assign Manager. */
export interface EmployeeChoice {
  guid: string;
  name: string;
  employeeCode: string;
  department: string;
  position: string | null;
  /** The current PMS performance manager, or null without one. */
  currentManager: string | null;
}

/** The dialog's inputs that an error can sit under. */
type AssignmentField = "managerId" | "effectiveDate";
export type AssignmentFieldErrors = Partial<Record<AssignmentField, string>>;
export type AssignManagerResult = { ok: true } | { ok: false; message: string; fieldErrors: AssignmentFieldErrors };

const ASSIGNMENT_FIELDS: readonly unknown[] = ["managerId", "effectiveDate"] satisfies AssignmentField[];

const LOG_IN_AGAIN = "Your session ended. Log in again to assign a manager.";
const NOT_ADMIN = "Only administrators can assign managers.";
const COULD_NOT_SAVE = "The assignment could not be saved. Try again.";
/** A failure, with the first message of each dialog input named in errors. Others have no input: the dialog toasts them. */
function failed(message: string, errors: { field?: unknown; message: string }[] = []): AssignManagerResult {
  const fieldErrors: AssignmentFieldErrors = {};
  for (const { field, message: text } of errors) {
    if (ASSIGNMENT_FIELDS.includes(field)) fieldErrors[field as AssignmentField] ??= text;
  }
  return { ok: false, message, fieldErrors };
}

/** The lookups show more rows than one list page. */
const CHOICE_PAGE_SIZE = 20;

/** The first 20 matches of GET /employees (HR's own company). The backend checks the role. */
export async function searchEmployeeChoices(
  search: string,
  { activeOnly = false }: { activeOnly?: boolean } = {},
): Promise<EmployeeChoice[]> {
  const accessToken = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!accessToken) return [];

  const query = toEmployeeApiQuery({
    ...DEFAULT_EMPLOYEE_PARAMS,
    pageSize: CHOICE_PAGE_SIZE,
    q: String(search).trim(),
    status: activeOnly ? "active" : "all",
  });
  try {
    const response = await fetchEmployees(accessToken, query);
    const page = response?.status === 200 ? employeePageSchema.safeParse(response.data) : null;
    if (!page?.success) return [];
    return page.data.items.flatMap((employee) =>
      employee.guid
        ? [
            {
              guid: employee.guid,
              name: employeeFullName(employee),
              employeeCode: employee.employeeCode,
              department: employee.department,
              position: employee.position,
              currentManager: employee.performanceManager?.name ?? null,
            },
          ]
        : [],
    );
  } catch {
    // Keep request headers out of the error.
    return [];
  }
}

/** Saves an assignment. The body is checked again here: the form's check is a convenience. */
export async function assignManager(input: unknown): Promise<AssignManagerResult> {
  const body = managerAssignmentRequestSchema.safeParse(input);
  if (!body.success) {
    const issues = body.error.issues.map((issue) => ({ field: issue.path[0], message: issue.message }));
    return failed(issues[0]?.message ?? COULD_NOT_SAVE, issues);
  }

  const accessToken = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!accessToken) return failed(LOG_IN_AGAIN);

  try {
    const response = await postManagerAssignment(accessToken, body.data);
    if (!response) return failed(COULD_NOT_SAVE);
    if (response.status === 200) return { ok: true };
    if (response.status === 401) return failed(LOG_IN_AGAIN);
    if (response.status === 403) return failed(NOT_ADMIN);
    // 400 names the broken rule and its field (past date, loop, inactive manager); 404 an employee outside the company.
    const error = readApiError(response.data);
    return failed(error?.message ?? COULD_NOT_SAVE, error?.details ?? []);
  } catch {
    return failed(COULD_NOT_SAVE);
  }
}
