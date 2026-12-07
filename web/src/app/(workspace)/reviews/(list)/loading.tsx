import { ReviewListSkeleton } from "@/features/review-cycles/components/review-list-skeleton";
import { ReviewsPageFrame } from "@/features/review-cycles/components/reviews-page-frame";

/** The route shows the real heading at once, and the shape of the list under it. */
export default function ReviewsLoading() {
  return (
    <ReviewsPageFrame>
      <ReviewListSkeleton />
    </ReviewsPageFrame>
  );
}
