import "server-only";

import { apiClient } from "@/api/api-client";
import { getApiUrl } from "@/api/api-url";

interface EmployeeApiRequest {
  path: string;
  accessToken: string;
  /** Sent with POST. Without a body, the request is a GET. */
  body?: unknown;
}

/** A 4xx is an answer to read, not an error. */
function request({ path, accessToken, body }: EmployeeApiRequest) {
  const url = getApiUrl(path);
  if (!url) return null;

  const config = {
    headers: { Authorization: `Bearer ${accessToken}` },
    responseType: "json",
    signal: AbortSignal.timeout(10_000),
    validateStatus: (status: number) => status === 200 || (status >= 400 && status < 500),
  } as const;
  return body === undefined ? apiClient.get<unknown>(url, config) : apiClient.post<unknown>(url, body, config);
}

/** `query` is the query string built by `toEmployeeApiQuery`. */
export function fetchEmployees(accessToken: string, query: string) {
  return request({ path: `employees?${query}`, accessToken });
}

export function fetchEmployee(accessToken: string, guid: string) {
  return request({ path: `employees/${guid}`, accessToken });
}

export function postCreateEmployee(accessToken: string, body: unknown) {
  return request({ path: "employees/create", accessToken, body });
}

export function postUpdateEmployee(accessToken: string, guid: string, body: unknown) {
  return request({ path: `employees/${guid}/update`, accessToken, body });
}

export function postManagerAssignment(accessToken: string, body: unknown) {
  return request({ path: "employees/manager-assignments", accessToken, body });
}
