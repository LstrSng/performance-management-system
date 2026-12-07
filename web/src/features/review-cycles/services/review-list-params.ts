import { DEFAULT_REVIEW_PAGE_SIZE, reviewListQuerySchema, type ReviewListQueryDto } from "@pms/shared-types";

/** The All Reviews list state. It lives in the URL, so a link restores it. */
export type RawSearchParams = Record<string, string | string[] | undefined>;

const REVIEW_LIST_PATH = "/reviews";

/**
 * Reads the URL with the contract of the API, one field at a time. A bad value becomes its
 * default and an unknown key is dropped: the API refuses both, and a stale link must still open.
 */
export function parseReviewListParams(raw: RawSearchParams): ReviewListQueryDto {
  const accepted = Object.entries(reviewListQuerySchema.shape).flatMap(([key, field]) =>
    field.safeParse(raw[key]).success ? [[key, raw[key]]] : [],
  );
  return reviewListQuerySchema.parse(Object.fromEntries(accepted));
}

/**
 * The page has no cycle state, review type, or department filter, no tab of finished reviews, My Reviews
 * has no cycle filter, and only a manager has the team tab. Such a value from the URL would narrow the
 * list with no control to clear it, so it is not read. The API decides what each account sees.
 */
export function scopeReviewParams(params: ReviewListQueryDto, role: string | undefined): ReviewListQueryDto {
  return {
    ...params,
    cycleState: undefined,
    perspective: undefined,
    department: undefined,
    ...(params.view === "mine" ? { cycleId: undefined } : {}),
    ...(params.view === "completed" || (params.view === "team" && role !== "MANAGER") ? { view: undefined } : {}),
  };
}

/** The query string for these params. A default stays out of it, and so does the rows per page: that is a cookie. */
export function toReviewSearch(params: ReviewListQueryDto): string {
  const search = new URLSearchParams();
  for (const key of ["cycleId", "cycleState", "perspective", "state", "view", "department", "q", "dueOrder"] as const) {
    const value = params[key];
    if (value) search.set(key, value);
  }
  if (params.page !== 1) search.set("page", String(params.page));

  const query = search.toString();
  return query ? `?${query}` : "";
}

/** The query of the API: the address, and the rows per page, which only the API takes. */
export function toReviewApiSearch(params: ReviewListQueryDto): string {
  const search = new URLSearchParams(toReviewSearch(params));
  if (params.pageSize !== DEFAULT_REVIEW_PAGE_SIZE) search.set("pageSize", String(params.pageSize));
  const query = search.toString();
  return query ? `?${query}` : "";
}

export function buildReviewListHref(params: ReviewListQueryDto): string {
  return `${REVIEW_LIST_PATH}${toReviewSearch(params)}`;
}
