/**
 * The rows per page is a preference of the person, not a part of the address: a link carries the
 * filters and the page, and the person keeps their own size. It lives in this cookie.
 */
export const PAGE_SIZE_COOKIE = "pms-page-size";

/** The sizes that every list offers. */
export const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export const PAGE_SIZE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
