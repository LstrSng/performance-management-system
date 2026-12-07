import { ReviewDetailsSkeleton } from "@/features/review-cycles/components/review-details-skeleton";

import { ReviewFrame } from "./review-frame";

export default function ReviewLoading() {
  return (
    <ReviewFrame>
      <ReviewDetailsSkeleton />
    </ReviewFrame>
  );
}
