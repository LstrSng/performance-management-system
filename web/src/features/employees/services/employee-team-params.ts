import { PAGE_SIZE_OPTIONS } from "@/constants/page-size";
import {
  first,
  oneOf,
  text,
  toInteger,
  type RawParams,
} from "@/features/employees/services/employee-list-params";
import {
  LIST_ASSIGNMENT_STATUSES,
  type ListAssignmentStatus,
} from "@/features/employees/services/employee-records";

export const TEAM_PATH = "/my-team";

/** The My Team list state. It lives in the URL, so a link or the back button restores it. */
export interface TeamListParams {
  q: string;
  department: string;
  position: string;
  assignmentStatus: ListAssignmentStatus | "all";
  page: number;
  /** From the shared page size cookie, not the URL. */
  pageSize: number;
}

export const DEFAULT_TEAM_PARAMS: TeamListParams = {
  q: "",
  department: "",
  position: "",
  assignmentStatus: "all",
  page: 1,
  pageSize: PAGE_SIZE_OPTIONS[0],
};

/** Reads the URL params; the page size comes from the shared cookie. A missing or invalid value becomes its default. */
export function parseTeamListParams(
  raw: RawParams,
  pageSize: number = DEFAULT_TEAM_PARAMS.pageSize,
): TeamListParams {
  const page = toInteger(first(raw, "page"));

  return {
    q: text(raw, "q"),
    department: text(raw, "department"),
    position: text(raw, "position"),
    assignmentStatus: oneOf(
      LIST_ASSIGNMENT_STATUSES,
      first(raw, "assignmentStatus"),
    ),
    page: page !== null && page >= 1 ? page : DEFAULT_TEAM_PARAMS.page,
    pageSize,
  };
}

/** The filters that are set, as URL search params. */
function filterSearch(params: TeamListParams): URLSearchParams {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.department) search.set("department", params.department);
  if (params.position) search.set("position", params.position);
  if (params.assignmentStatus !== "all")
    search.set("assignmentStatus", params.assignmentStatus);
  return search;
}

/** The URL for these params. A value equal to its default stays out of it. */
export function buildTeamHref(params: TeamListParams): string {
  const search = filterSearch(params);
  if (params.page !== DEFAULT_TEAM_PARAMS.page)
    search.set("page", String(params.page));

  const query = search.toString();
  return query ? `${TEAM_PATH}?${query}` : TEAM_PATH;
}

/** The query string of GET /employees for these params: the backend scopes it to the manager's team. */
export function toTeamApiQuery(params: TeamListParams): string {
  const filters = filterSearch(params);
  const search = new URLSearchParams({
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  filters.forEach((value, key) =>
    search.set(key === "q" ? "search" : key, value),
  );
  return search.toString();
}
