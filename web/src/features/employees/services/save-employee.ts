"use server";

import { idSchema, readApiError } from "@pms/shared-types";
import { cookies } from "next/headers";

import { SESSION_COOKIE } from "@/features/auth/services/session-cookie";
import { postCreateEmployee, postUpdateEmployee } from "@/features/employees/api/employee-requests";
import { employeeRecordSchema, type EmployeeRecord } from "@/features/employees/services/employee-records";
import {
  CHECK_FIELDS,
  createEmployeeRequestSchema,
  fieldErrorsOf,
  firstErrorPerField,
  updateEmployeeRequestSchema,
  type EmployeeFieldErrors,
} from "@/features/employees/services/employee-requests";

export type SaveEmployeeResult =
  | { ok: true; employee: EmployeeRecord }
  | { ok: false; message: string; fieldErrors: EmployeeFieldErrors };

const LOG_IN_AGAIN = "Your session ended. Log in again to save the employee.";
const NOT_ADMIN = "Only administrators can create or edit employees.";
const NOT_FOUND = "This employee no longer exists.";
const COULD_NOT_SAVE = "The employee could not be saved. Try again.";

function failed(message: string, fieldErrors: EmployeeFieldErrors = {}): SaveEmployeeResult {
  return { ok: false, message, fieldErrors };
}

async function send(
  request: (accessToken: string) => Promise<{ status: number; data: unknown }> | null,
): Promise<SaveEmployeeResult> {
  const accessToken = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!accessToken) return failed(LOG_IN_AGAIN);

  try {
    const response = await request(accessToken);
    if (!response) return failed(COULD_NOT_SAVE);
    if (response.status === 401) return failed(LOG_IN_AGAIN);
    if (response.status === 404) return failed(NOT_FOUND);
    if (response.status !== 200) {
      // 400 names the rejected fields, 409 the taken key, and a 403 on a field (another company) that field.
      const error = readApiError(response.data);
      const fieldErrors = firstErrorPerField(error?.details ?? []);
      if (response.status === 403 && Object.keys(fieldErrors).length === 0) return failed(NOT_ADMIN);
      return failed(error?.message ?? COULD_NOT_SAVE, fieldErrors);
    }

    const saved = employeeRecordSchema.safeParse(response.data);
    return saved.success ? { ok: true, employee: saved.data } : failed(COULD_NOT_SAVE);
  } catch {
    // Keep request headers and addresses out of the message.
    return failed(COULD_NOT_SAVE);
  }
}

/** Creates an employee. The body is checked again here: the form's check is a convenience. */
export async function createEmployee(input: unknown): Promise<SaveEmployeeResult> {
  const body = createEmployeeRequestSchema.safeParse(input);
  if (!body.success) return failed(CHECK_FIELDS, fieldErrorsOf(body.error));

  return send((accessToken) => postCreateEmployee(accessToken, body.data));
}

/** Saves the editable fields. Read-only fields are dropped by the schema, never sent. */
export async function updateEmployee(guid: unknown, input: unknown): Promise<SaveEmployeeResult> {
  const id = idSchema.safeParse(guid);
  if (!id.success) return failed(NOT_FOUND);
  const body = updateEmployeeRequestSchema.safeParse(input);
  if (!body.success) return failed(CHECK_FIELDS, fieldErrorsOf(body.error));

  return send((accessToken) => postUpdateEmployee(accessToken, id.data, body.data));
}
