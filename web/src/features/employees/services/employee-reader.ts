import "server-only";

import { idSchema } from "@pms/shared-types";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { ZodType } from "zod";

import { SESSION_COOKIE } from "@/features/auth/services/session-cookie";
import { fetchEmployee, fetchEmployees } from "@/features/employees/api/employee-requests";
import {
  toEmployeeApiQuery,
  type EmployeeListParams,
} from "@/features/employees/services/employee-list-params";
import {
  employeePageSchema,
  employeeRecordSchema,
  type EmployeePage,
  type EmployeeRecord,
} from "@/features/employees/services/employee-records";

/** What a page needs to know about a read, with no raw error or header in it. */
export type EmployeeReadResult<Data> =
  | { kind: "ok"; data: Data }
  | { kind: "signed_out" }
  | { kind: "forbidden" }
  | { kind: "not_found" }
  | { kind: "unavailable" };

type EmployeeResponse = { status: number; data: unknown } | null;

async function readEmployees<Data>(
  request: (accessToken: string) => Promise<EmployeeResponse> | EmployeeResponse,
  schema: ZodType<Data>,
): Promise<EmployeeReadResult<Data>> {
  const accessToken = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!accessToken) return { kind: "signed_out" };

  // The HTTP client reads the clock: mark the render as request-time first.
  await connection();

  try {
    const response = await request(accessToken);
    if (!response) return { kind: "unavailable" };
    if (response.status === 401) return { kind: "signed_out" };
    if (response.status === 403) return { kind: "forbidden" };
    if (response.status === 404 || response.status === 400) return { kind: "not_found" };
    if (response.status !== 200) return { kind: "unavailable" };

    const parsed = schema.safeParse(response.data);
    return parsed.success ? { kind: "ok", data: parsed.data } : { kind: "unavailable" };
  } catch {
    // Keep request headers out of the error.
    return { kind: "unavailable" };
  }
}

export function getEmployees(params: EmployeeListParams): Promise<EmployeeReadResult<EmployeePage>> {
  return readEmployees((accessToken) => fetchEmployees(accessToken, toEmployeeApiQuery(params)), employeePageSchema);
}

export async function getEmployee(guid: string): Promise<EmployeeReadResult<EmployeeRecord>> {
  if (!idSchema.safeParse(guid).success) return { kind: "not_found" };

  return readEmployees((accessToken) => fetchEmployee(accessToken, guid), employeeRecordSchema);
}
