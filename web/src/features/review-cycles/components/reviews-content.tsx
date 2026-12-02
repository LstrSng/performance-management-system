import { DEFAULT_REVIEW_PAGE_SIZE, REVIEW_PAGE_SIZES } from "@pms/shared-types";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/features/auth/services/current-user";
import { ReviewList } from "@/features/review-cycles/components/review-list";
import { ReviewListNotice } from "@/features/review-cycles/components/review-list-notice";
import { getReviews } from "@/features/review-cycles/services/review-cycle-reader";
import {
  buildReviewListHref,
  parseReviewListParams,
  scopeReviewParams,
  type RawSearchParams,
} from "@/features/review-cycles/services/review-list-params";
import { getPageSize } from "@/services/page-size-preference";

/**
 * The body of All Reviews. The role only chooses the filters that the page offers: the API
 * decides which rows each account receives.
 */
export async function ReviewsContent({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const [user, raw, pageSize] = await Promise.all([getCurrentUser(), searchParams, getPageSize(REVIEW_PAGE_SIZES, DEFAULT_REVIEW_PAGE_SIZE)]);
  if (!user) return <ReviewListNotice kind="signed_out" />;

  const isAdmin = user.role === "ADMIN";
  // The rows per page is the choice of the person, kept in a cookie: a pageSize in the address is not read.
  const params = { ...scopeReviewParams(parseReviewListParams(raw), user.role), pageSize };
  // An old address with a pageSize goes on without it: the address bar does not show the size.
  if (raw.pageSize !== undefined) redirect(buildReviewListHref(params));
  const result = await getReviews(params);
  if (result.kind !== "ok") return <ReviewListNotice kind={result.kind} />;

  // A stale link, or rows that went away, can ask for a page past the end.
  const lastPage = Math.max(1, Math.ceil(result.data.totalItems / result.data.pageSize));
  if (params.page > lastPage) redirect(buildReviewListHref({ ...params, page: lastPage }));

  return <ReviewList page={result.data} params={params} isAdmin={isAdmin} isManager={user.role === "MANAGER"} />;
}
