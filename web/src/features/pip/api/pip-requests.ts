import "server-only";

import { apiClient } from "@/api/api-client";
import { getApiUrl } from "@/api/api-url";
import { deleteAuthorized, getAuthorized, postAuthorized, putAuthorized } from "@/api/authorized-requests";

/** `?employeeId=` when one employee is asked for. The id is a checked GUID. */
const forEmployee = (employeeId?: string) => (employeeId ? `?employeeId=${encodeURIComponent(employeeId)}` : "");

export function fetchPlans(accessToken: string, employeeId?: string) {
  return getAuthorized(`pip-plans${forEmployee(employeeId)}`, accessToken);
}

export function fetchPlan(accessToken: string, planId: string) {
  return getAuthorized(`pip-plans/${planId}`, accessToken);
}

export function fetchPlanHistory(accessToken: string, planId: string) {
  return getAuthorized(`pip-plans/${planId}/history`, accessToken);
}

/**
 * The employees whom the caller may see: the company for HR, the current team for a manager.
 * The route lives in 202 Files (`nte-employees`); an employee gets 403 from it.
 */
export function fetchScopedEmployees(accessToken: string) {
  return getAuthorized("nte-employees", accessToken);
}

/** A create answers 201, unlike the other writes, which the shared helpers take as 200 only. */
function postCreate(path: string, accessToken: string, body: unknown) {
  const url = getApiUrl(path);
  if (!url) return null;
  return apiClient.post<unknown>(url, body, {
    headers: { Authorization: `Bearer ${accessToken}` },
    responseType: "json",
    signal: AbortSignal.timeout(10_000),
    validateStatus: (status) => status === 201 || (status >= 400 && status < 500),
  });
}

export function postPlan(accessToken: string, body: unknown) {
  return postCreate("pip-plans", accessToken, body);
}

export function postPlanWeek(accessToken: string, planId: string, body: unknown) {
  return postCreate(`pip-plans/${planId}/weeks`, accessToken, body);
}

export function putPlanWeek(accessToken: string, weekId: string, body: unknown) {
  return putAuthorized(`pip-weeks/${weekId}`, accessToken, body);
}

/** An action on a plan, a week, or a source, as `<resource>/<id>/<action>`. Every action answers 200. */
export function postPipAction(accessToken: string, path: string, body?: unknown) {
  return postAuthorized(path, accessToken, body ?? {});
}

export function deleteSourceExclusion(accessToken: string, sourceId: string) {
  return deleteAuthorized(`pip-sources/${sourceId}/exclusion`, accessToken);
}

export function putWeekProgress(accessToken: string, weekId: string, body: unknown) {
  return putAuthorized(`pip-weeks/${weekId}/progress`, accessToken, body);
}
