import {
  EMPLOYEE_STATUSES,
  EMPLOYMENT_STATUSES,
  type EmployeeStatus,
  type EmploymentStatus,
} from "@pms/shared-types";

export const EMPLOYEE_PATH = "/employees";
export const EMPLOYEE_PAGE_SIZES = [10, 20, 50] as const;
export const EMPLOYEE_PAGE_SIZE_COOKIE = "pms-employees-page-size";
export const MAX_EMPLOYEE_FILTER_LENGTH = 100;

/** The Employees list state. It lives in the URL, so a link or the back button restores it. */
export interface EmployeeListParams {
  q: string;
  department: string;
  position: string;
  employmentStatus: EmploymentStatus | "all";
  status: EmployeeStatus | "all";
  page: number;
  /** From the page size cookie, not the URL. */
  pageSize: number;
  /** The guid of the employee shown in the view modal, or "" when it is closed. */
  employee: string;
}

export const DEFAULT_EMPLOYEE_PARAMS: EmployeeListParams = {
  q: "",
  department: "",
  position: "",
  employmentStatus: "all",
  status: "all",
  page: 1,
  pageSize: EMPLOYEE_PAGE_SIZES[0],
  employee: "",
};

type RawParams = Record<string, string | string[] | undefined>;

function first(raw: RawParams, key: string): string | undefined {
  const value = raw[key];
  return Array.isArray(value) ? value[0] : value;
}

function text(raw: RawParams, key: string): string {
  return (first(raw, key) ?? "").trim().slice(0, MAX_EMPLOYEE_FILTER_LENGTH);
}

function oneOf<Value extends string>(values: readonly Value[], value: string | undefined): Value | "all" {
  return values.find((candidate) => candidate === value) ?? "all";
}

function toInteger(value: string | undefined): number | null {
  return value !== undefined && /^\d+$/.test(value) ? Number(value) : null;
}

/** Reads the URL params and the page size cookie. A missing or invalid value becomes its default. */
export function parseEmployeeListParams(raw: RawParams, pageSizeCookie?: string): EmployeeListParams {
  const page = toInteger(first(raw, "page"));
  const pageSize = toInteger(pageSizeCookie);

  return {
    q: text(raw, "q"),
    department: text(raw, "department"),
    position: text(raw, "position"),
    employmentStatus: oneOf(EMPLOYMENT_STATUSES, first(raw, "employmentStatus")),
    status: oneOf(EMPLOYEE_STATUSES, first(raw, "status")),
    page: page !== null && page >= 1 ? page : DEFAULT_EMPLOYEE_PARAMS.page,
    pageSize: EMPLOYEE_PAGE_SIZES.find((size) => size === pageSize) ?? DEFAULT_EMPLOYEE_PARAMS.pageSize,
    employee: first(raw, "employee") ?? "",
  };
}

/** The URL for these params. A value equal to its default stays out of it. */
export function buildEmployeeHref(params: EmployeeListParams): string {
  const defaults = DEFAULT_EMPLOYEE_PARAMS;
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.department) search.set("department", params.department);
  if (params.position) search.set("position", params.position);
  if (params.employmentStatus !== defaults.employmentStatus) {
    search.set("employmentStatus", params.employmentStatus);
  }
  if (params.status !== defaults.status) search.set("status", params.status);
  if (params.page !== defaults.page) search.set("page", String(params.page));
  if (params.employee) search.set("employee", params.employee);

  const query = search.toString();
  return query ? `${EMPLOYEE_PATH}?${query}` : EMPLOYEE_PATH;
}

/** The query string of GET /employees for these params: only the filters that are set. */
export function toEmployeeApiQuery(params: EmployeeListParams): string {
  const search = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize) });
  if (params.q) search.set("search", params.q);
  if (params.department) search.set("department", params.department);
  if (params.position) search.set("position", params.position);
  if (params.employmentStatus !== "all") search.set("employmentStatus", params.employmentStatus);
  if (params.status !== "all") search.set("status", params.status);
  return search.toString();
}
