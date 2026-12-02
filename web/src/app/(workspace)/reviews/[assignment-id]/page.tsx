import type { Metadata } from "next";
import { Suspense } from "react";

import { ReviewDetailsSkeleton } from "@/features/review-cycles/components/review-details-skeleton";

import { REVIEW_TITLE, ReviewContent, type ReviewContentProps } from "./review-content";
import { ReviewFrame } from "./review-frame";

export const metadata: Metadata = { title: REVIEW_TITLE };

export default function ReviewPage({ params, searchParams }: ReviewContentProps) {
  return (
    <ReviewFrame>
      <Suspense fallback={<ReviewDetailsSkeleton />}>
        <ReviewContent params={params} searchParams={searchParams} />
      </Suspense>
    </ReviewFrame>
  );
}
